import { useIsomorphicEffect } from '@mantine/hooks';
import { useEffect, useState } from 'react';

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, iframe, [tabindex]';

/**
 * Says on the element, with `data-overflow`, at which end there is more to scroll to. Returns true
 * when the keyboard needs the element itself to scroll it: there is more, and nothing in it to focus.
 */
export function useOverflow(ref: React.RefObject<HTMLElement | null>, children: React.ReactNode) {
  const [scrolls, setScrolls] = useState(false);
  const [observer, setObserver] = useState<ResizeObserver | null>(null);

  useIsomorphicEffect(() => {
    const element = ref.current!;
    const read = () => {
      const { scrollTop, clientHeight, scrollHeight } = element;
      const start = scrollTop > 1;
      const end = scrollTop + clientHeight < scrollHeight - 1;
      if (start || end) element.dataset.overflow = start && end ? 'both' : start ? 'start' : 'end';
      else delete element.dataset.overflow;
      setScrolls((start || end) && !element.querySelector(FOCUSABLE));
    };
    const created = new ResizeObserver(read);
    created.observe(element);
    element.addEventListener('scroll', read, { passive: true });
    setObserver(created);
    return () => {
      created.disconnect();
      element.removeEventListener('scroll', read);
    };
  }, [ref]);

  // What grows inside does not resize the element, so each of its children is watched.
  useEffect(() => {
    const nodes = [...(ref.current?.children ?? [])];
    nodes.forEach((node) => observer?.observe(node));
    return () => nodes.forEach((node) => observer?.unobserve(node));
  }, [ref, observer, children]);

  return scrolls;
}
