// The widgets as the docs show them: the text of `_widgets.tsx` and of its style sheet.
export const WIDGETS_FILES = [
  {
    fileName: 'Widgets.tsx',
    language: 'tsx' as const,
    code: `
import {
  Avatar,
  Center,
  Checkbox,
  ColorSwatch,
  Group,
  Progress,
  RingProgress,
  Stack,
  Text,
} from '@mantine/core';
import { useState } from 'react';
import classes from './Widgets.module.css';

const LINE = Array.from({ length: 41 }, (_, i) => {
  const y = 74 - i * 1.15 - 12 * Math.sin(i * 0.5) - 6 * Math.sin(i * 1.3 + 1);
  return \`\${i * 10} \${y.toFixed(1)}\`;
}).join(' L');
const DELIVERIES = Array.from({ length: 30 }, (_, i) =>
  Math.round(42 + 52 * Math.abs(Math.sin(i * 1.7)))
);
const COMMITS = Array.from({ length: 24 * 7 }, (_, i) =>
  Math.round(Math.abs(Math.sin(i * 7.3) * Math.cos(i * 0.21)) * 4)
);

function Stat({ title, value, note, color = 'dimmed' }: Record<string, string>) {
  return (
    <div>
      <Text size="xs" c="dimmed" fw={500}>
        {title}
      </Text>
      <Text fz={26} lh={1.2} fw={700}>
        {value}
      </Text>
      <Text size="xs" c={color} fw={500}>
        {note}
      </Text>
    </div>
  );
}

export function Orders() {
  return (
    <div className={classes.fill}>
      <Stat title="Orders this month" value="1,284" note="+12.4%" color="teal" />
      <div className={classes.chart}>
        <svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden>
          <path d={\`M\${LINE} L400 100 L0 100Z\`} fill="currentColor" opacity={0.15} />
          <path
            d={\`M\${LINE}\`}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    </div>
  );
}

const TASKS = [
  'Answer the survey',
  'Order new chairs',
  'Book the meeting room',
  'Plan the spring sale',
  'Call the printer',
  'Send the invoices',
  'Water the plants',
];

export function Tasks() {
  const [done, setDone] = useState(TASKS.slice(0, 2));
  return (
    <Checkbox.Group value={done} onChange={setDone}>
      <Stack gap="sm">
        {TASKS.map((task) => (
          <Checkbox key={task} value={task} label={task} />
        ))}
      </Stack>
    </Checkbox.Group>
  );
}

export function Calendar() {
  return (
    <Center h="100%">
      <div style={{ textAlign: 'center' }}>
        <Text size="xs" c="red" fw={700}>
          Monday
        </Text>
        <Text fz={44} lh={1.1} fw={300}>
          14
        </Text>
      </div>
    </Center>
  );
}

const GOALS = [
  { label: 'Sales', value: 82, color: 'blue' },
  { label: 'Returns', value: 64, color: 'teal' },
  { label: 'Stock', value: 91, color: 'orange' },
];

export function Goals() {
  return (
    <Group h="100%" justify="center" wrap="nowrap">
      <Center pos="relative" w={150} h={150}>
        {GOALS.map(({ label, value, color }, i) => (
          <RingProgress
            key={label}
            pos="absolute"
            size={150 - i * 36}
            thickness={14}
            roundCaps
            sections={[{ value, color }]}
            rootColor={\`var(--mantine-color-\${color}-light)\`}
          />
        ))}
      </Center>
      <div className={classes.legend}>
        {GOALS.map(({ label, value, color }) => (
          <Group key={label} gap="xs" wrap="nowrap">
            <ColorSwatch size={8} withShadow={false} color={\`var(--mantine-color-\${color}-6)\`} />
            <Text size="sm">
              {label} {value}%
            </Text>
          </Group>
        ))}
      </div>
    </Group>
  );
}

export function Deliveries() {
  return (
    <div className={classes.fill}>
      <Text size="xs" c="dimmed" fw={500}>
        Deliveries, last 30 days
      </Text>
      <div className={classes.bars}>
        {DELIVERIES.map((height, i) => (
          <i key={i} data-late={i % 12 === 7 || undefined} style={{ height: \`\${height}%\` }} />
        ))}
      </div>
    </div>
  );
}

export function Storage() {
  return (
    <Stack gap="xs">
      <Text size="xs" c="dimmed" fw={500}>
        Storage
      </Text>
      <Progress.Root size="md">
        <Progress.Section value={46} color="blue" aria-label="Photos" />
        <Progress.Section value={18} color="grape" aria-label="Documents" />
        <Progress.Section value={9} color="orange" aria-label="Mail" />
      </Progress.Root>
      <Text size="xs" c="dimmed">
        73 GB of 100 used
      </Text>
    </Stack>
  );
}

export function Team() {
  return (
    <Stack gap="xs">
      <Text size="xs" c="dimmed" fw={500}>
        On shift
      </Text>
      <Avatar.Group>
        {['Ada Moss', 'Jo Oak', 'Rae Kim', 'Lee Sand'].map((name) => (
          <Avatar key={name} name={name} color="initials" />
        ))}
      </Avatar.Group>
    </Stack>
  );
}

export function Activity() {
  return (
    <div className={classes.fill}>
      <Text size="xs" c="dimmed" fw={500}>
        Activity
      </Text>
      <div className={classes.heat}>
        {COMMITS.map((level, i) => (
          <i key={i} style={{ opacity: [0.12, 0.3, 0.55, 0.8, 1][level] }} />
        ))}
      </div>
    </div>
  );
}

export function Battery() {
  return (
    <Center h="100%">
      <RingProgress
        size={84}
        thickness={8}
        roundCaps
        sections={[{ value: 87, color: 'teal' }]}
        label={
          <Text size="xs" ta="center" fw={700}>
            87%
          </Text>
        }
      />
    </Center>
  );
}

export const Visitors = () => <Stat title="Visitors now" value="318" note="live" color="teal" />;

export const Weather = () => <Stat title="Outside" value="14°" note="Clear, 6° tonight" />;

export const Notes = () => (
  <Stack gap={4}>
    <Text size="xs" c="dimmed" fw={500}>
      Notes
    </Text>
    <Text size="sm">The new shelves arrive on Thursday, before ten.</Text>
  </Stack>
);
`,
  },
  {
    fileName: 'Widgets.module.css',
    language: 'scss' as const,
    code: `
.fill {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.chart {
  flex: 1;
  min-height: 0;
  margin: var(--mantine-spacing-xs) calc(var(--mantine-spacing-md) * -1)
    calc(var(--mantine-spacing-md) * -1);
  color: var(--mantine-primary-color-filled);
}

.chart svg {
  display: block;
  width: 100%;
  height: 100%;
}

.bars {
  display: flex;
  flex: 1;
  gap: 4px;
  align-items: flex-end;
  min-height: 0;
  margin-top: var(--mantine-spacing-xs);
}

.bars i {
  flex: 1;
  min-width: 2px;
  border-radius: 2px;
  background: var(--mantine-color-teal-6);
}

.bars i[data-late] {
  background: var(--mantine-color-red-6);
}

.heat {
  display: grid;
  flex: 1;
  grid-template-rows: repeat(7, 1fr);
  grid-auto-flow: column;
  gap: 3px;
  min-height: 0;
  margin-top: var(--mantine-spacing-xs);
}

.heat i {
  border-radius: 2px;
  background: var(--mantine-color-teal-6);
}

/* Every widget is a container named \`widget\`: the legend shows when there is room for it */
.legend {
  display: none;
  white-space: nowrap;

  @container widget (min-width: 240px) {
    display: block;
  }
}
`,
  },
];
