import { createSafeContext, type GetStylesApi } from '@mantine/core';
import type { WidgetGridEngine } from './engine';
import type { WidgetGridLabels } from './labels';
import type { Level } from './levels';
import type { GridView } from './view';
import type { WidgetGridFactory } from './WidgetGrid';

export interface WidgetGridContextValue {
  engine: WidgetGridEngine;
  getStyles: GetStylesApi<WidgetGridFactory>;
  view: GridView;
  labels: WidgetGridLabels;
  levels: Level[];
  variant: string | undefined;
  /** The variables of the grid, for the previews in a gallery that is somewhere else */
  vars: React.CSSProperties;
  /** The id of what a screen reader reads with a tile in the edit mode */
  helpId: string;
}

export const [WidgetGridProvider, useWidgetGridContext] = createSafeContext<WidgetGridContextValue>(
  'WidgetGrid component was not found in tree'
);
