import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { MantineDemo } from '@mantinex/demo';
import { Calendar, Goals, Storage, Visitors } from './_widgets';
import { WIDGETS_FILES } from './_widgets.source';

const code = `
import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Calendar, Goals, Storage, Visitors } from './Widgets';

function Demo() {
  return (
    <WidgetGrid{{props}} defaultEditing closeOnClickOutside={false} cols={{ base: 2, '480px': 4 }}>
      <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
        <Goals />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="storage" label="Storage" w={2} minW={2} maxH={1}>
        <Storage />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="visitors" label="Visitors">
        <Visitors />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
        <Calendar />
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}
`;

function Demo(props: any) {
  return (
    <WidgetGrid
      {...props}
      defaultEditing
      closeOnClickOutside={false}
      cols={{ base: 2, '480px': 4 }}
    >
      <WidgetGrid.Item id="goals" label="Goals" w={2} h={2} minH={2}>
        <Goals />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="storage" label="Storage" w={2} minW={2} maxH={1}>
        <Storage />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="visitors" label="Visitors">
        <Visitors />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="calendar" label="Calendar" resizable={false}>
        <Calendar />
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}

export const configurator: MantineDemo = {
  type: 'configurator',
  component: Demo,
  code: [{ fileName: 'Demo.tsx', language: 'tsx' as const, code }, ...WIDGETS_FILES],
  controls: [
    { type: 'boolean', prop: 'jiggle', initialValue: true, libraryValue: true },
    {
      type: 'segmented',
      prop: 'variant',
      initialValue: 'default',
      libraryValue: 'default',
      data: [
        { value: 'default', label: 'Default' },
        { value: 'bare', label: 'Bare' },
      ],
    },
    { type: 'color', prop: 'color', initialValue: 'blue', libraryValue: 'blue' },
    { type: 'size', prop: 'radius', initialValue: 'lg', libraryValue: 'lg' },
    { type: 'size', prop: 'padding', initialValue: 'md', libraryValue: 'md' },
    { type: 'size', prop: 'gap', initialValue: 'md', libraryValue: 'md' },
    {
      type: 'number',
      prop: 'rowHeight',
      initialValue: 116,
      libraryValue: 116,
      min: 80,
      max: 200,
      step: 4,
    },
  ],
};
