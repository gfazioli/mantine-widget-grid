import { clamp } from '@mantine/hooks';
import type { HoldKind, WidgetGridEngine } from './engine';
import { clampSize, moveTo, nearestIndex, tileSize, type Metrics } from './layout';
import { Speed } from './motion';
import { isRtl, type Box, type GridView } from './view';

/**
 * A press on these is theirs and starts no long press. Not a checkbox or a label: a list of tasks is
 * made of them, and it has to be taken by any point. The click that follows a long press is dropped.
 */
const CONTROLS = [
  'input:not([type="checkbox"], [type="radio"])',
  'textarea',
  'select',
  'button',
  'a[href]',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  'audio[controls]',
  'video[controls]',
  '[role="button"]',
  '[role="slider"]',
  '[role="option"]',
  '[role="menuitem"]',
  '[role="listbox"]',
  '[role="menu"]',
  '[data-no-long-press]',
].join(',');

/** A click on these has something to do: outside the grid it does not end the edit mode. */
const INTERACTIVE = `${CONTROLS}, input, label`;

const LONG_PRESS_DELAY = 450;
/** In the edit mode a finger takes a tile after this, and scrolls the page before. */
const TOUCH_HOLD = 150;
/** How far a pointer may go and still be pressing, in px. */
const SLOP: Record<string, number> = { mouse: 5, pen: 8, touch: 10 };
/** How far it has to go to take a tile in the edit mode. */
const TAKE = 4;
/** A second press this soon after one in the gallery, and as near, is the same double click. */
const DOUBLE_CLICK = 500;
/** Past half a cell, and this much more, a tile being resized takes another column or row. */
const SIZE_HYSTERESIS = 8;
/**
 * A corner pushed this near to the edge of the screen asks for a column that the screen has no room
 * to show, and twice as far from it gives it back.
 */
const PUSH = 16;
const SCROLL_EDGE = 56;
const SCROLL_SPEED = 840;
/** How far out of the grid a tile from the gallery still has a place in it. */
const REACH = 40;

export interface GestureOptions {
  longPress: boolean;
  closeOnClickOutside: boolean;
}

interface Press {
  id: string;
  kind: HoldKind;
  pointerId: number;
  touch: boolean;
  slop: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  /** The tile of the gallery it started on */
  source: HTMLElement | null;
  /** The press turns the edit mode on */
  starts: boolean;
  /** However long it lasts, it takes nothing: it is for a button */
  tapOnly: boolean;
  /** Another tile is in hand: a finger held here takes this one if it moves, and else it is a tap */
  armed: boolean;
  since: number;
  timer: number;
}

type From = Pick<Press, 'id' | 'kind' | 'source' | 'starts'> & Partial<Pick<Press, 'tapOnly'>>;

interface Drag extends Press {
  speed: Speed;
  moved: boolean;
  /** A tap had already picked it up */
  again: boolean;
  /** Where the pointer has the tile, in px of the tile */
  grabX: number;
  grabY: number;
  start: Box;
  overGallery: boolean;
  /** How many columns there are from its own to the last */
  fits: number;
  /** The corner is at the edge of the screen, and has taken one more column there */
  pushed: boolean;
  /** How wide the content of each scrolling parent was, before the tile could make it wider */
  widths: number[];
  /** What is less than a pixel of the scroll at an edge, which a browser would drop */
  rest: { x: number; y: number };
  /** Pointer, page and layout of the last time: with nothing changed there is nothing to do */
  seen: string;
}

const distance = (press: Press) => Math.hypot(press.x - press.startX, press.y - press.startY);

const contains = ({ left, right, top, bottom }: DOMRect, x: number, y: number, reach = 0) =>
  x >= left - reach && x <= right + reach && y >= top - reach && y <= bottom + reach;

/** What the pointer does to one grid and to its galleries. */
export class Gestures {
  private readonly engine: WidgetGridEngine;
  private readonly view: GridView;
  private readonly options: () => GestureOptions;
  private press: Press | null = null;
  private drag: Drag | null = null;
  private scrollers: Element[] = [];

  constructor(engine: WidgetGridEngine, view: GridView, options: () => GestureOptions) {
    this.engine = engine;
    this.view = view;
    this.options = options;
  }

  attach() {
    const { grid, root } = this.view;
    const controller = new AbortController();
    const { signal } = controller;
    grid.addEventListener('pointerdown', this.onPointerDown, { signal });
    this.holdPage(grid, signal);
    // The focus ring is for who came with the keyboard, on the tiles the script focuses too.
    const byPointer = (on: boolean) => () => root.toggleAttribute('data-pointer', on);
    root.addEventListener('pointerdown', byPointer(true), { signal, capture: true });
    root.addEventListener('keydown', byPointer(false), { signal, capture: true });
    window.addEventListener('pointermove', this.onPointerMove, { signal });
    window.addEventListener('pointerup', this.onPointerUp, { signal });
    window.addEventListener('pointercancel', this.onPointerCancel, { signal });
    window.addEventListener('click', this.onClick, { signal, capture: true });
    return () => {
      controller.abort();
      this.cancel();
    };
  }

  /** While a tile is in hand the page under the finger stays still, and the browser opens nothing. */
  private holdPage(element: HTMLElement, signal: AbortSignal) {
    const stop = (event: Event) => {
      const { press } = this;
      const busy = this.drag || press?.armed || (event.type === 'contextmenu' && press?.touch);
      if (busy && event.cancelable) event.preventDefault();
    };
    element.addEventListener('touchmove', stop, { signal, passive: false });
    element.addEventListener('dragstart', stop, { signal });
    element.addEventListener('contextmenu', stop, { signal });
  }

  /** A gallery on the page: where a tile is let go to be removed. */
  addGallery(gallery: HTMLElement) {
    const controller = new AbortController();
    this.holdPage(gallery, controller.signal);
    this.engine.galleries.add(gallery);
    return () => {
      controller.abort();
      this.engine.galleries.delete(gallery);
    };
  }

  /** A press on a tile of a gallery, whose preview is `source`. */
  pull(event: PointerEvent, id: string, source: HTMLElement) {
    this.start(event, { id, kind: 'move', source, starts: false });
  }

  /* ---- The press ---- */

  private onPointerDown = (event: PointerEvent) => {
    const { engine, view } = this;
    const target = event.target as Element;
    // A grid inside a tile has its own.
    if (target.closest('[data-widget-grid]') !== view.grid) return;
    const item = target.closest<HTMLElement>('[data-widget-grid-item]');
    const id = item?.dataset.widgetGridItem;
    if (!item || !id || this.isEcho(event)) return;

    if (engine.state.editing) {
      const kind = target.closest('[data-widget-grid-resize]') ? 'resize' : 'move';
      const tapOnly = target.closest('[data-widget-grid-remove]') !== null;
      this.start(event, { id, kind, source: null, starts: false, tapOnly });
    } else if (
      this.options().longPress &&
      engine.canStart() &&
      !target.closest(CONTROLS)?.closest('[data-widget-grid-item]') &&
      !onScrollbar(event, target)
    ) {
      this.start(event, { id, kind: 'move', source: null, starts: true });
    }
  };

  private start(event: PointerEvent, from: From) {
    if (event.button !== 0 || !event.isPrimary || this.drag) return;
    this.release();
    const touch = event.pointerType === 'touch';
    const press: Press = {
      tapOnly: false,
      armed: false,
      ...from,
      pointerId: event.pointerId,
      touch,
      slop: SLOP[event.pointerType] ?? SLOP.pen,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      since: performance.now(),
      timer: 0,
    };
    this.press = press;
    if (press.starts) {
      this.mark(press, true);
      press.timer = window.setTimeout(() => {
        window.getSelection()?.removeAllRanges();
        navigator.vibrate?.(10);
        this.begin(press);
      }, LONG_PRESS_DELAY);
    } else if (touch && press.kind === 'move' && !press.tapOnly) {
      press.timer = window.setTimeout(() => {
        const { held } = this.engine.state;
        press.armed = !press.source && held !== null && held.id !== press.id;
        if (!press.armed) this.begin(press);
      }, TOUCH_HOLD);
    }
  }

  private mark(press: Press, on: boolean) {
    this.view.elements(press.id)?.item.toggleAttribute('data-pressing', on);
  }

  private release() {
    const { press } = this;
    this.press = null;
    if (!press) return;
    window.clearTimeout(press.timer);
    if (press.starts) this.mark(press, false);
  }

  private onPointerMove = (event: PointerEvent) => {
    const active = this.drag ?? this.press;
    if (!active || event.pointerId !== active.pointerId) return;
    active.x = event.clientX;
    active.y = event.clientY;
    if (this.drag) {
      this.drag.speed.add(event.clientX, event.clientY, performance.now());
      return;
    }
    const press = active;
    // Before its time a finger scrolls the page, and a mouse selects the text.
    const slow = press.starts || (press.touch && press.kind === 'move');
    if (distance(press) <= (slow ? press.slop : TAKE)) return;
    if (slow && !press.armed) this.release();
    else this.begin(press);
  };

  private onPointerUp = (event: PointerEvent) => {
    if (this.drag?.pointerId === event.pointerId) {
      this.drag.x = event.clientX;
      this.drag.y = event.clientY;
      this.end();
    } else if (this.press?.pointerId === event.pointerId) {
      const { press } = this;
      this.release();
      const onButton = (event.target as Element).closest?.(
        '[data-widget-grid-remove], [data-widget-grid-resize]'
      );
      if (!press.starts && !press.source && !onButton) this.tap(press);
    }
  };

  private onPointerCancel = (event: PointerEvent) => {
    if ((this.drag ?? this.press)?.pointerId === event.pointerId) this.cancel();
  };

  /** A press in the gallery has added a widget, which may now be under the pointer. */
  added({ clientX, clientY }: { clientX: number; clientY: number }) {
    this.addition = { x: clientX, y: clientY, until: performance.now() + DOUBLE_CLICK };
  }

  private addition: { x: number; y: number; until: number } | null = null;

  private isEcho({ clientX, clientY }: PointerEvent) {
    const { addition } = this;
    if (!addition || performance.now() > addition.until) return false;
    return Math.hypot(clientX - addition.x, clientY - addition.y) <= SLOP.mouse;
  }

  /** A tap is the way to move a tile for who cannot drag: one picks it up, the next says where. */
  private tap({ id }: Press) {
    const { engine, view } = this;
    const { held } = engine.state;
    if (held && held.id !== id) {
      engine.landOn(id);
    } else {
      view.focus(id);
      engine.toggleHold(id, 'tap');
    }
  }

  /** The click that ends a drag belongs to the drag. */
  private swallowClick() {
    const controller = new AbortController();
    const { signal } = controller;
    const stop = (event: Event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    document.addEventListener('click', stop, { signal, capture: true });
    window.setTimeout(() => controller.abort(), 100);
    this.swallowing = signal;
  }

  private swallowing: AbortSignal | null = null;

  /** A click on an empty part of the page ends the edit mode. */
  private onClick = (event: MouseEvent) => {
    const { engine, view } = this;
    const target = event.target as Element;
    if (this.swallowing && !this.swallowing.aborted) return;
    if (!engine.state.editing || !this.options().closeOnClickOutside) return;
    if (!engine.canStart() || !target.closest || target.closest(INTERACTIVE)) return;
    const inside = [view.grid, ...engine.galleries].some((element) => element.contains(target));
    if (!inside) engine.setEditing(false);
  };

  /* ---- The drag ---- */

  private begin(press: Press) {
    const { engine } = this;
    engine.setEditing(true);
    const take = () => {
      if (this.press !== press) return;
      if (engine.state.editing) this.take(press);
      else this.release();
    };
    // A controlled grid is in the edit mode once the app has rendered.
    if (engine.state.editing) take();
    else requestAnimationFrame(take);
  }

  private take(press: Press) {
    const { engine, view } = this;
    this.release();
    const { source, id } = press;
    const start = source
      ? { left: 0, top: 0, ...tileSize(engine.sizeOf(id), view.metrics()) }
      : view.boxOf(id);
    if (!start) return;
    const { left, top, scale } = view.origin();
    const from = source?.getBoundingClientRect() ?? {
      left: left + start.left * scale,
      top: top + start.top * scale,
      width: start.width * scale,
      height: start.height * scale,
    };
    // A tile of the gallery is held at the same point of its preview, its name under it included.
    const share = (value: number) => clamp(value, 0, 1);
    const grabX = (press.startX - from.left) / from.width;
    const grabY = (press.startY - from.top) / from.height;
    this.scrollers = scrollParents(view.grid);
    this.drag = {
      ...press,
      speed: new Speed(),
      moved: false,
      again: engine.state.held?.id === id,
      start,
      grabX: (source ? share(grabX) : grabX) * start.width,
      grabY: (source ? share(grabY) : grabY) * start.height,
      overGallery: false,
      fits: 0,
      pushed: false,
      widths: this.scrollers.map(({ scrollWidth }) => scrollWidth),
      rest: { x: 0, y: 0 },
      seen: '',
    };
    capture(view.grid, press.pointerId);
    engine.hold(id, press.kind, 'drag', !!source);
    this.drag.fits = engine.state.cols - engine.place(id).column + 1;
    if (!source) view.focus(id);
    view.onFrame = this.onFrame;
    this.follow();
    view.run();
  }

  private onFrame = (seconds: number) => {
    const { drag, engine } = this;
    if (!drag) return;
    // Let go by something else: Escape, the app, another width.
    if (engine.state.held?.id !== drag.id || !engine.state.editing) {
      this.finish();
      return;
    }
    drag.moved ||= distance(drag) > drag.slop;
    if (drag.moved && !drag.overGallery) scrollBy(this.scrollers, drag, seconds);
    this.follow();
  };

  /** Draws the tile under the pointer, and asks for the place or the size that comes of it. */
  private follow() {
    const { drag, view, engine } = this;
    if (!drag) return;
    const { left, top } = view.origin();
    const seen = [drag.x, drag.y, left, top, engine.state.arrangement].join();
    if (seen === drag.seen) return;
    drag.seen = seen;
    if (drag.kind === 'resize') this.followSize(drag);
    else this.followPlace(drag);
  }

  private followPlace(drag: Drag) {
    const { engine, view } = this;
    const { id, source, x, y } = drag;
    const origin = view.origin();
    const metrics = view.metrics();
    drag.overGallery = [...engine.galleries].some((gallery) =>
      contains(gallery.getBoundingClientRect(), x, y)
    );
    const outside = source
      ? drag.overGallery || !contains(origin.rect, x, y, REACH * origin.scale)
      : drag.overGallery && engine.item(id)?.removable !== false;

    const { scale } = origin;
    const tiles = engine.current();
    const box = {
      ...tileSize(engine.sizeSeen(id), metrics),
      left: (x - origin.left) / scale - drag.grabX,
      top: (y - origin.top) / scale - drag.grabY,
    };
    view.take({ id, kind: 'move', box, grab: `${drag.grabX}px ${drag.grabY}px` });
    const index = outside ? Infinity : nearestIndex(tiles, id, box, metrics);
    engine.arrange(moveTo(tiles, id, index), outside);
  }

  private followSize(drag: Drag) {
    const { engine, view } = this;
    const { id, start } = drag;
    const origin = view.origin();
    const metrics = view.metrics();
    const item = engine.current().find((entry) => entry.id === id);
    if (!item) return;
    const limits = engine.item(id) ?? {};
    const min = tileSize(clampSize({ w: 1, h: 1 }, limits, metrics.cols), metrics);
    const most = clampSize({ w: metrics.cols, h: 1e4 }, limits, metrics.cols);
    const max = tileSize(most, metrics);

    const x = (drag.x - origin.left) / origin.scale - start.left;
    const y = (drag.y - origin.top) / origin.scale - start.top;
    const wanted = {
      width: start.width + (metrics.rtl ? drag.grabX - x : x - drag.grabX),
      height: start.height + y - drag.grabY,
    };
    const more = this.pushedTo(drag, metrics, wanted.width, origin.scale);
    const width = resist(wanted.width, min.width, max.width);
    // Drawn past the content of the page it would widen it, and the page would scroll after it.
    const drawn =
      width > start.width
        ? Math.max(start.width, Math.min(width, this.roomFor(drag, metrics, origin)))
        : width;
    const height = resist(wanted.height, min.height, max.height);
    view
      .elements(id)
      ?.item.toggleAttribute('data-limit', width !== wanted.width || height !== wanted.height);

    const shown = Math.min(item.w, metrics.cols);
    engine.arrange(
      engine.sized(id, {
        w: more ?? snap(wanted.width, shown, metrics.colWidth, metrics.colGap),
        h: snap(wanted.height, item.h, metrics.rowHeight, metrics.rowGap),
      })
    );
    const left = metrics.rtl ? start.left + start.width - drawn : start.left;
    view.take({
      id,
      kind: 'resize',
      box: { left, top: start.top, width: drawn, height },
      grab: '',
    });
  }

  /**
   * The columns of a tile pushed against the edge of the screen: one more than there are from its
   * place to the last, which puts it on a row of its own. Null where the pointer can get there by
   * itself, and while something can still scroll that way.
   */
  private pushedTo(drag: Drag, metrics: Metrics, width: number, scale: number): number | null {
    const { fits, startX, x } = drag;
    const { cols, colWidth, colGap, rtl } = metrics;
    const edge = screenEdge(rtl);
    const toEdge = (at: number) => (rtl ? at - edge : edge - at);
    const reach = width + Math.max(0, toEdge(x)) / scale;
    const short = fits < cols && snap(reach, fits, colWidth, colGap) <= fits;
    // A corner that starts near the edge has less of a way to go, there and back.
    const near = Math.min(PUSH, toEdge(startX) / 3);
    drag.pushed =
      short &&
      (drag.pushed
        ? toEdge(x) < near * 2
        : toEdge(x) <= near && !this.scrollers.some((scroller) => canScroll(scroller, rtl)));
    return drag.pushed ? fits + 1 : null;
  }

  /** How wide the tile can be drawn within what its scrolling parents had to show. */
  private roomFor(drag: Drag, { colGap, rtl }: Metrics, origin: ReturnType<GridView['origin']>) {
    const from = origin.left + this.view.start(drag.start) * origin.scale;
    const room = this.scrollers.map((scroller, index) => {
      const end = contentEnd(scroller, drag.widths[index], rtl);
      return rtl ? from - end : end - from;
    });
    // The corner has its hit area out of the tile, by half of the gap.
    return Math.min(...room) / origin.scale - colGap / 2;
  }

  private finish() {
    const { drag, view } = this;
    if (!drag) return;
    this.drag = null;
    view.onFrame = null;
    view.elements(drag.id)?.item.removeAttribute('data-limit');
    view.letGo(drag.speed.at(performance.now()));
    this.swallowClick();
  }

  private end() {
    const { drag, engine } = this;
    if (engine.state.held) this.follow();
    this.finish();
    // A finger that went nowhere was a tap, if a slow one.
    const tapped = drag?.touch && !drag.moved && !drag.starts && drag.kind === 'move';
    if (tapped && drag.source) engine.arrange(engine.withNew(drag.id, Infinity));
    engine.drop();
    const short = drag && performance.now() - drag.since < LONG_PRESS_DELAY;
    if (tapped && !drag.source && short && !drag.again) this.tap(drag);
  }

  cancel() {
    this.release();
    if (!this.drag) return;
    this.finish();
    this.engine.cancel(true);
  }
}

/** Past a limit the tile follows a quarter of the way, and no more than a little. */
function resist(value: number, min: number, max: number) {
  if (value < min) return min - Math.min((min - value) * 0.25, 24);
  if (value > max) return max + Math.min((value - max) * 0.25, 24);
  return value;
}

/** How many cells a length is, going on from how many it was. */
function snap(length: number, from: number, cell: number, gap: number) {
  const step = cell + gap;
  if (step <= 0) return from;
  const exact = (length + gap) / step;
  const play = 0.5 + Math.min(SIZE_HYSTERESIS / step, 0.4);
  if (exact > from + play) return Math.max(from + 1, Math.round(exact - (play - 0.5)));
  if (exact < from - play) return Math.min(from - 1, Math.round(exact + (play - 0.5)));
  return from;
}

function scrollParents(element: Element): Element[] {
  const result: Element[] = [];
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(parent);
    if (/auto|scroll/.test(overflowX + overflowY) && parent !== document.body) result.push(parent);
  }
  const page = document.scrollingElement;
  if (page && !result.includes(page)) result.push(page);
  return result;
}

/** Where the screen ends. On a phone `innerWidth` is as wide as what sticks out of the page. */
function screenEdge(left: boolean) {
  const seen = window.visualViewport;
  return (seen?.offsetLeft ?? 0) + (left ? 0 : (seen?.width ?? window.innerWidth));
}

/** Where the content of a scrolling parent ends on screen, when it is as wide as this. */
function contentEnd(scroller: Element, width: number, left: boolean) {
  const { clientLeft, clientWidth, scrollLeft } = scroller;
  const page = scroller === document.scrollingElement;
  const rect = scroller.getBoundingClientRect();
  const scale = page ? 1 : rect.width / (scroller as HTMLElement).offsetWidth || 1;
  const from = clientLeft - scrollLeft;
  return (page ? 0 : rect.left) + (left ? from + clientWidth - width : from + width) * scale;
}

/** There is more to see on that side. */
function canScroll(scroller: Element, left: boolean) {
  const { clientWidth, scrollLeft, scrollWidth } = scroller;
  // A phone shows a page that sticks out a little by zooming out, and has nothing to scroll.
  const shown = scroller === document.scrollingElement ? window.innerWidth : clientWidth;
  const gone = Math.abs(scrollLeft);
  return isRtl(scroller) === left ? gone < scrollWidth - shown - 1 : gone >= 1;
}

/** Without it an iframe under the pointer takes its events, and the release is never heard of. */
function capture(element: HTMLElement, pointerId: number) {
  try {
    element.setPointerCapture?.(pointerId);
  } catch {
    // The pointer is gone, or an event made by a script has none.
  }
}

/** The bar of something that scrolls: dragging it moves no pointer that the page hears of. */
function onScrollbar({ clientX, clientY }: PointerEvent, target: Element) {
  const { clientWidth, clientHeight, scrollWidth, scrollHeight, clientLeft, clientTop } = target;
  // Inline text has no box of its own to scroll, and in Firefox a `scrollWidth` all the same.
  if (!clientWidth && !clientHeight) return false;
  if (scrollWidth <= clientWidth && scrollHeight <= clientHeight) return false;
  const rect = target.getBoundingClientRect();
  const scale = rect.width / (target as HTMLElement).offsetWidth || 1;
  const x = (clientX - rect.left) / scale - clientLeft;
  const y = (clientY - rect.top) / scale - clientTop;
  return x < 0 || x > clientWidth || y < 0 || y > clientHeight;
}

/** Near an edge the nearest parent that can still go that way scrolls, faster the nearer. */
function scrollBy(scrollers: Element[], { x, y, rest }: Drag, seconds: number) {
  const pull = (position: number, from: number, to: number) => {
    const edge = Math.min(SCROLL_EDGE, (to - from) / 4);
    if (position < from + edge) return -(Math.min(1, (from + edge - position) / edge) ** 2);
    if (position > to - edge) return Math.min(1, (position - to + edge) / edge) ** 2;
    return 0;
  };
  const [start, end] = [screenEdge(true), screenEdge(false)];
  for (const scroller of scrollers) {
    const page = scroller === document.scrollingElement;
    const rect = scroller.getBoundingClientRect();
    const box = page
      ? { left: start, top: 0, right: end, bottom: window.innerHeight }
      : {
          left: Math.max(rect.left, start),
          top: Math.max(rect.top, 0),
          right: Math.min(rect.right, end),
          bottom: Math.min(rect.bottom, window.innerHeight),
        };
    const before = { left: scroller.scrollLeft, top: scroller.scrollTop };
    const step = SCROLL_SPEED * seconds;
    const dx = pull(x, box.left, box.right) * step;
    const dy = pull(y, box.top, box.bottom) * step;
    rest.x = dx && rest.x + dx;
    rest.y = dy && rest.y + dy;
    const [left, top] = [Math.trunc(rest.x), Math.trunc(rest.y)];
    rest.x -= left;
    rest.y -= top;
    if (left || top) scroller.scrollBy({ left, top, behavior: 'instant' });
    if (scroller.scrollLeft !== before.left || scroller.scrollTop !== before.top) return;
  }
}
