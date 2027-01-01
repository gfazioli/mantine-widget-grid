import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';

const code = `
import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Text } from '@mantine/core';

function Demo() {
  return (
    <WidgetGrid defaultEditing cols={{ base: 2, '480px': 4 }}>
      <WidgetGrid.Item id="free" label="Free">
        <Text size="sm">Any size</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="wide" label="Wide" w={2} minW={2} maxH={1}>
        <Text size="sm">From 2 columns, always 1 row</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="fixed" label="Fixed" resizable={false}>
        <Text size="sm">One size only</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="pinned" label="Pinned" w={2} removable={false}>
        <Text size="sm">It cannot be removed</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="tall" label="Tall" w={2} h={2} minH={2} maxH={3}>
        <Text size="sm">2 or 3 rows</Text>
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}
`;

function Demo() {
  return (
    <WidgetGrid defaultEditing cols={{ base: 2, '480px': 4 }}>
      <WidgetGrid.Item id="free" label="Free">
        <Text size="sm">Any size</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="wide" label="Wide" w={2} minW={2} maxH={1}>
        <Text size="sm">From 2 columns, always 1 row</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="fixed" label="Fixed" resizable={false}>
        <Text size="sm">One size only</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="pinned" label="Pinned" w={2} removable={false}>
        <Text size="sm">It cannot be removed</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="tall" label="Tall" w={2} h={2} minH={2} maxH={3}>
        <Text size="sm">2 or 3 rows</Text>
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}

export const limits: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: code,
};
