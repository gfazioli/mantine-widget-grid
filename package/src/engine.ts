import { shallowEqual } from '@mantine/hooks';
import type { Gestures } from './gestures';
import { DEFAULT_LABELS, type WidgetGridLabels } from './labels';
import {
  clampSize,
  indexTowards,
  moveTo,
  neighbour,
  pack,
  sameLayout,
  type Cell,
  type Direction,
  type Metrics,
  type WidgetGridLayout,
  type WidgetGridLayoutItem,
  type WidgetGridLimits,
} from './layout';
import type { SlotPlace } from './slots';

/** Layouts of their own for some of the widths of `cols`, by the same keys. */
export type WidgetGridLayouts = Record<string, WidgetGridLayout>;

export interface WidgetGridOptions {
  /** The tiles in order, with their size: `{ id, w, h }[]`. An item that is not in it waits in the gallery. Without it every item is on the grid, in the order it is written */
  layout?: WidgetGridLayout;

  /** Uncontrolled layout at the start, and what `reset` goes back to */
  defaultLayout?: WidgetGridLayout;

  /** Called once for every finished change: on release, not during a drag */
  onLayoutChange?: (layout: WidgetGridLayout) => void;

  /** Layouts of their own for some of the widths of `cols`, by the same keys: `{ base: phoneLayout }`. Each is edited on its own, every other width follows `layout` */
  layouts?: WidgetGridLayouts;

  /** Uncontrolled separate layouts at the start, and what `reset` goes back to */
  defaultLayouts?: WidgetGridLayouts;

  /** Called once for every finished change to one of `layouts`, with all of them */
  onLayoutsChange?: (layouts: WidgetGridLayouts) => void;

  /** The tiles can be moved, resized and removed. `false` with no `onEditingChange` locks the grid */
  editing?: boolean;

  /** Uncontrolled edit mode at the start, `false` by default */
  defaultEditing?: boolean;

  /** Called when the edit mode starts or ends, by a long press and the keyboard too */
  onEditingChange?: (editing: boolean) => void;
}

/** A widget that is not on the grid, with the size it comes back with. */
export interface WidgetGridItemInfo extends WidgetGridLayoutItem {
  label: string;
}

/** What `useWidgetGrid` returns: what the grid shows, and what can be done to it. */
export interface WidgetGridStore {
  /** What `onLayoutChange` is called with: the layout to save */
  layout: WidgetGridLayout;
  /** What `onLayoutsChange` is called with: the separate layouts to save */
  layouts: WidgetGridLayouts;
  /** The tiles on the grid at this width, in order */
  tiles: WidgetGridLayout;
  /** The widgets that are not on the grid at this width */
  available: WidgetGridItemInfo[];
  editing: boolean;
  canUndo: boolean;
  canRedo: boolean;
  setEditing: (editing: boolean) => void;
  toggleEditing: () => void;
  /** Puts an item on the grid, last unless an index is given, with the size it had before it was removed */
  add: (id: string, index?: number) => void;
  remove: (id: string) => void;
  /** Moves a tile to another place in the order */
  move: (id: string, index: number) => void;
  /** Resizes a tile within its limits */
  resize: (id: string, size: { w?: number; h?: number }) => void;
  undo: () => void;
  redo: () => void;
  /** Back to `defaultLayout` and `defaultLayouts`. It can be undone */
  reset: () => void;
}

const ENGINE = Symbol('WidgetGridEngine');

/** The store the app gets has its engine under a symbol, out of its type: it is ours to change. */
export function storeOf(shown: WidgetGridStore, engine: WidgetGridEngine): WidgetGridStore {
  const store = { ...shown, [ENGINE]: engine };
  return store;
}

export function engineOf(store: WidgetGridStore): WidgetGridEngine {
  const engine = (store as { [ENGINE]?: WidgetGridEngine })[ENGINE];
  if (!engine) throw new Error('WidgetGrid: `store` takes what `useWidgetGrid` returns');
  return engine;
}

/** A declared item, as its component registers it. */
export interface ItemEntry extends WidgetGridLimits {
  id: string;
  label: string;
  w: number;
  h: number;
  resizable: boolean;
  removable: boolean;
  /** The child of the grid it comes from: what gives the declared order */
  slot: SlotPlace;
  /** Something in the DOM for every item, on the grid or not: the order of those of one child */
  anchor: () => Node | null;
}

/** What of an item changes the layout, or what is said of it. */
const pick = ({ label, w, h, slot }: ItemEntry) => ({ label, w, h, ...slot });

export type HoldKind = 'move' | 'resize';

/** What holds the tile: a drag, or a pick-up by key or by tap that waits for the next one. */
export type HoldBy = 'drag' | 'key' | 'tap';

export interface Hold {
  id: string;
  kind: HoldKind;
  by: HoldBy;
  /** It comes from the gallery, and out of the grid it goes back there */
  isNew: boolean;
}

interface Saved {
  layout: WidgetGridLayout | null;
  layouts: WidgetGridLayouts;
}

interface History {
  past: Saved[];
  future: Saved[];
}

/** A change a controlled parent was told of. */
interface Asked {
  saved: Saved;
  history: History;
  /** It may still answer before the next frame: until then the change is as good as made */
  waiting: boolean;
  /** What to say once it has taken the change */
  message: string | null;
}

export interface EngineState extends Saved {
  editing: boolean;
  /** The layout while a tile is held, and until a controlled parent has answered */
  draft: WidgetGridLayout | null;
  held: Hold | null;
  /** The tile in hand has no place on the grid where it is now: let go there it is in the gallery */
  outside: boolean;
  /** The tile that Tab goes to in the edit mode */
  active: string | null;
  /** Tiles on their way out */
  leaving: readonly string[];
  /** The key of `cols` for the width on screen */
  level: string;
  cols: number;
  /** Goes up at every change that can move a tile */
  arrangement: number;
  /** Goes up when the declared items change */
  declared: number;
  /** Cells and gaps in px, once the grid is on the page */
  metrics: Metrics | null;
  /** What the pointer does, once the grid is on the page */
  gestures: Gestures | null;
  /** Where the gallery wants the preview of each widget */
  slots: ReadonlyMap<string, readonly HTMLElement[]>;
  message: string;
  /** What is said, and what the gallery has written on it */
  labels: WidgetGridLabels;
}

/** What draws the grid: told before and after every change that moves a tile. */
export interface EngineView {
  capture: () => void;
  /** The app gives another layout, which is not its answer to a change */
  replace: () => void;
  /** The tiles are about to stop swinging, all of them or one */
  still: (id?: string) => void;
  focus: (id: string | null) => void;
  /** The next tile with this id comes from there */
  arrive: (id: string, from: DOMRect) => void;
  /** The focus of a tile that goes is for the one in its place */
  passFocus: (from: string, to: string | null, byUser: boolean) => void;
  /** The edit mode is about to change: the focus, if it is here, has to find its place again */
  holdFocus: () => void;
}

/** No tile in hand. */
const IDLE = { held: null, draft: null, outside: false };

const HISTORY = 50;
/** How long a tile on its way out stays on the page: its animation, and a little more. */
const LEAVING = 200;
/** The rows a tile with no `maxH` goes up to by taps. */
const TALLEST = 4;

/** A layout the grid can lay out: no id twice, whole sizes from 1. */
function clean(layout: WidgetGridLayout): WidgetGridLayout {
  const seen = new Set<string>();
  const size = (value: number) => Math.max(1, Math.round(Number.isFinite(value) ? value : 1));
  const result = layout.filter(({ id }) => !seen.has(id) && seen.add(id));
  return result.every(({ w, h }) => size(w) === w && size(h) === h)
    ? result.length === layout.length
      ? layout
      : result
    : result.map(({ id, w, h }) => ({ id, w: size(w), h: size(h) }));
}

const cleanAll = (layouts: WidgetGridLayouts): WidgetGridLayouts =>
  Object.fromEntries(Object.entries(layouts).map(([key, layout]) => [key, clean(layout)]));

const sameLayouts = (a: WidgetGridLayouts, b: WidgetGridLayouts) => {
  const keys = Object.keys(a);
  return (
    a === b ||
    (keys.length === Object.keys(b).length &&
      keys.every((key) => key in b && sameLayout(a[key], b[key])))
  );
};

const sameSaved = (a: Saved, b: Saved) =>
  sameLayout(a.layout, b.layout) && sameLayouts(a.layouts, b.layouts);

/**
 * The state of one grid, outside React: a drag changes it many times a second, and only the tiles
 * that move render. The component draws it, the hook shows it to the app.
 */
export class WidgetGridEngine {
  state: EngineState;
  view: EngineView | null = null;
  /** The galleries on the page: a tile let go over one of them is removed */
  readonly galleries = new Set<HTMLElement>();

  private options: WidgetGridOptions;
  private readonly initial: Saved;
  private readonly items = new Map<string, ItemEntry>();
  private readonly sizes = new Map<string, { w: number; h: number }>();
  private readonly listeners = new Set<() => void>();
  private history: History = { past: [], future: [] };
  /** What a controlled parent was told last, and the history once it takes it */
  private asked: Asked | null = null;
  private shown: WidgetGridStore | null = null;
  private stale = true;
  /** The tiles on screen and their cells, until something changes: every tile asks for them */
  private seen: { tiles: WidgetGridLayout; cells: Map<string, Cell> | null } | null = null;

  constructor(options: WidgetGridOptions) {
    this.options = options;
    const layout = options.layout ?? options.defaultLayout;
    this.state = {
      layout: layout ? clean(layout) : null,
      layouts: cleanAll(options.layouts ?? options.defaultLayouts ?? {}),
      editing: options.editing ?? options.defaultEditing ?? false,
      draft: null,
      held: null,
      outside: false,
      active: null,
      leaving: [],
      level: 'base',
      cols: 1,
      arrangement: 0,
      declared: 0,
      metrics: null,
      gestures: null,
      slots: new Map(),
      message: '',
      labels: DEFAULT_LABELS,
    };
    this.initial = {
      layout: options.defaultLayout ? clean(options.defaultLayout) : this.state.layout,
      layouts: options.defaultLayouts ? cleanAll(options.defaultLayouts) : this.state.layouts,
    };
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private get labels() {
    return this.state.labels;
  }

  private set(change: Partial<EngineState>, moves = false) {
    if (moves) {
      this.view?.capture();
      change.arrangement = this.state.arrangement + 1;
    }
    this.state = { ...this.state, ...change };
    this.stale = true;
    this.seen = null;
    // One that is back while it was going, by an undo or because the app did not let it go.
    const { leaving } = this.state;
    if (leaving.some((id) => this.has(id))) {
      this.state.leaving = leaving.filter((id) => !this.has(id));
    }
    this.listeners.forEach((listener) => listener());
  }

  /* ---- What the app gives ---- */

  /** The props of the last render. A controlled value that changed moves the tiles. */
  sync(options: WidgetGridOptions) {
    this.options = options;
    const { state } = this;
    const saved: Saved = {
      layout: options.layout ? clean(options.layout) : state.layout,
      layouts: options.layouts ? cleanAll(options.layouts) : state.layouts,
    };
    const change: Partial<EngineState> = {};
    let moves = false;
    let message: string | null = null;

    if (!sameSaved(saved, state)) {
      // An answer, maybe with a correction, or late; anything else is another layout, with no past.
      const { asked } = this;
      const taken = asked !== null && sameSaved(saved, asked.saved);
      this.history = asked && (taken || asked.waiting) ? asked.history : { past: [], future: [] };
      message = taken ? asked.message : null;
      if (!asked) this.view?.replace();
      this.asked = null;
      Object.assign(change, saved, IDLE);
      moves = true;
    }

    if (options.editing !== undefined && options.editing !== state.editing) {
      if (!options.editing) {
        // A new layout from the app comes before what is in hand.
        if (!moves) this.drop();
        this.view?.still();
      }
      this.view?.holdFocus();
      change.editing = options.editing;
      message = this.saidOf(options.editing);
    }
    if (Object.keys(change).length) this.set(change, moves);
    if (message) this.say(message);
  }

  register(entry: ItemEntry) {
    const before = this.items.get(entry.id);
    this.items.set(entry.id, entry);
    this.seen = null;
    if (!before || !shallowEqual(pick(entry), pick(before))) {
      this.set({ declared: this.state.declared + 1 });
    }
  }

  unregister(entry: ItemEntry) {
    if (this.items.get(entry.id) !== entry) return;
    this.items.delete(entry.id);
    if (this.state.held?.id === entry.id) this.cancel();
    this.set({ declared: this.state.declared + 1 });
  }

  item(id: string) {
    return this.items.get(id);
  }

  label(id: string) {
    return this.items.get(id)?.label ?? id;
  }

  /** The width on screen has changed, and with it the columns. */
  setLevel(level: string, cols: number) {
    if (level === this.state.level && cols === this.state.cols) return;
    this.cancel();
    // The page has the new columns already: the tiles set off from where they were seen before.
    this.set({ level, cols, arrangement: this.state.arrangement + 1 });
  }

  /** The grid is on the page. */
  connect(view: EngineView, gestures: Gestures) {
    this.view = view;
    this.set({ gestures });
    return () => {
      this.view = null;
      this.set({ gestures: null });
    };
  }

  /** The words of the first render, which a server writes too. */
  startWith(labels: WidgetGridLabels) {
    this.state = { ...this.state, labels };
  }

  setLabels(labels: WidgetGridLabels) {
    if (labels !== this.state.labels) this.set({ labels });
  }

  setMetrics(metrics: Metrics) {
    if (!shallowEqual(this.state.metrics, metrics)) this.set({ metrics });
  }

  /** Where a gallery shows the preview of a widget, which the widget itself draws there. */
  setSlot(id: string, element: HTMLElement) {
    this.set({
      slots: new Map(this.state.slots).set(id, [...(this.state.slots.get(id) ?? []), element]),
    });
    return () => {
      const slots = new Map(this.state.slots);
      const left = slots.get(id)?.filter((other) => other !== element);
      if (left?.length) slots.set(id, left);
      else slots.delete(id);
      this.set({ slots });
    };
  }

  /* ---- What is on the grid ---- */

  /**
   * The declared items in the order of the code: child by child, and those of one child, which the
   * grid never sorts, as they are on the page.
   */
  private declared(): ItemEntry[] {
    return [...this.items.values()].sort((a, b) => {
      if (a.slot.key !== b.slot.key) return a.slot.index - b.slot.index;
      const [from, to] = [a.anchor(), b.anchor()];
      if (!from || !to) return 0;
      return from.compareDocumentPosition(to) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
  }

  /** The layout of a grid that has none yet. */
  private written(): WidgetGridLayout {
    return this.declared().map(({ id, w, h }) => ({ id, w, h }));
  }

  /** The items of each child of the grid, by its key. */
  children(): Map<string, string[]> {
    const children = new Map<string, string[]>();
    this.items.forEach(({ id, slot: { key } }) =>
      children.set(key, [...(children.get(key) ?? []), id])
    );
    return children;
  }

  /** What is saved, or about to be: two changes in a row are both kept. */
  private get base(): Saved {
    return this.asked?.waiting ? this.asked.saved : this.state;
  }

  private get log(): History {
    return this.asked?.waiting ? this.asked.history : this.history;
  }

  private own() {
    return this.state.level in this.base.layouts;
  }

  /** What is saved for a width of `cols`: its own layout or the shared one, null for no layout yet. */
  private savedAt(level: string): WidgetGridLayout | null {
    return this.base.layouts[level] ?? this.base.layout;
  }

  /** What is saved for this width, with the entries whose item is not declared. */
  private saved(): WidgetGridLayout {
    return this.savedAt(this.state.level) ?? this.written();
  }

  private visible(layout: WidgetGridLayout) {
    return layout.filter(({ id }) => this.items.has(id));
  }

  /** What a width of `cols` shows: with a tile in hand, the draft for the one on screen. */
  layoutAt(level: string): WidgetGridLayout | null {
    return (level === this.state.level && this.state.draft) || this.savedAt(level);
  }

  /** The order the page is written in, null when it is the one of the code. It reads the same on the server. */
  order(): string[] | null {
    return this.savedAt(this.state.level)?.map(({ id }) => id) ?? null;
  }

  /** The page has other children, or in another order: a component may have sorted its own items. */
  reordered() {
    if (this.state.draft || this.savedAt(this.state.level)) return;
    if (sameLayout(this.written(), this.current())) return;
    this.set({ declared: this.state.declared + 1 });
  }

  /** The tiles on screen, in order. */
  current(): WidgetGridLayout {
    this.seen ??= { tiles: this.visible(this.state.draft ?? this.saved()), cells: null };
    return this.seen.tiles;
  }

  private cells(): Map<string, Cell> {
    const tiles = this.current();
    return (this.seen!.cells ??= pack(tiles, this.state.cols));
  }

  has(id: string) {
    return this.current().some((item) => item.id === id);
  }

  /** On the page as a tile: at this width or at another one, where the style sheet shows it. */
  isTile(id: string) {
    const { layout, layouts, draft, held, leaving } = this.state;
    return (
      (!layout && !draft) ||
      held?.id === id ||
      leaving.includes(id) ||
      [layout, draft, ...Object.values(layouts)].some((list) => list?.some((it) => it.id === id))
    );
  }

  /** Nothing on the grid at this width. Before the items are there, what the layout says. */
  isEmpty() {
    return (this.state.declared ? this.current() : this.order())?.length === 0;
  }

  available(): WidgetGridItemInfo[] {
    const saved = new Set(this.saved().map(({ id }) => id));
    return this.declared()
      .filter(({ id }) => !saved.has(id))
      .map(({ id, label }) => ({ id, label, ...this.sizeOf(id) }));
  }

  /** Where a tile is, all from 1. */
  place(id: string) {
    const tiles = this.current();
    const cell = this.cells().get(id);
    return {
      column: (cell?.x ?? 0) + 1,
      row: (cell?.y ?? 0) + 1,
      index: tiles.findIndex((item) => item.id === id) + 1,
      count: tiles.length,
    };
  }

  /** The size a tile is seen at: no more columns than there are. */
  sizeSeen(id: string) {
    const { w, h } = this.current().find((item) => item.id === id) ?? this.sizeOf(id);
    return { w: Math.min(w, this.state.cols), h };
  }

  /** The one tile that Tab goes to: the arrows go to the others. */
  tabStop(): string | null {
    const tiles = this.current();
    const { active } = this.state;
    return tiles.some(({ id }) => id === active) ? active : (tiles[0]?.id ?? null);
  }

  setActive(id: string) {
    if (id !== this.state.active) this.set({ active: id });
  }

  say(message: string) {
    if (this.asked?.waiting) {
      this.asked.message = message;
      return;
    }
    // The same words twice in a row are read once: a space that is not seen makes them new.
    this.set({ message: message === this.state.message ? `${message}\u00a0` : message });
  }

  /* ---- Changes that are saved ---- */

  /** Puts back, after the tile they followed, the entries whose item is not declared. */
  private withHidden(next: WidgetGridLayout): WidgetGridLayout {
    const saved = this.saved();
    const result = [...next];
    saved.forEach((entry, i) => {
      if (this.items.has(entry.id)) return;
      const before = saved.slice(0, i).findLast(({ id }) => result.some((it) => it.id === id));
      result.splice(before ? result.findIndex(({ id }) => id === before.id) + 1 : 0, 0, entry);
    });
    return result;
  }

  /** The tiles that go with this change: each keeps the size it had, for when it comes back. */
  private leavingFor(next: WidgetGridLayout) {
    const stays = new Set(next.map(({ id }) => id));
    const gone = this.visible(this.saved()).filter(({ id }) => !stays.has(id));
    gone.forEach(({ id, w, h }) => this.sizes.set(id, { w, h }));
    return this.leave(gone.map(({ id }) => id));
  }

  private leave(ids: string[]) {
    ids.forEach((id) => this.view?.still(id));
    if (ids.length) {
      setTimeout(() => {
        this.set({ leaving: this.state.leaving.filter((id) => !ids.includes(id)) });
      }, LEAVING);
    }
    return [...new Set([...this.state.leaving, ...ids])];
  }

  private emit(next: Saved, history: History) {
    const { state, options } = this;
    const before = this.now();
    const layout = next.layout ?? this.written();
    const layoutChanged = !sameLayout(layout, before.layout);
    const layoutsChanged = !sameLayouts(next.layouts, before.layouts);
    const asks =
      this.asked?.waiting ||
      (layoutChanged && options.layout !== undefined) ||
      (layoutsChanged && options.layouts !== undefined);

    const shown = (this.own() && next.layouts[state.level]) || layout;
    const change: Partial<EngineState> = { ...IDLE, leaving: this.leavingFor(shown) };
    if (layoutChanged && options.layout === undefined) change.layout = layout;
    if (layoutsChanged && options.layouts === undefined) change.layouts = next.layouts;
    if (asks) {
      // A controlled grid keeps showing the change until the app has had the time to take it.
      change.draft = shown;
      const saved: Saved = {
        layout: options.layout === undefined ? (change.layout ?? state.layout) : layout,
        layouts: next.layouts,
      };
      const asked: Asked = { saved, history, waiting: true, message: null };
      this.asked = asked;
      requestAnimationFrame(() => {
        asked.waiting = false;
        if (this.asked !== asked) return;
        // A change and its undo in a row: the app is where it was, and there is no answer to wait for.
        const taken = sameSaved(saved, this.state);
        if (taken) this.history = history;
        if (!this.state.held) this.set({ draft: null }, true);
        if (taken && asked.message) this.say(asked.message);
      });
    } else {
      this.history = history;
    }
    this.set(change, true);
    if (layoutChanged) options.onLayoutChange?.(layout);
    if (layoutsChanged) options.onLayoutsChange?.(next.layouts);
  }

  private commit(tiles: WidgetGridLayout): boolean {
    const { layout, layouts } = this.base;
    const { level } = this.state;
    const next = this.withHidden(tiles);
    if (sameLayout(next, this.saved())) {
      if (this.state.draft || this.state.held) {
        this.set(IDLE, true);
      }
      return false;
    }
    this.emit(
      this.own() ? { layout, layouts: { ...layouts, [level]: next } } : { layout: next, layouts },
      this.extended()
    );
    return true;
  }

  /** With no layout yet, the one it stands for: an undo has to have something to go back to. */
  private now(): Saved {
    return { layout: this.base.layout ?? this.written(), layouts: this.base.layouts };
  }

  /** The history once a new change is saved. */
  private extended(): History {
    return { past: [...this.log.past, this.now()].slice(-HISTORY), future: [] };
  }

  /** Takes the last of one side of the history, and leaves what there is now on the other. */
  private travel(from: 'past' | 'future', done: string, nothing: string) {
    this.cancel();
    const history = this.log;
    const to = from === 'past' ? 'future' : 'past';
    const next = history[from].at(-1);
    if (next) {
      const [less, more] = [history[from].slice(0, -1), [...history[to], this.now()]];
      this.emit(
        next,
        from === 'past' ? { past: less, future: more } : { past: more, future: less }
      );
    }
    this.say(next ? done : nothing);
  }

  undo = () => this.travel('past', this.labels.undone, this.labels.nothingToUndo);

  redo = () => this.travel('future', this.labels.redone, this.labels.nothingToRedo);

  reset = () => {
    this.cancel();
    const first = { ...this.initial, layout: this.initial.layout ?? this.written() };
    if (sameSaved(first, this.now())) return;
    this.emit(first, this.extended());
    this.say(this.labels.reset);
  };

  /** The size an item comes back with. */
  sizeOf(id: string) {
    const entry = this.items.get(id);
    return this.sizes.get(id) ?? { w: entry?.w ?? 1, h: entry?.h ?? 1 };
  }

  withNew(id: string, index: number): WidgetGridLayout {
    const tiles = this.visible(this.saved());
    return moveTo([...tiles, { id, ...this.sizeOf(id) }], id, index);
  }

  add = (id: string, index = Infinity) => {
    this.cancel();
    if (!this.items.has(id) || this.has(id)) return;
    this.commit(this.withNew(id, index));
    this.say(this.labels.added(this.label(id), this.place(id)));
  };

  /** From a gallery: it goes from there to its place, which comes into view. */
  addFrom(id: string, from: DOMRect) {
    this.view?.arrive(id, from);
    this.add(id);
  }

  remove = (id: string) => this.take(id, false);

  /** The user removes it, by badge, by key or over the gallery: the focus goes to the next tile. */
  discard(id: string) {
    this.take(id, true);
  }

  private take(id: string, byUser: boolean) {
    if (this.state.held?.id !== id) this.cancel();
    const tiles = this.visible(this.saved());
    const index = tiles.findIndex((item) => item.id === id);
    if (index < 0) return;
    const rest = tiles.filter((item) => item.id !== id);
    this.commit(rest);
    this.view?.passFocus(id, rest[Math.min(index, rest.length - 1)]?.id ?? null, byUser);
    this.say(this.labels.removed(this.label(id), this.galleries.size > 0));
  }

  move = (id: string, index: number) => {
    this.cancel();
    if (!this.has(id) || !this.commit(moveTo(this.current(), id, index))) return;
    this.say(this.labels.dropped(this.label(id), this.place(id)));
  };

  resize = (id: string, size: { w?: number; h?: number }) => {
    this.cancel();
    if (!this.has(id) || !this.commit(this.sized(id, size))) return;
    this.say(this.labels.resized(this.label(id), this.sizeSeen(id)));
  };

  /** The layout with the tile at another size: a side the caller does not change keeps what is saved. */
  sized(id: string, size: { w?: number; h?: number }): WidgetGridLayout {
    const entry = this.items.get(id);
    return this.current().map((item) => {
      if (item.id !== id) return item;
      const { cols } = this.state;
      const next = clampSize({ w: size.w ?? item.w, h: size.h ?? item.h }, entry ?? {}, cols);
      return {
        id,
        w: size.w === undefined || next.w === Math.min(item.w, cols) ? item.w : next.w,
        h: size.h === undefined ? item.h : next.h,
      };
    });
  }

  /* ---- A tile in hand ---- */

  hold(id: string, kind: HoldKind, by: HoldBy, isNew = false) {
    this.drop();
    this.view?.still(id);
    const draft = isNew ? this.withNew(id, Infinity) : this.visible(this.saved());
    const active = isNew ? this.state.active : id;
    this.set({ held: { id, kind, by, isNew }, draft, active, outside: isNew }, true);
    if (by !== 'drag') this.say(this.labels.pickedUp(this.label(id), this.place(id)));
  }

  /** Where the tile would land, or how big it would be, if it were let go now. */
  arrange(draft: WidgetGridLayout, outside = false) {
    const { state } = this;
    if (!state.held) return;
    if (outside !== state.outside || !sameLayout(draft, this.current())) {
      this.set({ draft, outside }, true);
    }
  }

  /** Lets the tile go where it is. */
  drop() {
    const { held, outside, draft } = this.state;
    if (!held || !draft) return;
    const { id, isNew, kind } = held;
    if (outside) {
      if (isNew) this.cancel();
      else this.discard(id);
      return;
    }
    this.commit(this.visible(draft));
    const label = this.label(id);
    this.say(
      isNew
        ? this.labels.added(label, this.place(id))
        : kind === 'move'
          ? this.labels.dropped(label, this.place(id))
          : this.labels.resized(label, this.sizeSeen(id))
    );
  }

  /** Lets the tile go back where it was. */
  cancel(announce = false) {
    const { held } = this.state;
    if (!held) return;
    this.set({ ...IDLE, ...(held.isNew && { leaving: this.leave([held.id]) }) }, true);
    if (announce) this.say(this.labels.cancelled(this.label(held.id)));
  }

  /* ---- The keyboard, and a tap that picks up ---- */

  /** Puts the tile in hand in the place of another one. */
  landOn(target: string) {
    const { held } = this.state;
    const tiles = this.current();
    if (!held) return;
    this.arrange(
      moveTo(
        tiles,
        held.id,
        tiles.findIndex(({ id }) => id === target)
      )
    );
    this.drop();
  }

  toggleHold(id: string, by: HoldBy) {
    const { held } = this.state;
    if (held?.id === id) this.drop();
    else this.hold(id, 'move', by);
  }

  /** An arrow: to the next tile, or to the next place for the one in hand. */
  step(id: string, direction: Direction) {
    const { held, cols } = this.state;
    const tiles = this.current();
    if (held?.id !== id) {
      const next = neighbour(tiles, id, direction, cols);
      if (next) this.view?.focus(next);
      return;
    }
    const index = indexTowards(tiles, id, direction, cols);
    if (tiles[index]?.id === id) this.say(this.labels.edge);
    else this.stepTo(id, index);
  }

  /** The first and the last place. */
  stepTo(id: string, index: number) {
    const tiles = this.current();
    if (this.state.held?.id !== id) {
      this.view?.focus(tiles[Math.min(index, tiles.length - 1)].id);
      return;
    }
    this.arrange(moveTo(tiles, id, index));
    this.say(this.labels.moved(this.label(id), this.place(id)));
  }

  /** One cell more or one less. */
  grow(id: string, by: { w?: number; h?: number }) {
    const { w, h } = this.sizeSeen(id);
    this.resizeNow(id, { w: by.w && w + by.w, h: by.h && h + by.h });
  }

  /** A tap on the corner: the next size, and from the biggest back to the smallest. */
  nextSize(id: string) {
    const { w, h } = this.sizeSeen(id);
    const limits: WidgetGridLimits = this.items.get(id) ?? {};
    const { cols } = this.state;
    const least = clampSize({ w: 1, h: 1 }, limits, cols);
    const most = clampSize({ w: cols, h: limits.maxH ?? Math.max(h, TALLEST) }, limits, cols);
    if (w < most.w) this.resizeNow(id, { w: w + 1 });
    else this.resizeNow(id, { w: least.w, h: h < most.h ? h + 1 : least.h });
  }

  private resizeNow(id: string, size: { w?: number; h?: number }) {
    if (!this.has(id) || this.items.get(id)?.resizable === false) return;
    const before = this.sizeSeen(id);
    const next = this.sized(id, size);
    if (this.state.held) this.arrange(next);
    else this.commit(next);
    const after = this.sizeSeen(id);
    const same = before.w === after.w && before.h === after.h;
    this.say(this.labels[same ? 'limit' : 'resized'](this.label(id), after));
  }

  /* ---- The edit mode ---- */

  /** The app lets the grid start the edit mode by itself. */
  canStart() {
    return this.options.editing === undefined || this.options.onEditingChange !== undefined;
  }

  setEditing = (editing: boolean) => {
    if (editing === this.state.editing) return;
    if (!editing) this.drop();
    if (this.options.editing === undefined) {
      if (!editing) this.view?.still();
      this.view?.holdFocus();
      this.set({ editing });
      this.say(this.saidOf(editing));
    }
    this.options.onEditingChange?.(editing);
  };

  toggleEditing = () => this.setEditing(!this.state.editing);

  private saidOf(editing: boolean) {
    return editing ? this.labels.started(this.current().length) : this.labels.ended;
  }

  /* ---- What the app sees ---- */

  /** The same object until something the app can see has changed: a drag does not render it. */
  show = (): WidgetGridStore => {
    const { shown, state, log } = this;
    if (shown && !this.stale) return shown;
    this.stale = false;
    const next = {
      layout: this.base.layout ?? this.written(),
      layouts: this.base.layouts,
      tiles: this.visible(this.saved()),
      editing: state.editing,
      available: this.available(),
      canUndo: log.past.length > 0,
      canRedo: log.future.length > 0,
    };
    const same =
      shown &&
      sameLayout(shown.layout, next.layout) &&
      sameLayout(shown.tiles, next.tiles) &&
      sameLayout(shown.available, next.available) &&
      shown.layouts === next.layouts &&
      shown.editing === next.editing &&
      shown.canUndo === next.canUndo &&
      shown.canRedo === next.canRedo &&
      shown.available.every(({ label }, i) => label === next.available[i].label);
    if (same) return shown;
    this.shown = {
      ...next,
      setEditing: this.setEditing,
      toggleEditing: this.toggleEditing,
      add: this.add,
      remove: this.remove,
      move: this.move,
      resize: this.resize,
      undo: this.undo,
      redo: this.redo,
      reset: this.reset,
    };
    return this.shown;
  };
}
