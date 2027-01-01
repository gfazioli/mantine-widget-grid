import React, { createContext, useMemo } from 'react';

/** The child of the grid an item is in, which the item cannot know. */
export interface SlotPlace {
  /** Its own, whatever comes before it */
  key: string;
  /** Its place in the code */
  index: number;
}

export const SlotContext = createContext<SlotPlace>({ key: '', index: 0 });

interface Slot extends SlotPlace {
  /** Of an item, or of a component that hands its own on. Unknown until the item says it */
  id: string | undefined;
  node: React.ReactNode;
}

/** The children one by one, those in a fragment too, each with a key that no sorting changes. */
function slotsOf(children: React.ReactNode, within = '', slots: Slot[] = []): Slot[] {
  React.Children.toArray(children).forEach((node, position) => {
    const element = React.isValidElement<{ id?: string; children?: React.ReactNode }>(node)
      ? node
      : null;
    const key = `${within}${element?.key ?? position}`;
    if (element?.type === React.Fragment) slotsOf(element.props.children, `${key}/`, slots);
    else slots.push({ key, index: slots.length, id: element?.props.id, node });
  });
  return slots;
}

/** The children in the order of the layout, or in their own without one. */
export function useSlots(
  children: React.ReactNode,
  order: string[] | null,
  ids: Map<string, string[]>
) {
  const slots = useMemo(() => slotsOf(children), [children]);
  return useMemo(() => {
    const places = new Map(order?.map((id, index) => [id, index]));
    const placeOf = ({ id, key }: Slot) =>
      Math.min(
        places.size,
        ...[id ?? '', ...(ids.get(key) ?? [])].map((it) => places.get(it) ?? places.size)
      );
    return [...slots]
      .sort((a, b) => placeOf(a) - placeOf(b))
      .map((slot) => (
        <SlotContext value={slot} key={slot.key}>
          {slot.node}
        </SlotContext>
      ));
  }, [slots, order?.join('\n'), ids]);
}
