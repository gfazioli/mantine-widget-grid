import type { WidgetGridFactory, WidgetGridGalleryFactory } from '@gfazioli/mantine-widget-grid';
import type { StylesApiData } from '../components/styles-api.types';

export const WidgetGridStylesApi: StylesApiData<WidgetGridFactory> = {
  selectors: {
    root: 'Root element, the container whose width decides the columns',
    grid: 'The CSS grid of the tiles',
    item: 'The place of a tile on the grid. It never moves, and its ::before is where the tile in hand lands',
    mover: 'What moves from a place to another one. Its transform is taken while it does',
    jiggler: 'What jiggles in the edit mode, and grows in the hand',
    card: 'The card: border, background and shadow',
    content: 'Content of the widget, a container named widget. It scrolls when there is more',
    remove: 'Button that removes, as big as a finger',
    removeIcon: 'The badge with the minus, in that button',
    resize: 'The corner that resizes, as big as a finger',
    resizeIcon: 'The arc in that corner',
    size: 'Columns and rows, shown while the tile is resized',
    preview: 'The widget in the gallery, before it is made smaller',
    edit: 'Button that starts the edit mode from the keyboard, seen only with the focus on it',
    empty: 'In place of the tiles when there are none',
  },

  vars: {
    root: {
      '--widget-grid-radius': 'Radius of the tiles',
      '--widget-grid-padding': 'Padding of the content',
      '--widget-grid-color': 'Color of the landing place and of the focus ring',
      '--widget-grid-jiggle-travel': 'How far the corners of a tile swing, 2px by default',
    },
  },

  modifiers: [
    { modifier: 'data-editing', selector: 'root', condition: 'Edit mode' },
    {
      modifier: 'data-dragging',
      selector: 'root',
      condition: 'A tile is in hand',
      value: '`move` or `resize`',
    },
    { modifier: 'data-jiggle', selector: 'root', condition: 'jiggle prop is set' },
    { modifier: 'data-variant', selector: ['root', 'preview'], value: 'Value of variant' },
    {
      modifier: 'data-pointer',
      selector: 'root',
      condition: 'The pointer was used last, so no focus ring shows',
    },
    { modifier: 'data-held', selector: 'item', value: 'move or resize, while it is in hand' },
    { modifier: 'data-pressing', selector: 'item', condition: 'A long press has begun' },
    {
      modifier: 'data-limit',
      selector: 'item',
      condition: 'Pulled past its biggest or smallest size',
    },
    {
      modifier: 'data-outside',
      selector: 'item',
      condition: 'In hand, and let go here it is in the gallery',
    },
    { modifier: 'data-leaving', selector: 'item', condition: 'Removed, on its way out' },
    { modifier: 'data-moving', selector: 'mover', condition: 'Not in its place yet' },
    {
      modifier: 'data-overflow',
      selector: 'content',
      value: 'start, end or both: where there is more to scroll to',
    },
  ],
};

export const WidgetGridGalleryStylesApi: StylesApiData<WidgetGridGalleryFactory> = {
  selectors: {
    root: 'Root element, the tray',
    item: 'One widget of the list',
    tile: 'Its button',
    preview: 'The room the widget has in it',
    label: 'Name and size',
    size: 'Size',
    empty: 'In place of the widgets when they are all on the grid',
  },

  vars: {},

  modifiers: [
    { modifier: 'data-orientation', selector: 'root', value: 'Value of orientation' },
    {
      modifier: 'data-drop',
      selector: 'root',
      condition: 'Let go now, the tile in hand lands here',
    },
    { modifier: 'data-empty', selector: 'root', condition: 'Every widget is on the grid' },
    { modifier: 'data-out', selector: 'tile', condition: 'The widget is in hand' },
  ],
};
