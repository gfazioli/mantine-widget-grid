import type { WidgetGridStore } from '@gfazioli/mantine-widget-grid';
import { useEffect, useRef } from 'react';

/**
 * The first demo plays once by itself when it comes into view, so that the page shows at once what
 * the grid does. Only calls to the store, which the code on show can make too. The first press, key
 * or wheel stops it, and with reduced motion it does not start.
 */
export function useTour(grid: WidgetGridStore) {
  const ref = useRef<HTMLDivElement>(null);
  const store = useRef(grid);
  useEffect(() => {
    store.current = grid;
  });

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const steps: [number, () => void][] = [
      [900, () => store.current.setEditing(true)],
      [1700, () => store.current.move('goals', 0)],
      [2600, () => store.current.resize('orders', { w: 2, h: 2 })],
      [3500, () => store.current.add('battery', 3)],
      [4800, () => store.current.reset()],
      [5600, () => store.current.setEditing(false)],
    ];
    let timers: number[] = [];
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
    const stop = () => {
      observer.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
      timers = [];
      events.forEach((name) => window.removeEventListener(name, stop, true));
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        timers = steps.map(([at, step]) => window.setTimeout(step, at));
      },
      { threshold: 0.6 }
    );
    observer.observe(ref.current!);
    events.forEach((name) => window.addEventListener(name, stop, { capture: true, passive: true }));
    return stop;
  }, []);

  return ref;
}
