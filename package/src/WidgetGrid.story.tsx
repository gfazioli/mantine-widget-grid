import { Button, Group, Progress, Stack, Text } from '@mantine/core';
import React from 'react';
import { useWidgetGrid, WidgetGrid } from './index';

export default { title: 'WidgetGrid' };

const NAMES = ['Revenue', 'Visitors', 'Clock', 'Builds', 'Weather', 'Notes', 'Battery'];

function Widget({ name }: { name: string }) {
  return (
    <Stack gap="xs">
      <Text size="sm">{name}</Text>
      <Progress value={name.length * 10} />
    </Stack>
  );
}

const items = NAMES.map((name, index) => (
  <WidgetGrid.Item key={name} id={name} label={name} w={index % 3 ? 1 : 2} h={index % 2 ? 1 : 2}>
    <Widget name={name} />
  </WidgetGrid.Item>
));

export function Usage() {
  return (
    <div style={{ padding: 40 }}>
      <WidgetGrid>{items}</WidgetGrid>
    </div>
  );
}

export function WithGallery() {
  const grid = useWidgetGrid({
    defaultLayout: NAMES.slice(0, 4).map((id) => ({ id, w: 2, h: 1 })),
  });
  return (
    <div style={{ padding: 40 }}>
      <Group mb="md">
        <Button onClick={grid.toggleEditing}>{grid.editing ? 'Done' : 'Edit'}</Button>
        <Button variant="default" disabled={!grid.canUndo} onClick={grid.undo}>
          Undo
        </Button>
        <Button variant="default" disabled={!grid.canRedo} onClick={grid.redo}>
          Redo
        </Button>
      </Group>
      <WidgetGrid store={grid}>{items}</WidgetGrid>
      <WidgetGrid.Gallery store={grid} mt="md" />
    </div>
  );
}

export function Calm() {
  return (
    <div style={{ padding: 40 }}>
      <WidgetGrid jiggle={false} defaultEditing>
        {items}
      </WidgetGrid>
    </div>
  );
}

export function RightToLeft() {
  return (
    <div style={{ padding: 40 }} dir="rtl">
      <WidgetGrid defaultEditing>{items}</WidgetGrid>
    </div>
  );
}
