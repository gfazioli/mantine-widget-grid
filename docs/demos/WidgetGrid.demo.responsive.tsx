import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Box, SegmentedControl } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import { useState } from 'react';
import { Calendar, Deliveries, Goals, Orders, Storage, Visitors } from './_widgets';
import { WIDGETS_FILES } from './_widgets.source';

const code = `
import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Box, SegmentedControl } from '@mantine/core';
import { useState } from 'react';
import { Calendar, Deliveries, Goals, Orders, Storage, Visitors } from './Widgets';

// The phone has an order of its own, with less in it. Every other width shares one layout
const phone = [
  { id: 'visitors', w: 1, h: 1 },
  { id: 'calendar', w: 1, h: 1 },
  { id: 'orders', w: 2, h: 2 },
];

function Demo() {
  const [width, setWidth] = useState('100%');

  return (
    <>
      <SegmentedControl
        mb="md"
        value={width}
        onChange={setWidth}
        data={[
          { value: '340px', label: 'Phone' },
          { value: '600px', label: 'Tablet' },
          { value: '100%', label: 'Desktop' },
        ]}
      />

      <Box maw={width} mx="auto">
        <WidgetGrid
          defaultEditing
          closeOnClickOutside={false}
          cols={{ base: 2, '520px': 4, '760px': 6 }}
          gap={{ base: 'xs', '520px': 'md' }}
          defaultLayouts={{ base: phone }}
        >
          <WidgetGrid.Item id="orders" label="Orders" w={3} h={2} minW={2}>
            <Orders />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
            <Goals />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
            <Calendar />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="visitors" label="Visitors" maxW={2}>
            <Visitors />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="deliveries" label="Deliveries" w={3} minW={2}>
            <Deliveries />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="storage" label="Storage" w={2} minW={2} maxH={1}>
            <Storage />
          </WidgetGrid.Item>
        </WidgetGrid>
      </Box>
    </>
  );
}
`;

// The phone has an order of its own, with less in it. Every other width shares one layout
const phone = [
  { id: 'visitors', w: 1, h: 1 },
  { id: 'calendar', w: 1, h: 1 },
  { id: 'orders', w: 2, h: 2 },
];

function Demo() {
  const [width, setWidth] = useState('100%');

  return (
    <>
      <SegmentedControl
        mb="md"
        value={width}
        onChange={setWidth}
        data={[
          { value: '340px', label: 'Phone' },
          { value: '600px', label: 'Tablet' },
          { value: '100%', label: 'Desktop' },
        ]}
      />

      <Box maw={width} mx="auto">
        <WidgetGrid
          defaultEditing
          closeOnClickOutside={false}
          cols={{ base: 2, '520px': 4, '760px': 6 }}
          gap={{ base: 'xs', '520px': 'md' }}
          defaultLayouts={{ base: phone }}
        >
          <WidgetGrid.Item id="orders" label="Orders" w={3} h={2} minW={2}>
            <Orders />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
            <Goals />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
            <Calendar />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="visitors" label="Visitors" maxW={2}>
            <Visitors />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="deliveries" label="Deliveries" w={3} minW={2}>
            <Deliveries />
          </WidgetGrid.Item>
          <WidgetGrid.Item id="storage" label="Storage" w={2} minW={2} maxH={1}>
            <Storage />
          </WidgetGrid.Item>
        </WidgetGrid>
      </Box>
    </>
  );
}

export const responsive: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: [{ fileName: 'Demo.tsx', language: 'tsx', code }, ...WIDGETS_FILES],
};
