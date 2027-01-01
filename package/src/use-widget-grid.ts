import { useIsomorphicEffect } from '@mantine/hooks';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { storeOf, WidgetGridEngine, type WidgetGridOptions, type WidgetGridStore } from './engine';

/** Follows a part of the state, and renders only when that part changes. */
export function useEngine<T>(engine: WidgetGridEngine, select: () => T): T {
  return useSyncExternalStore(engine.subscribe, select, select);
}

/**
 * The state of a `WidgetGrid`, to be read and changed from outside it: pass what it returns to the
 * `store` prop. The component that calls it renders when a change is finished, never during a drag.
 */
export function useWidgetGrid(options: WidgetGridOptions = {}): WidgetGridStore {
  const [engine] = useState(() => new WidgetGridEngine(options));
  useIsomorphicEffect(() => engine.sync(options));
  const shown = useEngine(engine, engine.show);
  return useMemo(() => storeOf(shown, engine), [shown, engine]);
}
