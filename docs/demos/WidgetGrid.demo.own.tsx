import { useWidgetGrid, WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { ActionIcon, Button, Group, Menu, Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';

const code = `
import { useWidgetGrid, WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { ActionIcon, Button, Group, Menu, Text } from '@mantine/core';

const NAMES = ['Inbox', 'Calls', 'Visits', 'Notes'];

function Demo() {
  const grid = useWidgetGrid();

  return (
    <>
      <Group mb="md" gap="xs">
        {grid.available.map(({ id, label }) => (
          <Button key={id} size="xs" variant="light" onClick={() => grid.add(id)}>
            Add {label}
          </Button>
        ))}
        <Button size="xs" variant="default" disabled={!grid.canUndo} onClick={grid.undo}>
          Undo
        </Button>
      </Group>

      <WidgetGrid store={grid} longPress={false} cols={{ base: 2, '480px': 4 }}>
        {NAMES.map((name) => (
          <WidgetGrid.Item key={name} id={name} label={name}>
            <Group justify="space-between" wrap="nowrap">
              <Text fw={600}>{name}</Text>
              <Menu position="bottom-end">
                <Menu.Target>
                  <ActionIcon variant="subtle" color="gray" aria-label={\`Options of \${name}\`}>
                    ⋯
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item onClick={() => grid.move(name, 0)}>Move to the top</Menu.Item>
                  <Menu.Item onClick={() => grid.resize(name, { w: 1, h: 1 })}>Small</Menu.Item>
                  <Menu.Item onClick={() => grid.resize(name, { w: 2, h: 1 })}>Wide</Menu.Item>
                  <Menu.Item onClick={() => grid.resize(name, { w: 2, h: 2 })}>Large</Menu.Item>
                  <Menu.Item color="red" onClick={() => grid.remove(name)}>
                    Remove
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            </Group>
          </WidgetGrid.Item>
        ))}
      </WidgetGrid>
    </>
  );
}
`;

const NAMES = ['Inbox', 'Calls', 'Visits', 'Notes'];

function Demo() {
  const grid = useWidgetGrid();

  return (
    <>
      <Group mb="md" gap="xs">
        {grid.available.map(({ id, label }) => (
          <Button key={id} size="xs" variant="light" onClick={() => grid.add(id)}>
            Add {label}
          </Button>
        ))}
        <Button size="xs" variant="default" disabled={!grid.canUndo} onClick={grid.undo}>
          Undo
        </Button>
      </Group>

      <WidgetGrid store={grid} longPress={false} cols={{ base: 2, '480px': 4 }}>
        {NAMES.map((name) => (
          <WidgetGrid.Item key={name} id={name} label={name}>
            <Group justify="space-between" wrap="nowrap">
              <Text fw={600}>{name}</Text>
              <Menu position="bottom-end">
                <Menu.Target>
                  <ActionIcon variant="subtle" color="gray" aria-label={`Options of ${name}`}>
                    ⋯
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item onClick={() => grid.move(name, 0)}>Move to the top</Menu.Item>
                  <Menu.Item onClick={() => grid.resize(name, { w: 1, h: 1 })}>Small</Menu.Item>
                  <Menu.Item onClick={() => grid.resize(name, { w: 2, h: 1 })}>Wide</Menu.Item>
                  <Menu.Item onClick={() => grid.resize(name, { w: 2, h: 2 })}>Large</Menu.Item>
                  <Menu.Item color="red" onClick={() => grid.remove(name)}>
                    Remove
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            </Group>
          </WidgetGrid.Item>
        ))}
      </WidgetGrid>
    </>
  );
}

export const own: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: code,
};
