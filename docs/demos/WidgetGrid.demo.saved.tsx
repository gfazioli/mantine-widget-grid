import { useWidgetGrid, WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Button, Group } from '@mantine/core';
import { useLocalStorage } from '@mantine/hooks';
import { MantineDemo } from '@mantinex/demo';
import { Battery, Calendar, Goals, Orders, Visitors, Weather } from './_widgets';
import { WIDGETS_FILES } from './_widgets.source';

const code = `
import { useWidgetGrid, WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Button, Group } from '@mantine/core';
import { useLocalStorage } from '@mantine/hooks';
import { Battery, Calendar, Goals, Orders, Visitors, Weather } from './Widgets';

const initial = [
  { id: 'orders', w: 3, h: 2 },
  { id: 'goals', w: 2, h: 2 },
  { id: 'calendar', w: 1, h: 1 },
  { id: 'weather', w: 1, h: 1 },
];

function Demo() {
  const [layout, setLayout] = useLocalStorage({ key: 'my-dashboard', defaultValue: initial });
  const grid = useWidgetGrid({ layout, onLayoutChange: setLayout });

  return (
    <>
      <Group gap="xs" mb="md" justify="flex-end">
        <Button variant="default" size="xs" onClick={() => setLayout(initial)}>
          Forget my changes
        </Button>
        <Button size="xs" onClick={grid.toggleEditing}>
          {grid.editing ? 'Done' : 'Edit'}
        </Button>
      </Group>

      <WidgetGrid store={grid}>
        <WidgetGrid.Item id="orders" label="Orders" w={3} h={2} minW={2}>
          <Orders />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
          <Goals />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
          <Calendar />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="weather" label="Weather" maxW={2}>
          <Weather />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="visitors" label="Visitors" maxW={2}>
          <Visitors />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="battery" label="Battery" resizable={false}>
          <Battery />
        </WidgetGrid.Item>
      </WidgetGrid>

      {grid.editing && <WidgetGrid.Gallery store={grid} mt="md" />}
    </>
  );
}
`;

const initial = [
  { id: 'orders', w: 3, h: 2 },
  { id: 'goals', w: 2, h: 2 },
  { id: 'calendar', w: 1, h: 1 },
  { id: 'weather', w: 1, h: 1 },
];

function Demo() {
  const [layout, setLayout] = useLocalStorage({ key: 'my-dashboard', defaultValue: initial });
  const grid = useWidgetGrid({ layout, onLayoutChange: setLayout });

  return (
    <>
      <Group gap="xs" mb="md" justify="flex-end">
        <Button variant="default" size="xs" onClick={() => setLayout(initial)}>
          Forget my changes
        </Button>
        <Button size="xs" onClick={grid.toggleEditing}>
          {grid.editing ? 'Done' : 'Edit'}
        </Button>
      </Group>

      <WidgetGrid store={grid}>
        <WidgetGrid.Item id="orders" label="Orders" w={3} h={2} minW={2}>
          <Orders />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
          <Goals />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
          <Calendar />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="weather" label="Weather" maxW={2}>
          <Weather />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="visitors" label="Visitors" maxW={2}>
          <Visitors />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="battery" label="Battery" resizable={false}>
          <Battery />
        </WidgetGrid.Item>
      </WidgetGrid>

      {grid.editing && <WidgetGrid.Gallery store={grid} mt="md" />}
    </>
  );
}

export const saved: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: [{ fileName: 'Demo.tsx', language: 'tsx', code }, ...WIDGETS_FILES],
};
