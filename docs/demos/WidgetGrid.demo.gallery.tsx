import { useWidgetGrid, WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Box, Flex } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import { Activity, Battery, Calendar, Goals, Notes, Storage, Tasks, Team } from './_widgets';
import { WIDGETS_FILES } from './_widgets.source';

const code = `
import { useWidgetGrid, WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Box, Flex } from '@mantine/core';
import { Activity, Battery, Calendar, Goals, Notes, Storage, Tasks, Team } from './Widgets';

const layout = [
  { id: 'tasks', w: 2, h: 2 },
  { id: 'goals', w: 2, h: 2 },
  { id: 'storage', w: 2, h: 1 },
  { id: 'calendar', w: 1, h: 1 },
];

function Demo() {
  const grid = useWidgetGrid({ defaultLayout: layout, defaultEditing: true });

  return (
    <Flex gap="md" direction={{ base: 'column', sm: 'row' }}>
      <Box flex={1} miw={0}>
        <WidgetGrid store={grid} cols={{ base: 2, '480px': 4 }}>
          <WidgetGrid.Item id="tasks" label="Tasks" w={2} h={2}>
            <Tasks />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
            <Goals />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="storage" label="Storage" w={2} minW={2} maxH={1}>
            <Storage />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
            <Calendar />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="battery" label="Battery" resizable={false}>
            <Battery />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="team" label="Team" w={2} minW={2} maxH={1}>
            <Team />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="notes" label="Notes" w={2}>
            <Notes />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="activity" label="Activity" w={3} h={2} minW={2}>
            <Activity />
          </WidgetGrid.Item>
        </WidgetGrid>
      </Box>

      <WidgetGrid.Gallery store={grid} orientation="vertical" w={{ base: '100%', sm: 200 }} mah={430} />
    </Flex>
  );
}
`;

const layout = [
  { id: 'tasks', w: 2, h: 2 },
  { id: 'goals', w: 2, h: 2 },
  { id: 'storage', w: 2, h: 1 },
  { id: 'calendar', w: 1, h: 1 },
];

function Demo() {
  const grid = useWidgetGrid({ defaultLayout: layout, defaultEditing: true });

  return (
    <Flex gap="md" direction={{ base: 'column', sm: 'row' }}>
      <Box flex={1} miw={0}>
        <WidgetGrid store={grid} cols={{ base: 2, '480px': 4 }}>
          <WidgetGrid.Item id="tasks" label="Tasks" w={2} h={2}>
            <Tasks />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
            <Goals />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="storage" label="Storage" w={2} minW={2} maxH={1}>
            <Storage />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
            <Calendar />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="battery" label="Battery" resizable={false}>
            <Battery />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="team" label="Team" w={2} minW={2} maxH={1}>
            <Team />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="notes" label="Notes" w={2}>
            <Notes />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="activity" label="Activity" w={3} h={2} minW={2}>
            <Activity />
          </WidgetGrid.Item>
        </WidgetGrid>
      </Box>

      <WidgetGrid.Gallery
        store={grid}
        orientation="vertical"
        w={{ base: '100%', sm: 200 }}
        mah={430}
      />
    </Flex>
  );
}

export const gallery: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: [{ fileName: 'Demo.tsx', language: 'tsx', code }, ...WIDGETS_FILES],
};
