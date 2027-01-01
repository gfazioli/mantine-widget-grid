import { useWidgetGrid, WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Button, Group, Title } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import { useTour } from './_tour';
import {
  Activity,
  Battery,
  Calendar,
  Deliveries,
  Goals,
  Notes,
  Orders,
  Storage,
  Tasks,
  Team,
  Visitors,
  Weather,
} from './_widgets';
import { WIDGETS_FILES } from './_widgets.source';

const code = `
import { useWidgetGrid, WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Button, Group, Title } from '@mantine/core';
import {
  Activity,
  Battery,
  Calendar,
  Deliveries,
  Goals,
  Notes,
  Orders,
  Storage,
  Tasks,
  Team,
  Visitors,
  Weather,
} from './Widgets';

const layout = [
  { id: 'orders', w: 3, h: 2 },
  { id: 'tasks', w: 2, h: 2 },
  { id: 'calendar', w: 1, h: 1 },
  { id: 'visitors', w: 1, h: 1 },
  { id: 'goals', w: 2, h: 2 },
  { id: 'deliveries', w: 3, h: 1 },
  { id: 'weather', w: 1, h: 1 },
  { id: 'storage', w: 2, h: 1 },
  { id: 'team', w: 2, h: 1 },
];

function Demo() {
  const grid = useWidgetGrid({ defaultLayout: layout });

  return (
    <>
      <Group gap="xs" mb="md">
        <Title order={4} mr="auto">
          Overview
        </Title>
        {grid.editing && (
          <>
            <Button variant="default" size="xs" disabled={!grid.canUndo} onClick={grid.undo}>
              Undo
            </Button>
            <Button variant="default" size="xs" onClick={grid.reset}>
              Reset
            </Button>
          </>
        )}
        <Button size="xs" onClick={grid.toggleEditing}>
          {grid.editing ? 'Done' : 'Edit'}
        </Button>
      </Group>

      <WidgetGrid store={grid} aria-label="Overview">
        <WidgetGrid.Item id="orders" label="Orders" w={3} h={2} minW={2}>
          <Orders />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="tasks" label="Tasks" w={2} h={2}>
          <Tasks />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
          <Calendar />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="visitors" label="Visitors" maxW={2}>
          <Visitors />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
          <Goals />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="deliveries" label="Deliveries" w={3} minW={2}>
          <Deliveries />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="weather" label="Weather" maxW={2}>
          <Weather />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="storage" label="Storage" w={2} minW={2} maxH={1}>
          <Storage />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="team" label="Team" w={2} minW={2} maxH={1}>
          <Team />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="notes" label="Notes" w={2}>
          <Notes />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="battery" label="Battery" resizable={false}>
          <Battery />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="activity" label="Activity" w={3} h={2} minW={2}>
          <Activity />
        </WidgetGrid.Item>
      </WidgetGrid>

      {grid.editing && <WidgetGrid.Gallery store={grid} mt="md" />}
    </>
  );
}
`;

const layout = [
  { id: 'orders', w: 3, h: 2 },
  { id: 'tasks', w: 2, h: 2 },
  { id: 'calendar', w: 1, h: 1 },
  { id: 'visitors', w: 1, h: 1 },
  { id: 'goals', w: 2, h: 2 },
  { id: 'deliveries', w: 3, h: 1 },
  { id: 'weather', w: 1, h: 1 },
  { id: 'storage', w: 2, h: 1 },
  { id: 'team', w: 2, h: 1 },
];

function Demo() {
  const grid = useWidgetGrid({ defaultLayout: layout });
  const tour = useTour(grid);

  return (
    <div ref={tour}>
      <Group gap="xs" mb="md">
        <Title order={4} mr="auto">
          Overview
        </Title>
        {grid.editing && (
          <>
            <Button variant="default" size="xs" disabled={!grid.canUndo} onClick={grid.undo}>
              Undo
            </Button>
            <Button variant="default" size="xs" onClick={grid.reset}>
              Reset
            </Button>
          </>
        )}
        <Button size="xs" onClick={grid.toggleEditing}>
          {grid.editing ? 'Done' : 'Edit'}
        </Button>
      </Group>

      <WidgetGrid store={grid} aria-label="Overview">
        <WidgetGrid.Item id="orders" label="Orders" w={3} h={2} minW={2}>
          <Orders />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="tasks" label="Tasks" w={2} h={2}>
          <Tasks />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
          <Calendar />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="visitors" label="Visitors" maxW={2}>
          <Visitors />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
          <Goals />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="deliveries" label="Deliveries" w={3} minW={2}>
          <Deliveries />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="weather" label="Weather" maxW={2}>
          <Weather />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="storage" label="Storage" w={2} minW={2} maxH={1}>
          <Storage />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="team" label="Team" w={2} minW={2} maxH={1}>
          <Team />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="notes" label="Notes" w={2}>
          <Notes />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="battery" label="Battery" resizable={false}>
          <Battery />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="activity" label="Activity" w={3} h={2} minW={2}>
          <Activity />
        </WidgetGrid.Item>
      </WidgetGrid>

      {grid.editing && <WidgetGrid.Gallery store={grid} mt="md" />}
    </div>
  );
}

export const hero: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: [{ fileName: 'Demo.tsx', language: 'tsx', code }, ...WIDGETS_FILES],
};
