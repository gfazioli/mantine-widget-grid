import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import { WidgetGridStylesApi } from '../styles-api/WidgetGrid.styles-api';

const code = `
import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { Text } from '@mantine/core';

function Demo() {
  return (
    <WidgetGrid{{props}} defaultEditing closeOnClickOutside={false} cols={2}>
      <WidgetGrid.Item id="first" label="First">
        <Text>First</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="second" label="Second">
        <Text>Second</Text>
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}
`;

function Demo(props: any) {
  return (
    <WidgetGrid {...props} defaultEditing closeOnClickOutside={false} cols={2}>
      <WidgetGrid.Item id="first" label="First">
        <Text>First</Text>
      </WidgetGrid.Item>
      <WidgetGrid.Item id="second" label="Second">
        <Text>Second</Text>
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}

export const stylesApi: MantineDemo = {
  type: 'styles-api',
  data: WidgetGridStylesApi,
  component: Demo,
  code,
};
