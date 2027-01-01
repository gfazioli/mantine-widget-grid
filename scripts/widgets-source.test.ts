import { WIDGETS_FILES } from '../docs/demos/_widgets.source';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The docs show a copy of the widgets, which has to be what runs
it.each([
  ['_widgets.tsx', 0],
  ['_widgets.module.css', 1],
])('shows %s as it is', (file, index) => {
  const source = readFileSync(join(__dirname, '../docs/demos', file), 'utf-8');
  const shown = source.replace('./_widgets.module.css', './Widgets.module.css');
  expect(WIDGETS_FILES[index].code.trim()).toBe(shown.trim());
});
