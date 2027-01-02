import type { EngineView, HoldKind, WidgetGridEngine } from './engine';
import type { Metrics } from './layout';
import { DROP, FLOW, SIZE, Spring } from './motion';
import { FOCUSABLE } from './use-overflow';

const DRAWN = ['transform', 'width', 'height'];
/** Where a tile on its way out stays, as the cell is no longer in the grid */
const PLACED = ['left', 'top', 'width', 'height'] as const;

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TileElements {
  item: HTMLElement;
  mover: HTMLElement;
  jiggler: HTMLElement;
}

export const isRtl = (element: Element) => getComputedStyle(element).direction === 'rtl';

/** How far a tile is drawn from its cell, and how much larger. Everything here goes back to 0. */
class Tile {
  /** Its cell, as it was last measured */
  cell: Box | null = null;
  readonly x = new Spring(FLOW);
  readonly y = new Spring(FLOW);
  readonly w = new Spring(SIZE);
  readonly h = new Spring(SIZE);
  /** Drawn in the top layer, over everything and out of every scrolling parent */
  lifted = false;
  /** It has inline styles to take away */
  drawn = false;
  /** On its way out, at a place of its own */
  placed = false;
  exit: Animation | undefined;
  /** Where it was let go, when it has no cell to go back to */
  dropped: Box | null = null;

  elements: TileElements;

  constructor(elements: TileElements) {
    this.elements = elements;
  }

  get springs() {
    return [this.x, this.y, this.w, this.h];
  }

  stop() {
    this.springs.forEach((spring) => spring.stop());
  }

  get still() {
    return this.springs.every((spring) => spring.still);
  }
}

/** A tile in the hand of the pointer, in px on the screen. */
export interface Carry {
  id: string;
  kind: HoldKind;
  /** Where the tile is to be drawn, from the corner of the grid */
  box: Box;
  /** Where the pointer has it, as a `transform-origin`: out of the grid it gets smaller around it */
  grab: string;
}

export const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The angle of a tile that was cut short while it jiggled. */
interface Swing {
  rotate: string;
  translate: string;
}

function placesIn(gallery: HTMLElement) {
  const { left, top, width } = gallery.getBoundingClientRect();
  const scale = width / gallery.offsetWidth || 1;
  return new Map(
    [...gallery.children].map((entry) => {
      const rect = entry.getBoundingClientRect();
      return [entry, { x: (rect.left - left) / scale, y: (rect.top - top) / scale }] as const;
    })
  );
}

/** From where it was to its new place. */
function glide(element: Element, x: number, y: number) {
  if (Math.hypot(x, y) < 1) return;
  element.animate?.([{ translate: `${x}px ${y}px` }, { translate: '0px' }], {
    duration: 260,
    easing: 'cubic-bezier(.3, .8, .4, 1)',
  });
}

function enter(element: Element) {
  element.animate?.(
    prefersReducedMotion()
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [
          { opacity: 0, scale: 0.6 },
          { opacity: 1, scale: 1 },
        ],
    prefersReducedMotion()
      ? { duration: 100 }
      : { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.4)' }
  );
}

/** With reduced motion a tile is in its new place at once, and fades in there so that the eye finds it. */
function fade({ elements }: Tile) {
  elements.mover.animate?.([{ opacity: 0.35 }, { opacity: 1 }], { duration: 150 });
}

/** How long after the mount another layout from the app is still the one to start with. */
const YOUNG = 300;

function exit(element: HTMLElement, swing?: Swing): Animation | undefined {
  const still = prefersReducedMotion();
  const scale = parseFloat(getComputedStyle(element).scale) || 1;
  return element.animate?.(
    [
      { opacity: 1, scale, ...swing },
      { opacity: 0, scale: still ? scale : scale * 0.6, ...swing },
    ],
    { duration: still ? 100 : 180, easing: 'ease-in', fill: 'forwards' }
  );
}

/** Chromium takes what is scrolled in a tile back to the top as it goes in and out of the top layer. */
function keepScroll(element: HTMLElement, change: () => void) {
  const scrolled = [...element.querySelectorAll('*')]
    .filter(({ scrollTop, scrollLeft }) => scrollTop || scrollLeft)
    .map((node) => ({ node, top: node.scrollTop, left: node.scrollLeft }));
  change();
  scrolled.forEach(({ node, top, left }) => node.scrollTo({ top, left, behavior: 'instant' }));
}

/**
 * The landing place goes from one cell to the next, and from one size to the other: as big as the
 * new one from the start, it would stick out of the last column and widen the page.
 */
function slide({ elements }: Tile, x: number, from: Box, to: Box) {
  const y = from.top - to.top;
  if (Math.hypot(x, y) < 1) return;
  const same = from.width === to.width && from.height === to.height;
  const size = ({ width, height }: Box) =>
    same ? {} : { width: `${width}px`, height: `${height}px` };
  elements.item.animate?.(
    [
      { translate: `${x}px ${y}px`, ...size(from) },
      { translate: '0px', ...size(to) },
    ],
    { duration: 160, easing: 'ease-out', pseudoElement: '::before' }
  );
}

/**
 * Draws the movement. The browser lays the tiles out, and this keeps each one where it was on
 * screen and lets a spring bring it to its new cell. At rest there is no inline style and no frame.
 */
export class GridView implements EngineView {
  grid!: HTMLElement;
  root!: HTMLElement;
  private readonly engine: WidgetGridEngine;
  private readonly tiles = new Map<string, Tile>();
  private readonly swinging = new Map<HTMLElement, Swing>();
  /** Where the previews of each gallery were, from its corner */
  private readonly shelves = new Map<HTMLElement, ReturnType<typeof placesIn>>();
  private frame = 0;
  private ticking = false;
  private time = 0;
  private width = 0;
  private cols = 0;
  private rtl = false;
  private readonly arrivals = new Map<string, DOMRect>();
  private readonly known = new WeakMap<HTMLElement, Tile>();
  /** The first layout is on screen: what comes after has an entrance */
  private ready = false;
  /** An app that reads its saved layout in an effect gives it once the first one is on screen */
  private young = 0;
  /** The tiles are at their places at once */
  private jump = false;
  private pinned = false;
  private hadFocus = false;
  /** What had the focus last in a tile, or in a menu of its widget, wherever its portal is */
  focused: { id: string; element: Element } | null = null;
  carry: Carry | null = null;
  /** Called on every frame of a drag */
  onFrame: ((seconds: number) => void) | null = null;

  constructor(engine: WidgetGridEngine) {
    this.engine = engine;
  }

  attach(root: HTMLElement, grid: HTMLElement) {
    this.root = root;
    this.grid = grid;
    this.young = window.setTimeout(() => (this.young = 0), YOUNG);
  }

  add(id: string, elements: TileElements) {
    // React's StrictMode mounts twice: the second time the tile goes on with its movement.
    const known = this.known.get(elements.item);
    const tile = known ?? new Tile(elements);
    tile.elements = elements;
    this.known.set(elements.item, tile);
    this.tiles.set(id, tile);
    if (!known && this.ready && !this.jump && this.carry?.id !== id) enter(elements.jiggler);
    return () => {
      if (this.tiles.get(id) === tile) this.tiles.delete(id);
    };
  }

  elements(id: string) {
    return this.tiles.get(id)?.elements;
  }

  focus(id: string | null) {
    const target = id === null ? this.root : this.tiles.get(id)?.elements.item;
    const options = { preventScroll: id === null || this.carry !== null };
    target?.focus(options);
    if (!target || document.activeElement === target) return;
    // Out of the edit mode a tile takes no focus: what is in it does, or else the grid.
    target.querySelector<HTMLElement>(FOCUSABLE)?.focus(options);
    if (!target.contains(document.activeElement)) this.root.focus({ preventScroll: true });
  }

  passFocus(from: string, to: string | null, byUser: boolean) {
    // Safari gives no focus to a button that is clicked: what the user did with one still counts.
    const { activeElement } = document;
    const inside = this.focused?.id === from && this.focused.element === activeElement;
    if (inside || (byUser && activeElement === document.body)) this.focus(to);
  }

  holdFocus() {
    this.hadFocus = this.root.contains(document.activeElement);
  }

  /** What had the focus is gone with the other mode: it goes on from the tile, or from the button. */
  restoreFocus() {
    if (!this.hadFocus) return;
    this.hadFocus = false;
    const { state } = this.engine;
    const target = state.editing
      ? this.tiles.get(this.engine.tabStop() ?? '')?.elements.item
      : this.root.querySelector<HTMLElement>('[data-widget-grid-edit]');
    (target ?? this.root).focus({ preventScroll: true });
  }

  detach() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.carry = null;
    this.ready = false;
    this.captured = false;
    this.shelves.clear();
    window.clearTimeout(this.young);
  }

  /* ---- Measures ---- */

  /** The corner of the grid on screen, and how much a parent scales it. */
  origin() {
    const rect = this.grid.getBoundingClientRect();
    const scale = this.grid.offsetWidth ? rect.width / this.grid.offsetWidth : 1;
    return { left: rect.left, top: rect.top, scale: scale || 1, rect };
  }

  metrics(): Metrics {
    const style = getComputedStyle(this.grid);
    const { cols } = this.engine.state;
    const width = this.grid.offsetWidth;
    const colGap = parseFloat(style.columnGap) || 0;
    return {
      cols,
      width,
      colGap,
      rowGap: parseFloat(style.rowGap) || 0,
      colWidth: (width - (cols - 1) * colGap) / cols,
      rowHeight: parseFloat(style.gridAutoRows) || 0,
      rtl: style.direction === 'rtl',
    };
  }

  /** The cell of a tile, null when this width does not show it. */
  private measure(tile: Tile, origin: ReturnType<GridView['origin']>): Box | null {
    const { item } = tile.elements;
    if (item.hasAttribute('data-outside')) return null;
    const rect = item.getBoundingClientRect();
    if (!rect.width && !rect.height) return null;
    const { scale } = origin;
    return {
      left: (rect.left - origin.left) / scale,
      top: (rect.top - origin.top) / scale,
      width: rect.width / scale,
      height: rect.height / scale,
    };
  }

  /** Where a tile is drawn now, from the corner of the grid. */
  boxOf(id: string): Box | null {
    const tile = this.tiles.get(id);
    if (!tile) return null;
    const cell = this.measure(tile, this.origin());
    if (!cell) return null;
    return this.shown(tile, cell);
  }

  private shown({ x, y, w, h }: Tile, cell: Box): Box {
    return {
      left: cell.left + x.value - (this.rtl ? w.value : 0),
      top: cell.top + y.value,
      width: cell.width + w.value,
      height: cell.height + h.value,
    };
  }

  /* ---- Changes of the layout ---- */

  /** Where every tile is, for the next time it moves. */
  measureAll() {
    const origin = this.origin();
    this.tiles.forEach((tile) => {
      tile.cell = this.measure(tile, origin);
    });
    this.width = this.grid.offsetWidth;
  }

  /**
   * The layout is about to change: the page is still as it was. With a controlled layout the answer
   * of the app comes in the same render as the change, when the page has moved already: what was
   * measured first counts until the tiles have set off.
   */
  capture() {
    if (this.captured) return;
    this.captured = true;
    this.measureAll();
    this.engine.galleries.forEach((gallery) => {
      if (gallery.offsetWidth) this.shelves.set(gallery, placesIn(gallery));
    });
  }

  private captured = false;

  /** Another layout from the app. Right after the first one it is the one to start with. */
  replace() {
    this.jump = this.young !== 0;
  }

  /** The next tile with this id comes from there, as small as it is there. */
  arrive(id: string, from: DOMRect) {
    this.arrivals.set(id, from);
  }

  /** The side a tile is held by while its size changes: the right one in a page read from there. */
  start({ left, width }: Box) {
    return this.rtl ? left + width : left;
  }

  /** After the page has changed: every tile is still where it was, and sets off. */
  settle(arrangement: number) {
    // Props that changed in this render: the page has them at the next one, which comes at once.
    if (arrangement !== this.engine.state.arrangement) return;
    this.captured = false;
    const origin = this.origin();
    const { cols } = this.engine.state;
    const calm = prefersReducedMotion();
    // A new number of columns is worth a movement, any other change of width is not.
    const still = calm || this.jump || (this.grid.offsetWidth !== this.width && cols === this.cols);
    this.width = this.grid.offsetWidth;
    this.cols = cols;
    this.rtl = isRtl(this.grid);
    this.pin();

    // One that is back while it was going: it is measured in its cell.
    this.tiles.forEach((tile, id) => {
      if (!tile.placed || this.engine.state.leaving.includes(id)) return;
      PLACED.forEach((property) => tile.elements.item.style.removeProperty(property));
      tile.elements.item.inert = false;
      tile.exit?.cancel();
      tile.placed = false;
    });

    this.tiles.forEach((tile, id) => {
      const last = tile.cell;
      const to = this.measure(tile, origin);
      tile.cell = to;
      if (!still && last && to && id === this.engine.state.held?.id) {
        slide(tile, this.start(last) - this.start(to), last, to);
      }
      if (this.carry?.id === id) return;
      if (this.leave(id, tile, last)) return;
      // Let go out of the grid, and in it after all: it comes from there.
      const from = last ?? tile.dropped;
      tile.dropped = null;
      const arrival = this.arrivals.get(id);
      this.arrivals.delete(id);
      if (!from || !to || still) {
        tile.stop();
        if (to && arrival && !still) this.fly(tile, arrival, to, origin);
        const moved = to && from && (from.left !== to.left || from.top !== to.top);
        if (moved && calm && !this.jump) fade(tile);
        return;
      }
      tile.x.value += this.start(from) - this.start(to);
      tile.y.value += from.top - to.top;
      tile.w.value += from.width - to.width;
      tile.h.value += from.height - to.height;
    });
    this.ready = true;
    this.jump = false;
    this.shelve();
    this.calm();
    this.draw();
    this.run();
  }

  /** In a gallery a preview that comes back grows in its place, and the others make room. */
  private shelve() {
    this.shelves.forEach((before, gallery) => {
      if (!gallery.isConnected) return;
      placesIn(gallery).forEach((to, entry) => {
        const from = before.get(entry);
        if (!from) enter(entry);
        else if (!prefersReducedMotion()) glide(entry, from.x - to.x, from.y - to.y);
      });
    });
    this.shelves.clear();
  }

  /** From the gallery to its cell, as small as it was there and then as big as it is. */
  private fly(
    tile: Tile,
    from: DOMRect,
    to: Box,
    { left, top, scale }: ReturnType<GridView['origin']>
  ) {
    const { jiggler } = tile.elements;
    const small = from.width / scale / to.width;
    const edge = this.rtl ? from.right - left : from.left - left;
    tile.x.value = edge / scale - this.start(to);
    tile.y.value = (from.top - top) / scale - to.top;
    jiggler.getAnimations?.().forEach((animation) => animation.cancel());
    jiggler.style.transformOrigin = this.rtl ? '100% 0' : '0 0';
    jiggler.animate?.([{ scale: small }, { scale: 1 }], {
      duration: 320,
      easing: 'cubic-bezier(.3, .8, .4, 1)',
    });
  }

  /** While a tile is in hand the grid only grows: the page below would jump under the finger. */
  private pin() {
    const { style, offsetHeight } = this.grid;
    const held = this.engine.state.held !== null;
    if (held) style.minHeight = `${offsetHeight}px`;
    else if (this.pinned) style.minHeight = '';
    this.pinned = held;
  }

  /** A tile that is going gets smaller and fades where it is seen, out of the grid. */
  private leave(id: string, tile: Tile, from: Box | null): boolean {
    const { style } = tile.elements.item;
    if (!this.engine.state.leaving.includes(id)) return false;
    const at = tile.dropped ?? from;
    if (at && !tile.placed) {
      const box = this.shown(tile, at);
      PLACED.forEach((side) => (style[side] = `${box[side]}px`));
      tile.placed = true;
      // A menu in it that closes now does not get the focus back.
      tile.elements.item.inert = true;
      tile.exit = exit(tile.elements.jiggler, this.swinging.get(tile.elements.jiggler));
      this.swinging.delete(tile.elements.jiggler);
    }
    tile.dropped = null;
    tile.stop();
    return true;
  }

  /** Remembers the angle of a tile about to stop swinging: without its animation it would snap to 0. */
  still(id?: string) {
    this.tiles.forEach((tile, other) => {
      if (id !== undefined && id !== other) return;
      const { rotate, translate } = getComputedStyle(tile.elements.jiggler);
      if (rotate !== 'none' || translate !== 'none') {
        this.swinging.set(tile.elements.jiggler, { rotate, translate });
      }
    });
  }

  /** The swing that was cut short ends gently. */
  calm() {
    this.swinging.forEach(({ rotate, translate }, element) => {
      element.animate?.(
        [
          {
            rotate: rotate === 'none' ? '0deg' : rotate,
            translate: translate === 'none' ? '0px' : translate,
          },
          { rotate: '0deg', translate: '0px' },
        ],
        { duration: 180, easing: 'ease-out' }
      );
    });
    this.swinging.clear();
  }

  /* ---- A tile in the hand ---- */

  /** The pointer has the tile: it is drawn where the pointer says, whatever its cell does. */
  take(carry: Carry) {
    this.carry = carry;
    if (this.ticking) return;
    this.draw();
    this.run();
  }

  /** The pointer lets go: from there, with its speed, to the cell. */
  letGo(speed: { x: number; y: number }) {
    const { carry } = this;
    this.carry = null;
    const tile = carry && this.tiles.get(carry.id);
    if (!carry || !tile) return;
    const cell = this.measure(tile, this.origin());
    if (!cell) {
      tile.dropped = carry.box;
      this.run();
      return;
    }
    tile.cell = cell;
    tile.x.value = this.start(carry.box) - this.start(cell);
    tile.y.value = carry.box.top - cell.top;
    tile.w.value = carry.box.width - cell.width;
    tile.h.value = carry.box.height - cell.height;
    const moving = carry.kind === 'move' ? speed : { x: 0, y: 0 };
    tile.x.release(moving.x, DROP);
    tile.y.release(moving.y, DROP);
    if (prefersReducedMotion()) tile.stop();
    this.run();
  }

  private lift(tile: Tile, grab: string) {
    const { item, mover, jiggler } = tile.elements;
    jiggler.style.transformOrigin = grab;
    if (tile.lifted || typeof mover.showPopover !== 'function') return;
    tile.lifted = true;
    item.setAttribute('data-top', '');
    keepScroll(mover, () => {
      mover.popover = 'manual';
      mover.showPopover();
    });
  }

  private land(tile: Tile) {
    if (!tile.lifted) return;
    tile.lifted = false;
    const { item, mover } = tile.elements;
    keepScroll(mover, () => {
      if (mover.isConnected) mover.hidePopover();
      mover.removeAttribute('popover');
    });
    item.removeAttribute('data-top');
  }

  /* ---- Frames ---- */

  private draw() {
    const active: { tile: Tile; cell: Box | null; carried: Box | null }[] = [];
    let origin: ReturnType<GridView['origin']> | null = null;
    // Every measure before the first change, or each one would lay the page out again.
    this.tiles.forEach((tile, id) => {
      const carried = this.carry?.id === id ? this.carry.box : null;
      if (carried || !tile.still) {
        origin ||= this.origin();
        active.push({ tile, cell: this.measure(tile, origin), carried });
      } else if (tile.drawn || tile.lifted) {
        active.push({ tile, cell: null, carried: null });
      }
    });

    active.forEach(({ tile, cell, carried }) => {
      const { mover } = tile.elements;
      if (!carried && tile.still) {
        this.rest(tile);
        return;
      }
      if (carried && this.carry!.kind === 'move') this.lift(tile, this.carry!.grab);
      const box = carried ?? (cell && this.shown(tile, cell));
      if (!box) return;
      if (!tile.drawn) mover.setAttribute('data-moving', '');
      tile.drawn = true;
      const { style } = mover;
      if (tile.lifted) {
        // On top of the page it leaves the transforms of its parents behind, and keeps their `zoom`.
        const zoom = mover.currentCSSZoom ?? 1;
        const scale = origin!.scale / zoom;
        const left = origin!.left / zoom + box.left * scale;
        const top = origin!.top / zoom + box.top * scale;
        style.transform = `translate3d(${left}px, ${top}px, 0)${scale === 1 ? '' : ` scale(${scale})`}`;
        style.width = `${box.width}px`;
        style.height = `${box.height}px`;
      } else if (cell) {
        const resized =
          Math.abs(box.width - cell.width) > 0.05 || Math.abs(box.height - cell.height) > 0.05;
        style.transform = `translate3d(${box.left - cell.left}px, ${box.top - cell.top}px, 0)`;
        style.width = resized ? `${box.width}px` : '';
        style.height = resized ? `${box.height}px` : '';
      }
    });
  }

  /** Back in its cell: nothing of the movement is left on it. */
  private rest(tile: Tile) {
    const { mover, jiggler } = tile.elements;
    // Let go out of the grid, it fades there, over everything as it was.
    if (tile.placed && tile.lifted) return;
    this.land(tile);
    tile.drawn = false;
    jiggler.style.removeProperty('transform-origin');
    mover.removeAttribute('data-moving');
    DRAWN.forEach((property) => mover.style.removeProperty(property));
    tile.x.config = FLOW;
    tile.y.config = FLOW;
  }

  run() {
    if (this.frame) return;
    this.time = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    const seconds = Math.min(Math.max(now - this.time, 0) / 1000, 0.064);
    this.time = now;
    this.frame = 0;
    this.ticking = true;
    this.onFrame?.(seconds);
    this.ticking = false;
    this.tiles.forEach((tile, id) => {
      if (this.carry?.id !== id) {
        tile.springs.forEach((spring) => {
          if (!spring.still) spring.step(seconds);
        });
      }
    });
    this.draw();
    if (!this.frame && (this.onFrame || [...this.tiles.values()].some((tile) => tile.drawn))) {
      this.frame = requestAnimationFrame(this.tick);
    }
  };
}
