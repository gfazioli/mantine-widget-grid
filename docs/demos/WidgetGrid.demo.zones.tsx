import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Paper, Stack, Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';

const code = `
import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Paper, Stack, Text } from '@mantine/core';

function Demo() {
  return (
    <WidgetGrid cols={{ base: 2, '480px': 4 }} rowHeight={130}>
      <WidgetGrid.Item id="anywhere" label="Anywhere" w={2}>
        <Text size="sm">Hold me anywhere.</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="zone" label="With a map" w={2}>
        <Stack h="100%" gap="xs">
          <Text size="sm">Hold this line, not the map.</Text>
          <Paper data-no-long-press bg="var(--mantine-primary-color-light)" p="xs" flex={1}>
            <Text size="sm">A map, to press and drag</Text>
          </Paper>
        </Stack>
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}
`;

function Demo() {
  return (
    <WidgetGrid cols={{ base: 2, '480px': 4 }} rowHeight={130}>
      <WidgetGrid.Item id="anywhere" label="Anywhere" w={2}>
        <Text size="sm">Hold me anywhere.</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="zone" label="With a map" w={2}>
        <Stack h="100%" gap="xs">
          <Text size="sm">Hold this line, not the map.</Text>
          <Paper data-no-long-press bg="var(--mantine-primary-color-light)" p="xs" flex={1}>
            <Text size="sm">A map, to press and drag</Text>
          </Paper>
        </Stack>
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}

export const zones: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: [{ fileName: 'Demo.tsx', language: 'tsx', code }],
};
