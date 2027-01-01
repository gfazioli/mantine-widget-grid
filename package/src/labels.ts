interface Place {
  /** Column and row, from 1 */
  column: number;
  row: number;
  /** Place in the order, from 1 */
  index: number;
  /** How many tiles are on the grid */
  count: number;
}

interface Size {
  w: number;
  h: number;
}

/** Every word the grid says, to a screen reader and on screen. */
export interface WidgetGridLabels {
  /** Name of the grid, when it has no `aria-label` */
  grid: string;
  /** What a tile is */
  tile: string;
  /** Name of a tile in the edit mode */
  tileName: (label: string, size: Size & Place) => string;
  /** The button that starts the edit mode, on screen when the keyboard is on it */
  edit: string;
  /** What the keys do, read with a tile in the edit mode */
  instructions: string;
  remove: (label: string) => string;
  /** The corner of a tile: as a button it goes to the next size */
  resize: (label: string) => string;
  /** In place of the widgets when there are none */
  empty: string;

  started: (count: number) => string;
  ended: string;
  pickedUp: (label: string, place: Place) => string;
  moved: (label: string, place: Place) => string;
  /** An arrow with no place on that side */
  edge: string;
  dropped: (label: string, place: Place) => string;
  cancelled: (label: string) => string;
  resized: (label: string, size: Size) => string;
  /** A size past the limits of the tile */
  limit: (label: string, size: Size) => string;
  /** `inGallery` when there is a gallery on the page to find it in */
  removed: (label: string, inGallery: boolean) => string;
  added: (label: string, place: Place) => string;
  undone: string;
  redone: string;
  /** Back to the layout of the start */
  reset: string;
  nothingToUndo: string;
  nothingToRedo: string;

  /** Name of the gallery, when it has no `aria-label` */
  gallery: string;
  addTile: (label: string, size: Size) => string;
  /** In the gallery when every widget is on the grid */
  galleryEmpty: string;
}

const at = ({ column, row }: Place) => `column ${column}, row ${row}`;
const size = ({ w, h }: Size) => `${w} by ${h}`;

export const DEFAULT_LABELS: WidgetGridLabels = {
  grid: 'Widgets',
  tile: 'widget',
  tileName: (label, tile) => `${label}, ${size(tile)}, ${tile.index} of ${tile.count}`,
  edit: 'Edit widgets',
  instructions:
    'Arrow keys go from widget to widget. Press Space to pick one up, the arrows to move it and Space to drop it. Shift and arrows resize it, Delete removes it. Press Escape to finish.',
  remove: (label) => `Remove ${label}`,
  resize: (label) => `Resize ${label}`,
  empty: 'No widgets here',

  started: (count) =>
    `Editing, ${count} ${count === 1 ? 'widget' : 'widgets'}. Press Space to pick one up.`,
  ended: 'Editing finished.',
  pickedUp: (label, place) => `${label} picked up, ${at(place)}.`,
  moved: (_label, place) =>
    `Column ${place.column}, row ${place.row}. ${place.index} of ${place.count}.`,
  edge: 'No room that way.',
  dropped: (label, place) => `${label} dropped, ${at(place)}.`,
  cancelled: (label) => `${label} is back where it was.`,
  resized: (label, tile) => `${label}, ${size(tile)}.`,
  limit: (label, tile) => `${label} stays ${size(tile)}.`,
  removed: (label, inGallery) => `${label} removed.${inGallery ? ' It is in the gallery.' : ''}`,
  added: (label, place) => `${label} added, ${at(place)}.`,
  undone: 'Undone.',
  redone: 'Redone.',
  reset: 'Back to the first layout.',
  nothingToUndo: 'Nothing to undo.',
  nothingToRedo: 'Nothing to redo.',

  gallery: 'Gallery',
  addTile: (label, tile) => `Add ${label}, ${size(tile)}`,
  galleryEmpty: 'Everything is on the grid',
};
