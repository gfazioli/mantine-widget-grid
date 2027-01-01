import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { MantineDemo } from '@mantinex/demo';
import { Battery, Calendar, Goals, Visitors, Weather } from './_widgets';
import { WIDGETS_FILES } from './_widgets.source';

const code = `
import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Battery, Calendar, Goals, Visitors, Weather } from './Widgets';

function Demo() {
  return (
    <WidgetGrid rowHeight="square" cols={{ base: 2, '560px': 4 }} maw={720} mx="auto">
      <WidgetGrid.Item id="goals" label="Goals" w={2} h={2}>
        <Goals />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="calendar" label="Calendar">
        <Calendar />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="battery" label="Battery">
        <Battery />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="visitors" label="Visitors">
        <Visitors />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="weather" label="Weather">
        <Weather />
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}
`;

function Demo() {
  return (
    <WidgetGrid rowHeight="square" cols={{ base: 2, '560px': 4 }} maw={720} mx="auto">
      <WidgetGrid.Item id="goals" label="Goals" w={2} h={2}>
        <Goals />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="calendar" label="Calendar">
        <Calendar />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="battery" label="Battery">
        <Battery />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="visitors" label="Visitors">
        <Visitors />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="weather" label="Weather">
        <Weather />
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}

export const square: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: [{ fileName: 'Demo.tsx', language: 'tsx', code }, ...WIDGETS_FILES],
};
