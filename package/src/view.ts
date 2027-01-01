import type { EngineView, HoldKind, WidgetGridEngine } from './engine';
import type { Metrics } from './layout';
import { DROP, FLOW, SIZE, Spring } from './motion';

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
  /** Where it was let go, when it has no cell to go back to */
  dropped: Box | null = null;

  readonly elements: TileElements;

  constructor(elements: TileElements) {
    this.elements = elements;
  }

  get springs() {
    return [this.x, this.y, this.w, this.h];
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

function enter(element: HTMLElement) {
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

function exit(element: HTMLElement) {
  const still = prefersReducedMotion();
  const scale = parseFloat(getComputedStyle(element).scale) || 1;
  element.animate?.(
    [
      { opacity: 1, scale },
      { opacity: 0, scale: still ? scale : scale * 0.6 },
    ],
    { duration: still ? 100 : 180, easing: 'ease-in', fill: 'forwards' }
  );
}

/** The landing place goes from one cell to the next. */
function slide({ elements }: Tile, from: Box, to: Box) {
  const [x, y] = [from.left - to.left, from.top - to.top];
  if (Math.hypot(x, y) < 1) return;
  elements.item.animate?.([{ translate: `${x}px ${y}px` }, { translate: '0px' }], {
    duration: 160,
    easing: 'ease-out',
    pseudoElement: '::before',
  });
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
  private readonly swinging = new Map<HTMLElement, { rotate: string; translate: string }>();
  private frame = 0;
  private ticking = false;
  private time = 0;
  private width = 0;
  /** The first layout is on screen: what comes after has an entrance */
  private ready = false;
  private pinned = false;
  private hadFocus = false;
  carry: Carry | null = null;
  /** Called on every frame of a drag */
  onFrame: ((seconds: number) => void) | null = null;

  constructor(engine: WidgetGridEngine) {
    this.engine = engine;
  }

  attach(root: HTMLElement, grid: HTMLElement) {
    this.root = root;
    this.grid = grid;
  }

  add(id: string, elements: TileElements) {
    const tile = new Tile(elements);
    this.tiles.set(id, tile);
    if (this.ready && this.carry?.id !== id) enter(elements.jiggler);
    return () => {
      if (this.tiles.get(id) === tile) this.tiles.delete(id);
    };
  }

  elements(id: string) {
    return this.tiles.get(id)?.elements;
  }

  focus(id: string | null) {
    const target = id === null ? this.root : this.tiles.get(id)?.elements.item;
    target?.focus({ preventScroll: id === null || this.carry !== null });
  }

  passFocus(from: string, to: string | null) {
    const { activeElement } = document;
    const item = this.tiles.get(from)?.elements.item;
    if (activeElement === document.body || item?.contains(activeElement)) this.focus(to);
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
    return {
      left: cell.left + tile.x.value,
      top: cell.top + tile.y.value,
      width: cell.width + tile.w.value,
      height: cell.height + tile.h.value,
    };
  }

  /* ---- Changes of the layout ---- */

  /** Before the page changes: where every cell is. */
  capture() {
    const origin = this.origin();
    this.tiles.forEach((tile) => {
      tile.cell = this.measure(tile, origin);
    });
    this.width = this.grid.offsetWidth;
  }

  /** After the page has changed: every tile is still where it was, and sets off. */
  settle(jump = false) {
    const origin = this.origin();
    const still = jump || prefersReducedMotion() || this.grid.offsetWidth !== this.width;
    this.width = this.grid.offsetWidth;
    this.pin();

    this.tiles.forEach((tile, id) => {
      const from = tile.cell;
      const to = this.measure(tile, origin);
      tile.cell = to;
      if (!still && from && to && id === this.engine.state.held?.id) slide(tile, from, to);
      if (this.carry?.id === id) return;
      if (this.leave(id, tile, from)) return;
      if (!from || !to || still) {
        tile.springs.forEach((spring) => spring.stop());
        return;
      }
      tile.x.value += from.left - to.left;
      tile.y.value += from.top - to.top;
      tile.w.value += from.width - to.width;
      tile.h.value += from.height - to.height;
    });
    this.ready = true;
    this.calm();
    this.draw();
    this.run();
  }

  /** While a tile is in hand the grid gets no shorter than it was: the page would jump under it. */
  private pin() {
    const held = this.engine.state.held !== null;
    if (held === this.pinned) return;
    this.pinned = held;
    this.grid.style.minHeight = held ? `${this.grid.offsetHeight}px` : '';
  }

  /** A tile that is going gets smaller and fades where it is seen, out of the grid. */
  private leave(id: string, tile: Tile, from: Box | null): boolean {
    const { style } = tile.elements.item;
    if (!this.engine.state.leaving.includes(id)) {
      if (tile.placed) PLACED.forEach((property) => style.removeProperty(property));
      tile.placed = false;
      return false;
    }
    const at = tile.dropped ?? from;
    if (at && !tile.placed) {
      const { x, y, w, h } = tile;
      style.left = `${at.left + x.value}px`;
      style.top = `${at.top + y.value}px`;
      style.width = `${at.width + w.value}px`;
      style.height = `${at.height + h.value}px`;
      tile.placed = true;
      exit(tile.elements.jiggler);
    }
    tile.dropped = null;
    tile.springs.forEach((spring) => spring.stop());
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
    tile.x.value = carry.box.left - cell.left;
    tile.y.value = carry.box.top - cell.top;
    tile.w.value = carry.box.width - cell.width;
    tile.h.value = carry.box.height - cell.height;
    const moving = carry.kind === 'move' ? speed : { x: 0, y: 0 };
    tile.x.release(moving.x, DROP);
    tile.y.release(moving.y, DROP);
    if (prefersReducedMotion()) tile.springs.forEach((spring) => spring.stop());
    this.run();
  }

  private lift(tile: Tile, grab: string) {
    const { mover, jiggler } = tile.elements;
    jiggler.style.transformOrigin = grab;
    if (tile.lifted || typeof mover.showPopover !== 'function') return;
    tile.lifted = true;
    mover.popover = 'manual';
    mover.showPopover();
  }

  private land(tile: Tile) {
    if (!tile.lifted) return;
    tile.lifted = false;
    const { mover } = tile.elements;
    if (mover.isConnected) mover.hidePopover();
    mover.removeAttribute('popover');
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
      if (carried) this.lift(tile, this.carry!.grab);
      const box =
        carried ??
        (cell && {
          left: cell.left + tile.x.value,
          top: cell.top + tile.y.value,
          width: cell.width + tile.w.value,
          height: cell.height + tile.h.value,
        });
      if (!box) return;
      if (!tile.drawn) mover.setAttribute('data-moving', '');
      tile.drawn = true;
      const { style } = mover;
      if (tile.lifted) {
        const { scale, left, top } = origin!;
        style.transform = `translate3d(${left + box.left * scale}px, ${top + box.top * scale}px, 0)${scale === 1 ? '' : ` scale(${scale})`}`;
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
