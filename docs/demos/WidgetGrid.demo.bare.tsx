import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Card, Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';

const code = `
import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Card, Text } from '@mantine/core';

const CARDS = [
  { id: 'focus', label: 'Focus', w: 2, h: 2, from: 'indigo', to: 'cyan' },
  { id: 'walk', label: 'Walk', w: 2, h: 1, from: 'teal', to: 'lime' },
  { id: 'read', label: 'Read', w: 1, h: 1, from: 'orange', to: 'yellow' },
  { id: 'rest', label: 'Rest', w: 1, h: 1, from: 'grape', to: 'pink' },
];

function Demo() {
  return (
    <WidgetGrid variant="bare" radius="xl" cols={{ base: 2, '480px': 4 }}>
      {CARDS.map(({ id, label, w, h, from, to }) => (
        <WidgetGrid.Item key={id} id={id} label={label} w={w} h={h}>
          <Card
            h="100%"
            radius="xl"
            c="white"
            bg={\`linear-gradient(120deg, var(--mantine-color-\${from}-9), var(--mantine-color-\${to}-9))\`}
          >
            <Text fw={700}>{label}</Text>
          </Card>
        </WidgetGrid.Item>
      ))}
    </WidgetGrid>
  );
}
`;

const CARDS = [
  { id: 'focus', label: 'Focus', w: 2, h: 2, from: 'indigo', to: 'cyan' },
  { id: 'walk', label: 'Walk', w: 2, h: 1, from: 'teal', to: 'lime' },
  { id: 'read', label: 'Read', w: 1, h: 1, from: 'orange', to: 'yellow' },
  { id: 'rest', label: 'Rest', w: 1, h: 1, from: 'grape', to: 'pink' },
];

function Demo() {
  return (
    <WidgetGrid variant="bare" radius="xl" cols={{ base: 2, '480px': 4 }}>
      {CARDS.map(({ id, label, w, h, from, to }) => (
        <WidgetGrid.Item key={id} id={id} label={label} w={w} h={h}>
          <Card
            h="100%"
            radius="xl"
            c="white"
            bg={`linear-gradient(120deg, var(--mantine-color-${from}-9), var(--mantine-color-${to}-9))`}
          >
            <Text fw={700}>{label}</Text>
          </Card>
        </WidgetGrid.Item>
      ))}
    </WidgetGrid>
  );
}

export const bare: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: code,
};
