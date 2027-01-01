import { generateDeclarations } from 'mantine-docgen-script';
import fs from 'node:fs';
import path from 'node:path';

const components = ['WidgetGrid', 'WidgetGridItem', 'WidgetGridGallery'];
const outputPath = path.join(process.cwd(), 'docs');

// mantine-docgen-script leaves out `variant`, `w` and `h` of every component, because they are
// Mantine's own. Here they are ours, and an item is nothing without its size.
const OURS: Record<string, Record<string, { type: string; description: string }>> = {
  WidgetGrid: {
    variant: {
      type: '"default" | "bare"',
      description:
        "<code>default</code> draws every tile as a card, with <code>bare</code> a tile has no background, border, shadow or padding and the widget draws its own, <code>'default'</code> by default",
    },
  },
  WidgetGridItem: {
    w: {
      type: 'number',
      description: 'Columns it takes when the layout does not say, <code>1</code> by default',
    },
    h: {
      type: 'number',
      description: 'Rows it takes when the layout does not say, <code>1</code> by default',
    },
  },
};

function addOurs() {
  const file = path.join(outputPath, 'docgen.json');
  const docgen = JSON.parse(fs.readFileSync(file, 'utf-8'));
  for (const [component, ours] of Object.entries(OURS)) {
    const props = docgen[component]?.props;
    if (!props) throw new Error(`docgen.json has no "${component}.props"`);
    for (const [name, { type, description }] of Object.entries(ours)) {
      if (props[name]) throw new Error(`"${component}.${name}" is already in docgen.json`);
      props[name] = {
        defaultValue: null,
        description,
        name,
        required: false,
        type: { name: type },
      };
    }
    docgen[component].props = Object.fromEntries(
      Object.entries(props).sort(([a], [b]) => a.localeCompare(b))
    );
  }
  fs.writeFileSync(file, JSON.stringify(docgen, null, 2));
}

generateDeclarations({
  componentsPaths: components.map((name) => path.join(process.cwd(), 'package/src', `${name}.tsx`)),
  tsConfigPath: path.join(process.cwd(), 'tsconfig.json'),
  outputPath,
}).then(addOurs);
