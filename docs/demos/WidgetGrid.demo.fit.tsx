import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { RingProgress, Text } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';
import classes from './WidgetGrid.demo.fit.module.css';

const code = `
import { WidgetGrid } from '@gfazioli/mantine-widget-grid';
import { RingProgress, Text } from '@mantine/core';
import classes from './Demo.module.css';

function Disk() {
  return (
    <div className={classes.disk}>
      <RingProgress
        className={classes.ring}
        size={76}
        thickness={8}
        roundCaps
        sections={[{ value: 62, color: 'teal' }]}
        label={<Text size="xs" fw={700} ta="center">62%</Text>}
      />
      <div className={classes.more}>
        <Text fw={600}>Disk</Text>
        <Text size="sm" c="dimmed">310 GB of 500 GB</Text>
      </div>
      <Text size="sm" className={classes.most}>
        The backup of last night took 12 GB. At this pace there is room until June.
      </Text>
    </div>
  );
}

function Demo() {
  return (
    <WidgetGrid cols={{ base: 2, '560px': 5 }}>
      <WidgetGrid.Item id="small" label="Small">
        <Disk />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="wide" label="Wide" w={2}>
        <Disk />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="large" label="Large" w={2} h={2}>
        <Disk />
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}
`;

const css = `
.disk {
  display: grid;
  grid-template-columns: auto 1fr;
  place-content: center;
  place-items: center;
  height: 100%;
  gap: var(--mantine-spacing-sm);
}

.ring {
  grid-column: 1 / -1;
}

.more,
.most {
  display: none;
}

@container widget (min-width: 200px) {
  .ring {
    grid-column: auto;
  }

  .more {
    display: block;
    justify-self: start;
  }
}

@container widget (min-width: 200px) and (min-height: 150px) {
  .most {
    display: block;
    grid-column: 1 / -1;
  }
}
`;

function Disk() {
  return (
    <div className={classes.disk}>
      <RingProgress
        className={classes.ring}
        size={76}
        thickness={8}
        roundCaps
        sections={[{ value: 62, color: 'teal' }]}
        label={
          <Text size="xs" fw={700} ta="center">
            62%
          </Text>
        }
      />
      <div className={classes.more}>
        <Text fw={600}>Disk</Text>
        <Text size="sm" c="dimmed">
          310 GB of 500 GB
        </Text>
      </div>
      <Text size="sm" className={classes.most}>
        The backup of last night took 12 GB. At this pace there is room until June.
      </Text>
    </div>
  );
}

function Demo() {
  return (
    <WidgetGrid cols={{ base: 2, '560px': 5 }}>
      <WidgetGrid.Item id="small" label="Small">
        <Disk />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="wide" label="Wide" w={2}>
        <Disk />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="large" label="Large" w={2} h={2}>
        <Disk />
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}

export const fit: MantineDemo = {
  type: 'code',
  component: Demo,
  defaultExpanded: false,
  code: [
    { fileName: 'Demo.tsx', language: 'tsx', code },
    { fileName: 'Demo.module.css', language: 'css', code: css },
  ],
};
