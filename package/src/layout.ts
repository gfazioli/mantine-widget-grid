import { clamp } from '@mantine/hooks';

/** One tile of a layout: which it is and how many columns and rows it takes. */
export interface WidgetGridLayoutItem {
  id: string;
  w: number;
  h: number;
}

/** The tiles in order. Each one takes the first place it fits in, so there is no position to save. */
export type WidgetGridLayout = WidgetGridLayoutItem[];

export interface WidgetGridLimits {
  minW?: number;
  maxW?: number;
  minH?: number;
  maxH?: number;
}

/** A place in the grid, counted in columns and rows from 0. */
export interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The sizes of the grid on screen, in px. */
export interface Metrics {
  cols: number;
  colWidth: number;
  rowHeight: number;
  colGap: number;
  rowGap: number;
  /** Right to left: the first column is on the right */
  rtl: boolean;
  width: number;
}

/** Gives tiles their place one by one: the first free one from the top. */
function packer(cols: number) {
  const taken = new Set<number>();
  const fits = ({ x, y, w, h }: Cell) => {
    for (let row = y; row < y + h; row++) {
      for (let col = x; col < x + w; col++) {
        if (taken.has(row * cols + col)) return false;
      }
    }
    return true;
  };
  const find = ({ w: wanted, h }: { w: number; h: number }): Cell => {
    const w = clamp(wanted, 1, cols);
    for (let y = 0; ; y++) {
      for (let x = 0; x + w <= cols; x++) {
        const cell = { x, y, w, h };
        if (fits(cell)) return cell;
      }
    }
  };
  const take = (cell: Cell) => {
    for (let row = cell.y; row < cell.y + cell.h; row++) {
      for (let col = cell.x; col < cell.x + cell.w; col++) taken.add(row * cols + col);
    }
    return cell;
  };
  return { find, take };
}

/**
 * Where `grid-auto-flow: row dense` puts each tile: in order, the first free place from the top.
 * The browser lays the grid out, this answers "where would it land" without touching the page.
 */
export function pack(layout: WidgetGridLayout, cols: number): Map<string, Cell> {
  const { find, take } = packer(cols);
  return new Map(layout.map((item) => [item.id, take(find(item))]));
}

/** Where the tile lands at each index it can have: the ones after it never change its place. */
export function landings(layout: WidgetGridLayout, id: string, cols: number): Cell[] {
  const { find, take } = packer(cols);
  const item = layout.find((entry) => entry.id === id)!;
  const cells = layout
    .filter((entry) => entry !== item)
    .map((other) => {
      const cell = find(item);
      take(find(other));
      return cell;
    });
  return [...cells, find(item)];
}

/** Left and top of a cell in px, from the corner of the grid. */
export function cellOrigin(cell: Cell, metrics: Metrics) {
  const { colWidth, colGap, rowHeight, rowGap, rtl, width } = metrics;
  const start = cell.x * (colWidth + colGap);
  return {
    left: rtl ? width - start - tileSize(cell, metrics).width : start,
    top: cell.y * (rowHeight + rowGap),
  };
}

/** Width and height of a tile in px. */
export function tileSize({ w, h }: { w: number; h: number }, metrics: Metrics) {
  const cols = Math.min(w, metrics.cols);
  return {
    width: cols * metrics.colWidth + (cols - 1) * metrics.colGap,
    height: h * metrics.rowHeight + (h - 1) * metrics.rowGap,
  };
}

/** The layout with the tile at another index. */
export function moveTo(layout: WidgetGridLayout, id: string, index: number): WidgetGridLayout {
  const item = layout.find((entry) => entry.id === id);
  if (!item) return layout;
  const others = layout.filter((entry) => entry !== item);
  others.splice(clamp(index, 0, others.length), 0, item);
  return others;
}

const indexOf = (layout: WidgetGridLayout, id: string) =>
  layout.findIndex((item) => item.id === id);

/** How much nearer another place has to be, in px, before the held tile leaves the one it has. */
const HYSTERESIS = 24;

/** The index whose landing place is nearest to where the tile is held. */
export function nearestIndex(
  layout: WidgetGridLayout,
  id: string,
  point: { left: number; top: number },
  metrics: Metrics
): number {
  const current = indexOf(layout, id);
  let best = current;
  let bestDistance = Infinity;
  let currentDistance = Infinity;

  landings(layout, id, metrics.cols).forEach((cell, index) => {
    const { left, top } = cellOrigin(cell, metrics);
    const distance = Math.hypot(left - point.left, top - point.top);
    if (index === current) currentDistance = distance;
    if (distance < bestDistance - 0.5) {
      bestDistance = distance;
      best = index;
    }
  });

  return currentDistance < bestDistance + HYSTERESIS ? current : best;
}

export type Direction = 'left' | 'right' | 'up' | 'down';

/** In which of two places a key takes you: the nearest on that side, in line before anything else. */
function towards(from: Cell, to: Cell, direction: Direction): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (direction === 'left' || direction === 'right') {
    const ahead = direction === 'right' ? dx : -dx;
    const inLine = to.y < from.y + from.h && from.y < to.y + to.h;
    return ahead > 0 && inLine ? ahead + Math.abs(dy) * 2 : Infinity;
  }
  const ahead = direction === 'down' ? dy : -dy;
  return ahead > 0 ? ahead * 2 + Math.abs(dx) : Infinity;
}

/** The index an arrow moves the held tile to, the one it has when there is no place on that side. */
export function indexTowards(
  layout: WidgetGridLayout,
  id: string,
  direction: Direction,
  cols: number
): number {
  const current = indexOf(layout, id);
  const cells = landings(layout, id, cols);
  const from = cells[current];
  let best = current;
  let bestDistance = Infinity;

  cells.forEach((cell, index) => {
    const distance = towards(from, cell, direction);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  if (best !== current) return best;

  // At the end of a row: on to the next place in reading order.
  const step = direction === 'right' ? 1 : direction === 'left' ? -1 : 0;
  for (let index = current + step; step && cells[index]; index += step) {
    const ahead = (cells[index].y - from.y) * cols + cells[index].x - from.x;
    if (ahead * step > 0) return index;
  }
  return current;
}

/** How far two stretches of cells are from each other, 0 when they share one. */
const gap = (from: number, length: number, to: number, toLength: number) =>
  Math.max(0, to - (from + length - 1), from - (to + toLength - 1));

/** The tile next to this one on that side: the nearest past its edge, in line with it first. */
export function neighbour(
  layout: WidgetGridLayout,
  id: string,
  direction: Direction,
  cols: number
): string | null {
  const cells = pack(layout, cols);
  const from = cells.get(id);
  if (!from) return null;
  const sideways = direction === 'left' || direction === 'right';
  const forward = direction === 'right' || direction === 'down';
  let best: string | null = null;
  let bestDistance = Infinity;
  cells.forEach((to, other) => {
    const across = gap(from.x, from.w, to.x, to.w);
    const down = gap(from.y, from.h, to.y, to.h);
    const ahead = sideways ? across : down;
    const aside = sideways ? down : across;
    const isThere = ahead > 0 && (sideways ? to.x > from.x : to.y > from.y) === forward;
    if (!isThere || (sideways && aside > 0)) return;
    const distance = ahead * 2 + aside * 3 + Math.abs(sideways ? to.y - from.y : to.x - from.x) / 8;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = other;
    }
  });
  return best;
}

/** The size a tile may take: its own limits, and never more columns than there are. */
export function clampSize(
  size: { w: number; h: number },
  limits: WidgetGridLimits,
  cols: number
): { w: number; h: number } {
  const minW = Math.min(Math.max(1, limits.minW ?? 1), cols);
  const maxW = Math.max(minW, Math.min(limits.maxW ?? cols, cols));
  const minH = Math.max(1, limits.minH ?? 1);
  const maxH = Math.max(minH, limits.maxH ?? Infinity);
  return { w: clamp(Math.round(size.w), minW, maxW), h: clamp(Math.round(size.h), minH, maxH) };
}

export function sameLayout(a: WidgetGridLayout | null, b: WidgetGridLayout | null): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  return a.every((item, i) => item.id === b[i].id && item.w === b[i].w && item.h === b[i].h);
}
