import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { MantineDemo } from '@mantinex/demo';
import { Calendar, Deliveries, Goals, Orders, Tasks, Visitors, Weather } from './_widgets';
import { WIDGETS_FILES } from './_widgets.source';

const code = `
import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Calendar, Deliveries, Goals, Orders, Tasks, Visitors, Weather } from './Widgets';

function Demo() {
  return (
    <WidgetGrid>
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
    </WidgetGrid>
  );
}
`;

function Demo() {
  return (
    <WidgetGrid>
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
    </WidgetGrid>
  );
}

export const usage: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: [{ fileName: 'Demo.tsx', language: 'tsx', code }, ...WIDGETS_FILES],
};
