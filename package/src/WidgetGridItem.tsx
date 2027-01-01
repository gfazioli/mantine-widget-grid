import {
  Box,
  factory,
  InlineStyles,
  useProps,
  useRandomClassName,
  type BoxProps,
  type CompoundStylesApiProps,
  type ElementProps,
  type Factory,
} from '@mantine/core';
import { useIsomorphicEffect, useMergedRef } from '@mantine/hooks';
import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import type { ItemEntry } from './engine';
import { containerStyles } from './levels';
import { useOverflow } from './use-overflow';
import { useEngine } from './use-widget-grid';
import { useWidgetGridContext } from './WidgetGrid.context';
import classes from './WidgetGrid.module.css';

export type WidgetGridItemStylesNames =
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
  | 'preview';

export interface WidgetGridItemBaseProps {
  /** Which widget it is, unique in the grid: the `id` of its entry in `layout` */
  id: string;

  /** Name of the widget, in the gallery and for a screen reader, the `id` by default */
  label?: string;

  /** Columns it takes when the layout does not say, `1` by default */
  w?: number;

  /** Rows it takes when the layout does not say, `1` by default */
  h?: number;

  /** Fewest columns it can be resized to, `1` by default */
  minW?: number;

  /** Most columns it can be resized to, all of them by default */
  maxW?: number;

  /** Fewest rows it can be resized to, `1` by default */
  minH?: number;

  /** Most rows it can be resized to, no limit by default */
  maxH?: number;

  /** It can be resized, `true` by default */
  resizable?: boolean;

  /** It can be removed, `true` by default */
  removable?: boolean;

  /** What the widget shows. It cannot be used in the edit mode */
  children?: React.ReactNode;
}

export interface WidgetGridItemProps
  extends
    Omit<BoxProps, 'w' | 'h'>,
    WidgetGridItemBaseProps,
    CompoundStylesApiProps<WidgetGridItemFactory>,
    ElementProps<'div', keyof WidgetGridItemBaseProps> {}

export type WidgetGridItemFactory = Factory<{
  props: WidgetGridItemProps;
  ref: HTMLDivElement;
  stylesNames: WidgetGridItemStylesNames;
  compound: true;
}>;

/** A number from 0 to 1 that is always the same for the same words. */
function scatter(id: string, step: number) {
  let hash = 7;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 65521;
  return (hash * step) % 1;
}

const ARROWS: Record<string, 'left' | 'right' | 'up' | 'down'> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};

export const WidgetGridItem = factory<WidgetGridItemFactory>((_props) => {
  const props = useProps('WidgetGridItem', null, _props);
  const { id, label = id, w = 1, h = 1, minW, maxW, minH, maxH } = props;
  const { resizable = true, removable = true } = props;
  const { engine } = useWidgetGridContext();
  const anchor = useRef<HTMLTemplateElement>(null);
  const tile = useRef<HTMLDivElement>(null);

  const entry = useRef<ItemEntry | null>(null);
  useIsomorphicEffect(() => {
    const limits = { minW, maxW, minH, maxH };
    const options = { id, label, w, h, ...limits, resizable, removable };
    entry.current = {
      ...options,
      anchor: () => tile.current ?? anchor.current,
    };
    engine.register(entry.current);
  }, [engine, id, label, w, h, minW, maxW, minH, maxH, resizable, removable]);
  useIsomorphicEffect(
    () => () => {
      if (entry.current) engine.unregister(entry.current);
    },
    [engine, id]
  );

  // On the grid at this width or at another one, where the style sheet shows it.
  const shown = useEngine(engine, () => {
    const { layout, layouts, draft, held, leaving } = engine.state;
    return (
      (!layout && !draft) ||
      held?.id === id ||
      leaving.includes(id) ||
      [layout, draft, ...Object.values(layouts)].some((list) => list?.some((it) => it.id === id))
    );
  });

  const slot = useEngine(engine, () => engine.state.slots[id]);

  // Off the grid it keeps its place among the children, which is the order of a grid with no layout.
  return shown ? (
    <Tile {...props} tile={tile} />
  ) : (
    <template ref={anchor}>{slot && createPortal(<Preview {...props} />, slot)}</template>
  );
});

/** The widget as the gallery shows it: as big as on the grid, and then made smaller. */
function Preview({ classNames, styles, children }: WidgetGridItemProps) {
  const { getStyles, variant, vars } = useWidgetGridContext();
  const stylesApi = { classNames, styles };
  const preview = getStyles('preview', { ...stylesApi, style: vars });
  return (
    <Box {...preview} variant={variant} ref={(node) => node?.setAttribute('inert', '')}>
      <div {...getStyles('card', stylesApi)}>
        <div {...getStyles('content', stylesApi)}>{children}</div>
      </div>
    </Box>
  );
}

function Tile(props: WidgetGridItemProps & { tile: React.RefObject<HTMLDivElement | null> }) {
  const {
    id,
    label = id,
    w = 1,
    h = 1,
    minW,
    maxW,
    minH,
    maxH,
    resizable = true,
    removable = true,
    children,
    tile,
    classNames,
    className,
    style,
    styles,
    vars: _vars,
    mod,
    onKeyDown,
    onFocus,
    ref,
    ...others
  } = props;

  const { engine, getStyles, view, levels, helpId } = useWidgetGridContext();
  const responsiveClassName = useRandomClassName();
  const mover = useRef<HTMLDivElement>(null);
  const jiggler = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  const editing = useEngine(engine, () => engine.state.editing);
  const held = useEngine(engine, () => {
    const { held: hold } = engine.state;
    return hold?.id === id ? hold.kind : undefined;
  });
  const outside = useEngine(engine, () => engine.state.outside) && held === 'move';
  const isTabStop = useEngine(engine, () => engine.state.editing && engine.tabStop() === id);
  const leaving = useEngine(engine, () => engine.state.leaving.includes(id) && !engine.has(id));
  const separate = useEngine(engine, () => Object.keys(engine.state.layouts).length > 0);

  /** Place in the order, columns and rows at each width: a string, so that it renders only when it changes. */
  const places = useEngine(engine, () =>
    (separate ? levels.map(({ key }) => key) : [engine.state.level])
      .map((key) => {
        const list = engine.layoutAt(key);
        if (!list) return `,${w},${h}`;
        const index = list.findIndex((it) => it.id === id);
        return index < 0 ? '' : `${index},${list[index].w},${list[index].h}`;
      })
      .join(';')
  );
  const placeStyles = places.split(';').map((place): Record<string, string> => {
    if (!place) return separate ? { display: 'none' } : {};
    const [order, cols, rows] = place.split(',');
    return {
      '--widget-grid-w': cols,
      '--widget-grid-h': rows,
      ...(order ? { '--widget-grid-order': order } : null),
      ...(separate ? { display: 'block' } : null),
    };
  });
  const rules =
    separate &&
    containerStyles(levels.map(({ minWidth }, i) => ({ minWidth, styles: placeStyles[i] })));

  const size = useEngine(engine, () => {
    const seen = engine.sizeSeen(id);
    return `${seen.w} × ${seen.h}`;
  });
  const name = useEngine(engine, () =>
    editing ? engine.labels.tileName(label, { ...engine.sizeSeen(id), ...engine.place(id) }) : label
  );
  const scrolls = useOverflow(content, children);

  useIsomorphicEffect(
    () =>
      view.add(id, {
        item: tile.current!,
        mover: mover.current!,
        jiggler: jiggler.current!,
      }),
    [view, id]
  );

  // Set here and not rendered: React 18 does not know it, and with no script the widgets must work.
  useIsomorphicEffect(() => {
    const element = content.current!;
    // What has the focus inside gives it to the tile, or the keys would be lost.
    if (editing && element.contains(document.activeElement)) {
      tile.current!.focus({ preventScroll: true });
    }
    element.toggleAttribute('inert', editing);
  }, [editing]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.target !== event.currentTarget) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const direction = ARROWS[event.key];

    if (!engine.state.editing) return;
    if (event.key === ' ' || event.key === 'Enter') {
      engine.toggleHold(id, 'key');
    } else if (direction && event.shiftKey) {
      const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
      const wider = direction === (rtl ? 'left' : 'right');
      engine.grow(
        id,
        direction === 'up' || direction === 'down'
          ? { h: direction === 'down' ? 1 : -1 }
          : { w: wider ? 1 : -1 }
      );
    } else if (direction) {
      const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
      const sides = { left: 'right', right: 'left', up: 'up', down: 'down' } as const;
      engine.step(id, rtl ? sides[direction] : direction);
    } else if (event.key === 'Home' || event.key === 'End') {
      engine.stepTo(id, event.key === 'Home' ? 0 : Infinity);
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && removable) {
      engine.remove(id);
    } else {
      return;
    }
    event.preventDefault();
  };

  const stylesApi = { classNames, styles };
  const ownStyle = getStyles('item', { ...stylesApi, className, style });

  return (
    <>
      {rules && (
        <InlineStyles
          selector={`.${responsiveClassName}`}
          styles={rules.styles}
          container={rules.container}
        />
      )}
      <Box
        {...ownStyle}
        className={`${ownStyle.className} ${responsiveClassName}`}
        ref={useMergedRef(ref, tile)}
        role="group"
        aria-roledescription={engine.labels.tile}
        aria-label={name}
        aria-describedby={editing ? helpId : undefined}
        tabIndex={editing ? (isTabStop ? 0 : -1) : undefined}
        mod={[{ held, leaving, outside }, mod]}
        {...others}
        style={[
          ownStyle.style,
          separate ? {} : placeStyles[0],
          {
            '--_phase': scatter(id, 0.618).toFixed(3),
            '--_pace': Math.floor(scatter(id, 0.377) * 5),
            '--_dir': scatter(id, 0.731) < 0.5 ? 1 : -1,
          },
        ]}
        data-widget-grid-item={id}
        // Escape is for the tile: a Modal around the grid stays open
        data-mantine-stop-propagation={editing || undefined}
        onKeyDown={handleKeyDown}
        onFocus={(event) => {
          onFocus?.(event);
          if (editing && event.target === event.currentTarget) engine.setActive(id);
        }}
      >
        <div {...getStyles('mover', stylesApi)} ref={mover}>
          <div {...getStyles('jiggler', stylesApi)} ref={jiggler}>
            <div {...getStyles('card', stylesApi)}>
              <div
                {...getStyles('content', stylesApi)}
                ref={content}
                // With nothing in it to focus, the keyboard scrolls it only if it takes the focus itself
                {...(scrolls && !editing && { tabIndex: 0, role: 'group', 'aria-label': label })}
              >
                {children}
              </div>
            </div>
            {removable && (
              <button
                {...getStyles('remove', stylesApi)}
                type="button"
                tabIndex={-1}
                aria-label={engine.labels.remove(label)}
                data-widget-grid-remove
                // The next tile may bring its badge under a double click
                onClick={(event) => event.detail < 2 && engine.remove(id)}
              >
                <span {...getStyles('removeIcon', stylesApi)} />
              </button>
            )}
            {resizable && !(minW && minW === maxW && minH && minH === maxH) && (
              <button
                {...getStyles('resize', stylesApi)}
                type="button"
                tabIndex={-1}
                aria-label={engine.labels.resize(label)}
                data-widget-grid-resize
                onClick={() => engine.nextSize(id)}
              >
                <span {...getStyles('resizeIcon', stylesApi)} />
              </button>
            )}
            <div {...getStyles('size', stylesApi)} dir="ltr" aria-hidden>
              {size}
            </div>
          </div>
        </div>
      </Box>
    </>
  );
}

WidgetGridItem.classes = classes;
WidgetGridItem.displayName = 'WidgetGridItem';
