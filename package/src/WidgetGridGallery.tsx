import {
  Box,
  factory,
  useProps,
  useStyles,
  type BoxProps,
  type ElementProps,
  type Factory,
  type StylesApiProps,
} from '@mantine/core';
import { useMergedRef } from '@mantine/hooks';
import React, { useCallback, useEffect, useRef } from 'react';
import {
  engineOf,
  type WidgetGridEngine,
  type WidgetGridItemInfo,
  type WidgetGridStore,
} from './engine';
import type { WidgetGridLabels } from './labels';
import { tileSize } from './layout';
import { useEngine } from './use-widget-grid';
import classes from './WidgetGridGallery.module.css';

export type WidgetGridGalleryStylesNames =
  | 'root'
  | 'item'
  | 'tile'
  | 'preview'
  | 'label'
  | 'size'
  | 'empty';

export interface WidgetGridGalleryBaseProps {
  /** What `useWidgetGrid` returns, the same that the grid has */
  store: WidgetGridStore;

  /** The widgets are in a row that scrolls sideways, or one under the other, `'horizontal'` by default */
  orientation?: 'horizontal' | 'vertical';

  /** How big the previews are next to the widgets, `0.5` by default. They get smaller where there is no room */
  scale?: number;
}

export interface WidgetGridGalleryProps
  extends
    BoxProps,
    WidgetGridGalleryBaseProps,
    StylesApiProps<WidgetGridGalleryFactory>,
    ElementProps<'ul', keyof WidgetGridGalleryBaseProps> {}

export type WidgetGridGalleryFactory = Factory<{
  props: WidgetGridGalleryProps;
  ref: HTMLUListElement;
  stylesNames: WidgetGridGalleryStylesNames;
}>;

const defaultProps = {
  orientation: 'horizontal',
  scale: 0.5,
} satisfies Partial<WidgetGridGalleryProps>;

export const WidgetGridGallery = factory<WidgetGridGalleryFactory>((_props) => {
  const props = useProps('WidgetGridGallery', defaultProps, _props);
  const {
    store,
    orientation,
    scale,
    classNames,
    className,
    style,
    styles,
    unstyled,
    vars: _vars,
    attributes,
    mod,
    ref,
    ...others
  } = props;
  const { available } = store;
  const engine = engineOf(store);

  const getStyles = useStyles<WidgetGridGalleryFactory>({
    name: 'WidgetGridGallery',
    props,
    classes,
    className,
    style,
    classNames,
    styles,
    unstyled,
    attributes,
  });

  const root = useRef<HTMLUListElement>(null);
  const labels = useEngine(engine, () => engine.state.labels);
  const gestures = useEngine(engine, () => engine.state.gestures);
  const declared = useEngine(engine, () => engine.state.declared > 0);
  const drop = useEngine(engine, () => engine.state.outside && !engine.state.held?.isNew);

  useEffect(() => (gestures ? gestures.addGallery(root.current!) : undefined), [gestures]);

  const add = (id: string, from: DOMRect, byKey: boolean) => {
    if (!engine.state.editing && !engine.canStart()) return;
    const index = available.findIndex((item) => item.id === id);
    engine.setEditing(true);
    engine.addFrom(id, from);
    // The next one takes its place, for who adds more than one with the keyboard.
    if (byKey) {
      requestAnimationFrame(() => {
        const tiles = root.current?.querySelectorAll<HTMLElement>('[data-widget-grid-add]');
        const next = tiles?.[Math.min(index, tiles.length - 1)];
        if (next) next.focus();
        else engine.view?.focus(id);
      });
    }
  };

  return (
    <Box
      component="ul"
      aria-label={labels.gallery}
      tabIndex={-1}
      {...getStyles('root')}
      {...others}
      ref={useMergedRef(ref, root)}
      mod={[{ orientation, drop, empty: !available.length }, mod]}
    >
      {available.map((item) => (
        <li key={item.id} {...getStyles('item')}>
          <GalleryTile
            {...{ engine, item, labels, scale, getStyles }}
            onAdd={(from, byKey) => add(item.id, from, byKey)}
          />
        </li>
      ))}
      {declared && !available.length && <li {...getStyles('empty')}>{labels.galleryEmpty}</li>}
    </Box>
  );
});

interface GalleryTileProps {
  engine: WidgetGridEngine;
  item: WidgetGridItemInfo;
  labels: WidgetGridLabels;
  scale: number;
  getStyles: ReturnType<typeof useStyles<WidgetGridGalleryFactory>>;
  onAdd: (from: DOMRect, byKey: boolean) => void;
}

function GalleryTile({ engine, item, labels, scale, getStyles, onAdd }: GalleryTileProps) {
  const { id, label, w, h } = item;
  const metrics = useEngine(engine, () => engine.state.metrics);
  const out = useEngine(engine, () => engine.state.held?.id === id);
  const px = metrics && tileSize({ w, h }, metrics);
  const preview = useRef<HTMLDivElement>(null);
  const release = useRef<(() => void) | null>(null);

  // The widget draws itself in here: it is its component that has its content.
  const slot = useCallback(
    (element: HTMLDivElement | null) => {
      preview.current = element;
      release.current?.();
      release.current = element && engine.setSlot(id, element);
    },
    [engine, id]
  );

  return (
    <button
      {...getStyles('tile')}
      type="button"
      aria-label={labels.addTile(label, { w, h })}
      data-out={out || undefined}
      data-widget-grid-add
      onPointerDown={(event) =>
        engine.state.gestures?.pull(event.nativeEvent, id, preview.current!)
      }
      onClick={({ detail, nativeEvent }) => {
        // The second click of two would add the one that has taken its place.
        if (detail > 1) return;
        if (detail) engine.state.gestures?.added(nativeEvent);
        onAdd(preview.current!.getBoundingClientRect(), detail === 0);
      }}
    >
      <div
        {...getStyles('preview')}
        ref={slot}
        style={{
          ...getStyles('preview').style,
          width: px ? `calc(${px.width}px * var(--_scale))` : undefined,
          aspectRatio: px ? `${px.width} / ${px.height}` : undefined,
          ['--_width' as string]: px?.width,
          ['--_height' as string]: px?.height,
          ['--_scale' as string]: scale,
        }}
      />
      <span {...getStyles('label')}>
        {label}{' '}
        <span {...getStyles('size')}>
          {w} × {h}
        </span>
      </span>
    </button>
  );
}

WidgetGridGallery.classes = classes;
WidgetGridGallery.displayName = 'WidgetGridGallery';
