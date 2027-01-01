import {
  Box,
  createVarsResolver,
  factory,
  getRadius,
  getSpacing,
  getThemeColor,
  InlineStyles,
  rem,
  useMantineTheme,
  useProps,
  useRandomClassName,
  useStyles,
  VisuallyHidden,
  type BoxProps,
  type ElementProps,
  type Factory,
  type MantineColor,
  type MantineRadius,
  type MantineSpacing,
  type StylesApiProps,
} from '@mantine/core';
import { useId, useIsomorphicEffect, useMergedRef } from '@mantine/hooks';
import React, { useMemo, useRef, useState } from 'react';
import {
  engineOf,
  type WidgetGridEngine,
  type WidgetGridOptions,
  type WidgetGridStore,
} from './engine';
import { Gestures } from './gestures';
import { DEFAULT_LABELS, type WidgetGridLabels } from './labels';
import { containerStyles, levelsOf, responsive, type ContainerProp } from './levels';
import { useEngine, useWidgetGrid } from './use-widget-grid';
import { GridView } from './view';
import { WidgetGridProvider } from './WidgetGrid.context';
import { WidgetGridGallery } from './WidgetGridGallery';
import { WidgetGridItem } from './WidgetGridItem';
import classes from './WidgetGrid.module.css';

export type WidgetGridVariant = 'default' | 'bare';

export type WidgetGridStylesNames =
  | 'root'
  | 'grid'
  | 'item'
  | 'mover'
  | 'jiggler'
  | 'card'
  | 'content'
  | 'remove'
  | 'removeIcon'
  | 'resize'
  | 'resizeIcon'
  | 'size'
  | 'preview'
  | 'edit'
  | 'empty';

export type WidgetGridCssVariables = {
  root:
    | '--widget-grid-radius'
    | '--widget-grid-padding'
    | '--widget-grid-color'
    | '--widget-grid-jiggle-travel';
};

export interface WidgetGridBaseProps extends WidgetGridOptions {
  /** What `useWidgetGrid` returns. The layout and the edit mode are then the hook's, and the props above are not read */
  store?: WidgetGridStore;

  /** Number of columns, or one for every width of the grid, by theme breakpoint or by a width of its own, `{ base: 2, '520px': 4, '820px': 6 }` by default */
  cols?: ContainerProp<number>;

  /** Height of a row, numbers are converted to rem, or `'square'` for cells as tall as they are wide, `116` by default. It may change with the width of the grid, as `cols` */
  rowHeight?: ContainerProp<number | string>;

  /** Key of `theme.spacing` or any valid CSS value to set the space between the tiles, `'md'` by default. It may change with the width of the grid, as `cols` */
  gap?: ContainerProp<MantineSpacing>;

  /** A long press on a tile starts the edit mode, and so does a button that only the keyboard finds, `true` by default. What has `data-no-long-press` is left out of it */
  longPress?: boolean;

  /** A click on an empty part of the page ends the edit mode, `true` by default */
  closeOnClickOutside?: boolean;

  /** The tiles jiggle in the edit mode, `true` by default. They never do with reduced motion */
  jiggle?: boolean;

  /** Key of `theme.radius` or any valid CSS value to set the radius of the tiles, `'lg'` by default */
  radius?: MantineRadius;

  /** Key of `theme.spacing` or any valid CSS value to set the padding of the tiles, `'md'` by default */
  padding?: MantineSpacing;

  /** Key of `theme.colors` or any valid CSS color of the place where a tile lands and of the focus ring, `theme.primaryColor` by default */
  color?: MantineColor;

  /** What the grid says to a screen reader, to translate or to reword */
  labels?: Partial<WidgetGridLabels>;

  /** The `WidgetGrid.Item` of every widget, the ones in the gallery too */
  children?: React.ReactNode;
}

export interface WidgetGridProps
  extends
    BoxProps,
    WidgetGridBaseProps,
    StylesApiProps<WidgetGridFactory>,
    ElementProps<'div', keyof WidgetGridBaseProps> {}

export type WidgetGridFactory = Factory<{
  props: WidgetGridProps;
  ref: HTMLDivElement;
  stylesNames: WidgetGridStylesNames;
  vars: WidgetGridCssVariables;
  variant: WidgetGridVariant;
  staticComponents: {
    Item: typeof WidgetGridItem;
    Gallery: typeof WidgetGridGallery;
  };
}>;

const defaultProps = {
  cols: { base: 2, '520px': 4, '820px': 6 },
  rowHeight: 116,
  gap: 'md',
  longPress: true,
  closeOnClickOutside: true,
  jiggle: true,
  variant: 'default',
} satisfies Partial<WidgetGridProps>;

const varsResolver = createVarsResolver<WidgetGridFactory>((theme, { radius, padding, color }) => ({
  root: {
    '--widget-grid-radius': radius === undefined ? undefined : getRadius(radius),
    '--widget-grid-padding': padding === undefined ? undefined : getSpacing(padding),
    '--widget-grid-color': color === undefined ? undefined : getThemeColor(color, theme),
    '--widget-grid-jiggle-travel': undefined,
  },
}));

/** The browser reads and tabs through the tiles as they are seen, whatever their order in the page. */
const readsByPlace = () =>
  typeof CSS !== 'undefined' && !!CSS.supports?.('reading-flow', 'grid-rows');

function sortChildren(children: React.ReactNode, order: string[] | null) {
  if (!order) return children;
  const places = new Map(order.map((id, index) => [id, index]));
  const place = (child: React.ReactNode) =>
    (React.isValidElement<{ id?: string }>(child) ? places.get(child.props.id ?? '') : undefined) ??
    places.size;
  return React.Children.toArray(children).sort((a, b) => place(a) - place(b));
}

export const WidgetGrid = factory<WidgetGridFactory>((_props) => {
  const props = useProps('WidgetGrid', defaultProps, _props);
  const {
    layout,
    defaultLayout,
    onLayoutChange,
    layouts,
    defaultLayouts,
    onLayoutsChange,
    editing: editingProp,
    defaultEditing,
    onEditingChange,
    store,
    cols,
    rowHeight,
    gap,
    longPress,
    closeOnClickOutside,
    jiggle,
    radius: _radius,
    padding: _padding,
    color: _color,
    labels,
    children,
    classNames,
    className,
    style,
    styles,
    unstyled,
    vars,
    variant,
    mod,
    attributes,
    'aria-label': ariaLabel,
    onKeyDown,
    onBlur,
    ref,
    ...others
  } = props;

  const theme = useMantineTheme();
  const responsiveClassName = useRandomClassName();
  const helpId = useId();

  const own = useWidgetGrid({
    layout,
    defaultLayout,
    onLayoutChange,
    layouts,
    defaultLayouts,
    onLayoutsChange,
    editing: editingProp,
    defaultEditing,
    onEditingChange,
  });
  const engine = engineOf(store ?? own);
  const words = useMemo(() => ({ ...DEFAULT_LABELS, ...labels }), [labels]);
  useIsomorphicEffect(() => engine.setLabels(words), [engine, words]);

  const getStyles = useStyles<WidgetGridFactory>({
    name: 'WidgetGrid',
    props,
    classes,
    className,
    style,
    classNames,
    styles,
    unstyled,
    vars,
    attributes,
    varsResolver,
  });

  const editing = useEngine(engine, () => engine.state.editing);
  const dragging = useEngine(engine, () => engine.state.held !== null);
  const arrangement = useEngine(engine, () => engine.state.arrangement);

  // With no script there is no edit mode to start
  const awake = useEngine(engine, () => engine.state.gestures !== null);
  const empty = useEngine(engine, () => engine.isEmpty());

  /* ---- On the page ---- */

  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const view = useMemo(() => new GridView(engine), [engine]);
  const options = useRef({ longPress: true, closeOnClickOutside: true });
  const levels = useMemo(() => levelsOf(cols, theme), [cols, theme]);
  useIsomorphicEffect(() => {
    options.current = { longPress, closeOnClickOutside };
  });

  const grids = containerStyles([
    ...levels.map(({ minWidth, cols: count }, index) => ({
      minWidth,
      styles: { '--widget-grid-cols': count, '--_level': index },
    })),
    ...responsive(gap, theme, (value) => ({ '--widget-grid-gap': getSpacing(value) })),
    ...responsive(rowHeight, theme, (value) => ({
      '--widget-grid-row-height': value === 'square' ? 'var(--_column)' : rem(value),
    })),
  ]);
  const gridsKey = JSON.stringify(grids);

  useIsomorphicEffect(() => {
    view.attach(root.current!, grid.current!);
    const gestures = new Gestures(engine, view, () => options.current);
    const release = gestures.attach();
    const disconnect = engine.connect(view, gestures);
    return () => {
      release();
      disconnect();
      view.detach();
    };
  }, [engine, view]);

  // The style sheet says which width this is, so that the script and the page never disagree.
  useIsomorphicEffect(() => {
    const element = grid.current!;
    const read = () => {
      const index = parseInt(getComputedStyle(element).getPropertyValue('--_level'), 10);
      const found = levels[index];
      const { level, cols } = engine.state;
      // With other columns the tiles set off from the cells they had, or else nothing moves.
      if (found && (found.key !== level || found.cols !== cols)) {
        engine.setLevel(found.key, found.cols);
      } else {
        view.capture();
      }
      if (element.offsetWidth) engine.setMetrics(view.metrics());
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, [engine, view, levels, gridsKey]);

  /* ---- The order of the page ---- */

  // The cells follow `order`, which Tab and a screen reader do not. So the page is written in the
  // order of the layout, but never while a tile may be in hand: a node that moves reloads its iframes.
  const [byPlace, setByPlace] = useState(false);
  useIsomorphicEffect(() => setByPlace(readsByPlace()), []);
  const written = useRef<{ order: string[] | null } | null>(null);
  if (!written.current || (!editing && !byPlace)) written.current = { order: engine.order() };
  const { order } = written.current;
  const sorted = useMemo(() => sortChildren(children, order), [children, order?.join('\n')]);

  useIsomorphicEffect(() => engine.reordered(), [engine, sorted]);

  useIsomorphicEffect(() => view.settle(), [view, arrangement, sorted]);

  useIsomorphicEffect(() => {
    view.calm();
    view.restoreFocus();
  }, [view, editing]);

  /* ---- Keys ---- */

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !engine.state.editing) return;
    const key = event.key.toLowerCase();
    const undoes = (event.metaKey || event.ctrlKey) && !event.altKey;
    if (undoes && key === 'z') {
      event.preventDefault();
      if (event.shiftKey) engine.redo();
      else engine.undo();
    } else if (event.ctrlKey && !event.altKey && key === 'y') {
      event.preventDefault();
      engine.redo();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (engine.state.held) engine.cancel(true);
      else engine.setEditing(false);
    }
  };

  // A tile picked up by key or by tap is put down when the focus goes somewhere else.
  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    onBlur?.(event);
    const { held } = engine.state;
    const stays = grid.current!.contains(event.relatedTarget) || !document.hasFocus();
    if (held && held.by !== 'drag' && !stays) engine.drop();
  };

  const rootStyles = getStyles('root');
  const variables = Object.entries(rootStyles.style ?? {}).filter(([key]) => key.startsWith('--'));
  const lookKey = JSON.stringify(variables);
  const look = useMemo(() => Object.fromEntries(variables) as React.CSSProperties, [lookKey]);

  const context = useMemo(
    () => ({ engine, getStyles, view, labels: words, levels, variant, vars: look, helpId }),
    [engine, getStyles, view, words, levels, variant, look, helpId]
  );

  return (
    <WidgetGridProvider value={context}>
      <InlineStyles
        selector={`.${responsiveClassName}`}
        styles={grids.styles}
        container={grids.container}
      />
      <Box
        {...rootStyles}
        ref={useMergedRef(ref, root)}
        variant={variant}
        mod={[{ editing, dragging, jiggle }, mod]}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        {...others}
      >
        {longPress && awake && engine.canStart() && !editing && !empty && (
          <button
            {...getStyles('edit')}
            type="button"
            // Safari goes past a button that does not say it
            tabIndex={0}
            data-widget-grid-edit
            onClick={() => engine.setEditing(true)}
          >
            {words.edit}
          </button>
        )}
        <div
          {...getStyles('grid', { className: responsiveClassName })}
          ref={grid}
          role={editing ? 'application' : 'group'}
          aria-label={ariaLabel ?? words.grid}
          data-widget-grid
        >
          {sorted}
          {empty && <div {...getStyles('empty')}>{words.empty}</div>}
        </div>
        <span id={helpId} hidden>
          {words.instructions}
        </span>
        <Message engine={engine} />
      </Box>
    </WidgetGridProvider>
  );
});

/** What a screen reader is told. On its own, so that its words render nothing else. */
function Message({ engine }: { engine: WidgetGridEngine }) {
  const message = useEngine(engine, () => engine.state.message);
  return (
    <VisuallyHidden role="status" aria-live="assertive">
      {message}
    </VisuallyHidden>
  );
}

WidgetGrid.classes = classes;
WidgetGrid.displayName = 'WidgetGrid';
WidgetGrid.Item = WidgetGridItem;
WidgetGrid.Gallery = WidgetGridGallery;
