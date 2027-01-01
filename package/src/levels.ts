import { px, type MantineTheme } from '@mantine/core';

/** A value for every width of the grid, by theme breakpoint or by a width of its own: `{ base: 2, '520px': 4 }`. */
export type ContainerProp<T> = T | ({ base?: T } & Record<string, T>);

const isResponsive = <T>(value: ContainerProp<T> | undefined): value is Record<string, T> =>
  typeof value === 'object' && value !== null;

/** The widths a responsive prop names, from the narrowest, as `[key, min-width]`. */
function widthsOf(value: Record<string, unknown>, theme: MantineTheme): [string, string][] {
  const breakpoints = theme.breakpoints as Record<string, string>;
  return Object.keys(value)
    .filter((key) => key !== 'base')
    .map((key): [string, string] => [key, breakpoints[key] ?? key])
    .sort((a, b) => Number(px(a[1])) - Number(px(b[1])));
}

export interface Level {
  key: string;
  /** `null` for `base` */
  minWidth: string | null;
  cols: number;
}

const columns = (value: number | undefined, fallback: number) =>
  Math.max(1, Math.round(Number(value) || fallback));

/** The widths at which the number of columns changes. */
export function levelsOf(cols: ContainerProp<number>, theme: MantineTheme): Level[] {
  if (!isResponsive(cols)) return [{ key: 'base', minWidth: null, cols: columns(cols, 1) }];
  const levels: Level[] = [{ key: 'base', minWidth: null, cols: columns(cols.base, 1) }];
  widthsOf(cols, theme).forEach(([key, minWidth]) => {
    levels.push({ key, minWidth, cols: columns(cols[key], levels[levels.length - 1].cols) });
  });
  return levels;
}

type Variables = Record<string, string | number | undefined>;

/** CSS for a base and for the widths of the container above it. */
export function containerStyles(entries: { minWidth: string | null; styles: Variables }[]) {
  const styles: Variables = {};
  const queries = new Map<string, Variables>();
  entries.forEach(({ minWidth, styles: own }) => {
    if (minWidth === null) Object.assign(styles, own);
    else queries.set(minWidth, { ...queries.get(minWidth), ...own });
  });
  return {
    styles: styles as React.CSSProperties,
    container: [...queries]
      .sort((a, b) => Number(px(a[0])) - Number(px(b[0])))
      .map(([minWidth, own]) => ({
        query: `widget-grid (min-width: ${minWidth})`,
        styles: own as React.CSSProperties,
      })),
  };
}

/** One variable of a prop that may change with the width. */
export function responsive<T>(
  value: ContainerProp<T> | undefined,
  theme: MantineTheme,
  toCss: (value: T) => Variables
) {
  if (value === undefined) return [];
  if (!isResponsive(value)) return [{ minWidth: null, styles: toCss(value) }];
  return [
    ...(value.base === undefined ? [] : [{ minWidth: null, styles: toCss(value.base) }]),
    ...widthsOf(value, theme).map(([key, minWidth]) => ({ minWidth, styles: toCss(value[key]) })),
  ];
}
