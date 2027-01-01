import { useWidgetGrid, WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Button, Drawer, Group } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import { Battery, Calendar, Goals, Storage, Team, Visitors, Weather } from './_widgets';
import { WIDGETS_FILES } from './_widgets.source';

const code = `
import { useWidgetGrid, WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Button, Drawer, Group } from '@mantine/core';
import { Battery, Calendar, Goals, Storage, Team, Visitors, Weather } from './Widgets';

const layout = [
  { id: 'goals', w: 2, h: 2 },
  { id: 'storage', w: 2, h: 1 },
  { id: 'calendar', w: 1, h: 1 },
  { id: 'visitors', w: 1, h: 1 },
];

function Demo() {
  const grid = useWidgetGrid({ defaultLayout: layout });

  return (
    <>
      <Group justify="flex-end" mb="md">
        <Button size="xs" onClick={grid.toggleEditing}>
          {grid.editing ? 'Done' : 'Edit'}
        </Button>
      </Group>

      <WidgetGrid store={grid} cols={{ base: 2, '480px': 4 }}>
        <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
          <Goals />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="storage" label="Storage" w={2} minW={2} maxH={1}>
          <Storage />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
          <Calendar />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="visitors" label="Visitors" maxW={2}>
          <Visitors />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="weather" label="Weather" maxW={2}>
          <Weather />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="team" label="Team" w={2} minW={2} maxH={1}>
          <Team />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="battery" label="Battery" resizable={false}>
          <Battery />
        </WidgetGrid.Item>
      </WidgetGrid>

      <Drawer
        opened={grid.editing}
        onClose={() => grid.setEditing(false)}
        title="Add a widget"
        position="bottom"
        size="auto"
        withOverlay={false}
        lockScroll={false}
        trapFocus={false}
        closeOnClickOutside={false}
      >
        <WidgetGrid.Gallery store={grid} />
      </Drawer>
    </>
  );
}
`;

const layout = [
  { id: 'goals', w: 2, h: 2 },
  { id: 'storage', w: 2, h: 1 },
  { id: 'calendar', w: 1, h: 1 },
  { id: 'visitors', w: 1, h: 1 },
];

function Demo() {
  const grid = useWidgetGrid({ defaultLayout: layout });

  return (
    <>
      <Group justify="flex-end" mb="md">
        <Button size="xs" onClick={grid.toggleEditing}>
          {grid.editing ? 'Done' : 'Edit'}
        </Button>
      </Group>

      <WidgetGrid store={grid} cols={{ base: 2, '480px': 4 }}>
        <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
          <Goals />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="storage" label="Storage" w={2} minW={2} maxH={1}>
          <Storage />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
          <Calendar />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="visitors" label="Visitors" maxW={2}>
          <Visitors />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="weather" label="Weather" maxW={2}>
          <Weather />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="team" label="Team" w={2} minW={2} maxH={1}>
          <Team />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="battery" label="Battery" resizable={false}>
          <Battery />
        </WidgetGrid.Item>
      </WidgetGrid>

      <Drawer
        opened={grid.editing}
        onClose={() => grid.setEditing(false)}
        title="Add a widget"
        position="bottom"
        size="auto"
        withOverlay={false}
        lockScroll={false}
        trapFocus={false}
        closeOnClickOutside={false}
      >
        <WidgetGrid.Gallery store={grid} />
      </Drawer>
    </>
  );
}

export const drawer: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: [{ fileName: 'Demo.tsx', language: 'tsx', code }, ...WIDGETS_FILES],
};
