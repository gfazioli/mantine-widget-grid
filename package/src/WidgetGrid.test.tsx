import { MantineProvider } from '@mantine/core';
import { act, fireEvent, render as testingRender } from '@testing-library/react';
import React, { createRef, useEffect, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import {
  useWidgetGrid,
  WidgetGrid,
  WidgetGridGallery,
  WidgetGridItem,
  type WidgetGridLayout,
  type WidgetGridOptions,
  type WidgetGridProps,
  type WidgetGridStore,
} from './index';
import { pack } from './layout';

// oxlint-disable-next-line typescript/no-require-imports
const { renderToString } = require('react-dom/server.node') as {
  renderToString: (node: React.ReactNode) => string;
};
// jest-axe has no types of its own
// oxlint-disable-next-line typescript/no-require-imports
const { axe } = require('jest-axe') as {
  axe: (html: Element) => Promise<{ violations: { id: string }[] }>;
};

// jsdom has no PointerEvent, and without it a pointer has no type and no coordinates
class Pointer extends MouseEvent {
  pointerType: string;
  pointerId: number;
  isPrimary: boolean;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerType = init.pointerType ?? 'mouse';
    this.pointerId = init.pointerId ?? 1;
    this.isPrimary = init.isPrimary ?? true;
  }
}
window.PointerEvent = Pointer as unknown as typeof PointerEvent;

const LAYOUT: WidgetGridLayout = [
  { id: 'a', w: 2, h: 1 },
  { id: 'b', w: 1, h: 1 },
  { id: 'c', w: 1, h: 2 },
];

const items = (
  <>
    <WidgetGrid.Item id="a" label="Alpha" w={2} />
    <WidgetGrid.Item id="b" label="Beta" />
    <WidgetGrid.Item id="c" label="Gamma" h={2} maxW={2} />
    <WidgetGrid.Item id="d" label="Delta" w={2} h={2} />
  </>
).props.children as React.ReactNode;

/** A grid with a gallery, and the store in the hands of the test. */
function setup(options: WidgetGridOptions = {}, props: Partial<WidgetGridProps> = {}) {
  const store = createRef<WidgetGridStore>() as { current: WidgetGridStore };
  function Demo({ now }: { now: WidgetGridOptions }) {
    store.current = useWidgetGrid(now);
    return (
      <>
        <WidgetGrid cols={4} {...props} store={store.current}>
          {props.children ?? items}
        </WidgetGrid>
        <WidgetGrid.Gallery store={store.current} />
      </>
    );
  }
  const ui = (now: WidgetGridOptions) => (
    <MantineProvider>
      <Demo now={now} />
    </MantineProvider>
  );
  const view = testingRender(ui({ defaultLayout: LAYOUT, ...options }));
  const tile = (id: string) =>
    view.container.querySelector<HTMLElement>(`[data-widget-grid-item="${id}"]`);
  return {
    ...view,
    store,
    tile,
    order: () => store.current.tiles.map(({ id }) => id).join(''),
    size: (id: string) => {
      const { w, h } = store.current.tiles.find((item) => item.id === id)!;
      return `${w}x${h}`;
    },
    said: () => view.getByRole('status').textContent!.replace(/\u00a0/g, ''),
    key: (key: string, more: KeyboardEventInit = {}) =>
      fireEvent.keyDown(document.activeElement!, { key, ...more }),
    edit: () => act(() => store.current.setEditing(true)),
    focus: (id: string) => act(() => tile(id)!.focus()),
    update: (next: WidgetGridOptions) => view.rerender(ui({ defaultLayout: LAYOUT, ...next })),
  };
}

// The CSS parser of jsdom does not know a container query, and says so for each one
let error: jest.SpyInstance;
const complaints = () =>
  error.mock.calls.filter(([what]) => !String(what).includes('Could not parse CSS stylesheet'));
beforeEach(() => {
  jest.useFakeTimers();
  error = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  const found = complaints();
  jest.restoreAllMocks();
  if (found.length) {
    throw new Error(`console.error: ${found.map((args) => args.join(' ')).join('\n')}`);
  }
});

describe('the layout', () => {
  it('shows the tiles of the layout, and leaves the others to the gallery', () => {
    const { tile, store } = setup();
    expect([...'abcd'].map((id) => Boolean(tile(id)))).toEqual([true, true, true, false]);
    expect(store.current.available).toEqual([{ id: 'd', label: 'Delta', w: 2, h: 2 }]);
  });

  it('gives each tile its place and its size as CSS, in the order of the layout', () => {
    const { tile } = setup({ defaultLayout: [LAYOUT[2], LAYOUT[0]] });
    expect(tile('a')!.style.getPropertyValue('--widget-grid-order')).toBe('1');
    expect(tile('c')!.style.getPropertyValue('--widget-grid-h')).toBe('2');
    const ids = [...document.querySelectorAll('[data-widget-grid-item]')].map((element) =>
      element.getAttribute('data-widget-grid-item')
    );
    expect(ids).toEqual(['c', 'a']);
  });

  it('has every item in the order it is written when there is no layout', () => {
    const { order, store } = setup({ defaultLayout: undefined });
    expect(order()).toBe('abcd');
    expect(store.current.available).toEqual([]);
    expect(store.current.layout[3]).toEqual({ id: 'd', w: 2, h: 2 });
  });

  it('keeps an entry whose item is not there, without showing it', () => {
    const onLayoutChange = jest.fn();
    const ghost = { id: 'ghost', w: 1, h: 1 };
    const { order, store } = setup({
      defaultLayout: [LAYOUT[0], ghost, LAYOUT[1]],
      onLayoutChange,
    });
    expect(order()).toBe('ab');
    act(() => store.current.move('b', 0));
    expect(onLayoutChange).toHaveBeenCalledWith([LAYOUT[1], LAYOUT[0], ghost]);
    expect(store.current.layout).toEqual([LAYOUT[1], LAYOUT[0], ghost]);
  });

  it('cleans a layout that says the same tile twice, or a size that is not whole', () => {
    const { store } = setup({
      defaultLayout: [{ id: 'a', w: 0, h: 1.4 }, LAYOUT[1], { id: 'a', w: 2, h: 2 }],
    });
    expect(store.current.layout).toEqual([{ id: 'a', w: 1, h: 1 }, LAYOUT[1]]);
  });

  it('follows the children when there is no layout and they change their order', () => {
    const list = ['a', 'b', 'c'].map((id) => <WidgetGrid.Item key={id} id={id} />);
    let store!: WidgetGridStore;
    function Demo({ children }: { children: React.ReactNode }) {
      store = useWidgetGrid();
      return (
        <MantineProvider>
          <WidgetGrid store={store}>{children}</WidgetGrid>
        </MantineProvider>
      );
    }
    const { rerender } = testingRender(<Demo>{list}</Demo>);
    rerender(<Demo>{[list[2], list[0], list[1]]}</Demo>);
    expect(store.tiles.map(({ id }) => id)).toEqual(['c', 'a', 'b']);
  });

  const Wrapped = ({ widget }: { widget: string }) => <WidgetGrid.Item id={widget} />;
  const inPage = () =>
    [...document.querySelectorAll<HTMLElement>('[data-widget-grid-item]')]
      .map((element) => element.dataset.widgetGridItem)
      .join('');

  it('writes the page in the order of the layout, whatever the items are wrapped in', () => {
    setup(
      { defaultLayout: [LAYOUT[2], LAYOUT[1], LAYOUT[0]] },
      {
        children: (
          <>
            <Wrapped widget="a" />
            <>
              <WidgetGrid.Item id="b" />
              <Wrapped widget="c" />
            </>
          </>
        ),
      }
    );
    expect(inPage()).toBe('cba');
  });

  it('leaves the others where they are on the page when a widget appears among them', async () => {
    let show!: (on: boolean) => void;
    function App() {
      const [on, setOn] = useState(false);
      show = setOn;
      return (
        <WidgetGrid defaultLayout={[LAYOUT[2], LAYOUT[1], LAYOUT[0]]}>
          {on && <Wrapped widget="x" />}
          <Wrapped widget="a" />
          <Wrapped widget="b" />
          <Wrapped widget="c" />
        </WidgetGrid>
      );
    }
    const { container } = testingRender(<App />, {
      wrapper: ({ children }) => <MantineProvider>{children}</MantineProvider>,
    });
    const moved: Node[] = [];
    const observer = new MutationObserver((all) =>
      all.forEach((it) => moved.push(...it.removedNodes))
    );
    observer.observe(container.querySelector('[data-widget-grid]')!, { childList: true });
    await act(async () => show(true));
    expect(moved.filter((node) => node instanceof HTMLDivElement)).toEqual([]);
    expect(inPage()).toBe('cba');
    observer.disconnect();
  });

  it('knows the order of the items of one component, when they come and when they change place', async () => {
    let store!: WidgetGridStore;
    let setIds!: (ids: string) => void;
    function Mine() {
      const [ids, set] = useState('abc');
      setIds = set;
      return [...ids].map((id) => <WidgetGrid.Item key={id} id={id} />);
    }
    function App() {
      store = useWidgetGrid();
      return (
        <WidgetGrid store={store}>
          <Mine />
        </WidgetGrid>
      );
    }
    testingRender(<App />, {
      wrapper: ({ children }) => <MantineProvider>{children}</MantineProvider>,
    });
    const order = () => store.tiles.map(({ id }) => id).join('');
    await act(async () => setIds('axbc'));
    expect(order()).toBe('axbc');
    await act(async () => setIds('cxba'));
    expect(order()).toBe('cxba');
    act(() => store.move('x', 0));
    expect(order()).toBe('xcba');
  });

  it('keeps every widget mounted when a grid with no layout gets one', () => {
    const mounted = jest.fn();
    function Widget() {
      useEffect(() => {
        mounted();
      }, []);
      return <input />;
    }
    const { store } = setup(
      { defaultLayout: undefined },
      {
        children: [...'abc'].map((id) => (
          <WidgetGrid.Item key={id} id={id}>
            <Widget />
          </WidgetGrid.Item>
        )),
      }
    );
    act(() => store.current.move('c', 0));
    expect(inPage()).toBe('cab');
    expect(mounted).toHaveBeenCalledTimes(3);
  });

  it('takes as a store only what the hook returns', () => {
    const store = {} as WidgetGridStore;
    const render = () =>
      testingRender(
        <MantineProvider>
          <WidgetGrid store={store} />
        </MantineProvider>
      );
    expect(render).toThrow('`store` takes what `useWidgetGrid` returns');
    error.mockClear();
  });

  it('says so when it is empty', () => {
    const { getByText, queryByRole } = setup({ defaultLayout: [] });
    expect(getByText('No widgets here')).toBeInTheDocument();
    expect(queryByRole('button', { name: 'Edit widgets' })).toBeNull();
  });
});

describe('the store', () => {
  it('tells the app once for every change, with the whole layout', () => {
    const onLayoutChange = jest.fn();
    const { store, order, size } = setup({ onLayoutChange });
    act(() => store.current.move('c', 0));
    expect(order()).toBe('cab');
    act(() => store.current.resize('b', { w: 2, h: 3 }));
    expect(size('b')).toBe('2x3');
    act(() => store.current.add('d', 1));
    expect(order()).toBe('cdab');
    act(() => store.current.remove('a'));
    expect(order()).toBe('cdb');
    expect(onLayoutChange).toHaveBeenCalledTimes(4);
    expect(onLayoutChange).toHaveBeenLastCalledWith([
      { id: 'c', w: 1, h: 2 },
      { id: 'd', w: 2, h: 2 },
      { id: 'b', w: 2, h: 3 },
    ]);
  });

  it('says nothing for a change that changes nothing', () => {
    const onLayoutChange = jest.fn();
    const { store } = setup({ onLayoutChange });
    act(() => {
      store.current.move('a', 0);
      store.current.resize('a', { w: 2 });
      store.current.remove('nobody');
      store.current.add('a');
      store.current.add('nobody');
      store.current.undo();
      store.current.reset();
    });
    expect(onLayoutChange).not.toHaveBeenCalled();
  });

  it('keeps a size within the limits of the item', () => {
    const { store, size } = setup();
    act(() => store.current.resize('c', { w: 4, h: 9 }));
    expect(size('c')).toBe('2x9');
    act(() => store.current.resize('b', { w: 7, h: -2 }));
    expect(size('b')).toBe('4x1');
  });

  it('brings a tile back from the gallery with the size it had', () => {
    const { store, size, order } = setup();
    act(() => store.current.resize('b', { w: 3, h: 2 }));
    act(() => store.current.remove('b'));
    act(() => store.current.add('b'));
    expect([order(), size('b')]).toEqual(['acb', '3x2']);
  });

  it('undoes and redoes, and starts a new future after a change', () => {
    const { store, order } = setup();
    expect([store.current.canUndo, store.current.canRedo]).toEqual([false, false]);
    act(() => store.current.move('c', 0));
    act(() => store.current.remove('a'));
    act(() => store.current.undo());
    expect([order(), store.current.canRedo]).toEqual(['cab', true]);
    act(() => store.current.undo());
    expect([order(), store.current.canUndo]).toEqual(['abc', false]);
    act(() => store.current.redo());
    expect(order()).toBe('cab');
    act(() => store.current.move('b', 0));
    expect([order(), store.current.canRedo]).toEqual(['bca', false]);
  });

  it('resets to the layout it started with, and that can be undone', () => {
    const { store, order } = setup();
    act(() => store.current.move('c', 0));
    act(() => store.current.reset());
    expect(order()).toBe('abc');
    act(() => store.current.undo());
    expect(order()).toBe('cab');
  });

  it('gives the same object until something the app can see has changed', () => {
    const { store, edit, key, focus } = setup();
    edit();
    const before = store.current;
    focus('a');
    key(' ');
    key('ArrowRight');
    expect(store.current).toBe(before);
    key('Enter');
    expect(store.current).not.toBe(before);
  });
});

describe('a grid that starts with no layout', () => {
  const sized = (id: string) =>
    ({ a: LAYOUT[0], b: LAYOUT[1], c: LAYOUT[2], d: { id: 'd', w: 2, h: 2 } })[id]!;

  it('goes back to the order of the code, and tells the app of it', () => {
    const onLayoutChange = jest.fn();
    const { store, order } = setup({ defaultLayout: undefined, onLayoutChange });
    act(() => store.current.move('c', 0));
    act(() => store.current.undo());
    expect(order()).toBe('abcd');
    expect(onLayoutChange).toHaveBeenLastCalledWith([...'abcd'].map(sized));
    act(() => store.current.redo());
    act(() => store.current.reset());
    expect(order()).toBe('abcd');
    expect(onLayoutChange).toHaveBeenCalledTimes(4);
  });

  it('does so in the state of the app, which starts undefined', () => {
    let store!: WidgetGridStore;
    function App() {
      const [layout, setLayout] = useState<WidgetGridLayout>();
      store = useWidgetGrid({ layout, onLayoutChange: setLayout });
      return <WidgetGrid store={store}>{items}</WidgetGrid>;
    }
    testingRender(<App />, {
      wrapper: ({ children }) => <MantineProvider>{children}</MantineProvider>,
    });
    const order = () => store.tiles.map(({ id }) => id).join('');
    act(() => store.move('c', 0));
    act(() => store.remove('b'));
    expect(order()).toBe('cad');
    act(() => store.undo());
    act(() => store.undo());
    expect([order(), store.canUndo]).toEqual(['abcd', false]);
    act(() => store.move('d', 0));
    act(() => store.reset());
    expect(order()).toBe('abcd');
  });
});

describe('a controlled layout', () => {
  it('keeps a tile the app does not let go, and says nothing of it', () => {
    const { store, tile, order, said, edit } = setup({ layout: LAYOUT, onLayoutChange: () => {} });
    edit();
    act(() => store.current.remove('b'));
    expect(tile('b')).toHaveAttribute('data-leaving');
    act(() => jest.advanceTimersByTime(20));
    expect(order()).toBe('abc');
    expect(tile('b')).not.toHaveAttribute('data-leaving');
    expect(said()).not.toContain('removed');
    act(() => jest.runAllTimers());
    expect(tile('b')).toBeInTheDocument();
  });

  it('fades a tile from where it was when the app answers in the same render', () => {
    // A tile is as far from the left as its order says
    let margin = 0;
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element
    ) {
      const order = (this as HTMLElement).style.getPropertyValue('--widget-grid-order');
      const at = order && !this.hasAttribute('data-leaving') ? Number(order) * 100 + margin : 0;
      return {
        left: at,
        top: 0,
        width: 100,
        height: 100,
        right: at + 100,
        bottom: 100,
      } as DOMRect;
    });
    function App() {
      const [layout, setLayout] = useState(LAYOUT);
      return (
        <WidgetGrid defaultEditing layout={layout} onLayoutChange={setLayout}>
          {items}
        </WidgetGrid>
      );
    }
    const { container } = testingRender(<App />, {
      wrapper: ({ children }) => <MantineProvider>{children}</MantineProvider>,
    });
    const fadesAt = (id: string) => {
      const tile = container.querySelector<HTMLElement>(`[data-widget-grid-item="${id}"]`)!;
      const from = tile.getBoundingClientRect().left;
      fireEvent.click(tile.querySelector('[data-widget-grid-remove]')!);
      expect(tile).toHaveAttribute('data-leaving');
      return [from, tile.style.left];
    };
    expect(fadesAt('b')).toEqual([100, '100px']);
    act(() => jest.runAllTimers());
    // The next change starts from the page as it is by then
    margin = 30;
    expect(fadesAt('c')).toEqual([130, '130px']);
  });

  it('makes two changes in a row, and undoes them one by one', () => {
    let store!: WidgetGridStore;
    const onLayoutChange = jest.fn();
    function App() {
      const [layout, setLayout] = useState(LAYOUT);
      store = useWidgetGrid({
        layout,
        onLayoutChange: (next) => {
          onLayoutChange(next);
          setLayout(next);
        },
      });
      return <WidgetGrid store={store}>{items}</WidgetGrid>;
    }
    testingRender(<App />, {
      wrapper: ({ children }) => <MantineProvider>{children}</MantineProvider>,
    });
    act(() => {
      store.remove('a');
      store.remove('b');
    });
    expect(onLayoutChange).toHaveBeenLastCalledWith([LAYOUT[2]]);
    expect(store.tiles).toEqual([LAYOUT[2]]);
    act(() => store.undo());
    expect(store.tiles).toEqual([LAYOUT[1], LAYOUT[2]]);
    act(() => store.undo());
    expect(store.tiles).toEqual(LAYOUT);
  });

  it('can redo what was made and undone in one go', () => {
    let store!: WidgetGridStore;
    function App() {
      const [layout, setLayout] = useState(LAYOUT);
      store = useWidgetGrid({ layout, onLayoutChange: setLayout });
      return <WidgetGrid store={store}>{items}</WidgetGrid>;
    }
    testingRender(<App />, {
      wrapper: ({ children }) => <MantineProvider>{children}</MantineProvider>,
    });
    act(() => {
      store.move('c', 0);
      store.undo();
    });
    act(() => jest.advanceTimersByTime(20));
    expect([store.tiles, store.canUndo, store.canRedo]).toEqual([LAYOUT, false, true]);
  });

  it('says when the app starts and ends the edit mode', () => {
    const { said, update } = setup({ editing: false, onEditingChange: () => {} });
    update({ editing: true, onEditingChange: () => {} });
    expect(said()).toBe('Editing, 3 widgets. Press Space to pick one up.');
    update({ editing: false, onEditingChange: () => {} });
    expect(said()).toBe('Editing finished.');
  });

  it('follows the app', () => {
    const onLayoutChange = jest.fn();
    const { store, order, update } = setup({ layout: LAYOUT, onLayoutChange });
    act(() => store.current.move('c', 0));
    act(() => jest.runAllTimers());
    expect(onLayoutChange).toHaveBeenCalledTimes(1);
    expect(order()).toBe('abc');
    update({ layout: onLayoutChange.mock.calls[0][0], onLayoutChange });
    expect(order()).toBe('cab');
  });

  it('keeps its history when the app takes the change, and drops it for another layout', () => {
    function useApp() {
      const [layout, setLayout] = useState(LAYOUT);
      const store = useWidgetGrid({ layout, onLayoutChange: setLayout });
      return { store, setLayout };
    }
    let app!: ReturnType<typeof useApp>;
    function App() {
      app = useApp();
      return (
        <WidgetGrid store={app.store} cols={4}>
          {items}
        </WidgetGrid>
      );
    }
    testingRender(<App />, {
      wrapper: ({ children }) => <MantineProvider>{children}</MantineProvider>,
    });
    const order = () => app.store.tiles.map(({ id }) => id).join('');
    act(() => app.store.move('c', 0));
    expect([order(), app.store.canUndo]).toEqual(['cab', true]);
    act(() => app.store.undo());
    expect([order(), app.store.canRedo]).toEqual(['abc', true]);
    act(() => app.setLayout([LAYOUT[1]]));
    expect([order(), app.store.canUndo, app.store.canRedo]).toEqual(['b', false, false]);
  });
});

describe('a layout of its own for a width', () => {
  it('is written as container rules, and each is edited on its own', () => {
    const onLayoutsChange = jest.fn();
    const onLayoutChange = jest.fn();
    const phone = [LAYOUT[1], LAYOUT[0]];
    const { container, store, order } = setup(
      { defaultLayouts: { base: phone }, onLayoutChange, onLayoutsChange },
      { cols: { base: 2, '600px': 4 } }
    );
    const css = [...container.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    expect(css).toMatch(/@container[^{]*min-width: 600px/);
    expect(css).toContain('display:none');
    expect(order()).toBe('ba');
    act(() => store.current.move('a', 0));
    expect(onLayoutsChange).toHaveBeenCalledWith({ base: [LAYOUT[0], LAYOUT[1]] });
    expect(onLayoutChange).not.toHaveBeenCalled();
    expect(store.current.layout).toEqual(LAYOUT);
    expect(store.current.layouts).toEqual({ base: store.current.tiles });
  });

  it('leaves the order of the code to the widths that have no layout', () => {
    const { tile } = setup(
      { defaultLayout: undefined, defaultLayouts: { base: [LAYOUT[2], LAYOUT[0]] } },
      { cols: { base: 2, '600px': 4 } }
    );
    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    const wide = (id: string) => {
      const name = [...tile(id)!.classList].find((it) => css.includes(`.${it}`))!;
      const block = css.slice(
        css.indexOf('600px', css.lastIndexOf(`@container`, css.lastIndexOf(name) - 1))
      );
      return block.match(/--widget-grid-order:\s*(\d+)/)?.[1];
    };
    expect([...'abcd'].map(wide)).toEqual(['0', '1', '2', '3']);
  });

  it('draws in the gallery a widget that is only on the grid of another width', () => {
    const { getByRole, store } = setup(
      { defaultLayouts: { base: [LAYOUT[1]] } },
      {
        cols: { base: 2, '600px': 4 },
        children: [
          <WidgetGrid.Item key="a" id="a" label="Alpha">
            What Alpha shows
          </WidgetGrid.Item>,
          <WidgetGrid.Item key="b" id="b" label="Beta" />,
        ],
      }
    );
    expect(store.current.available.map(({ id }) => id)).toEqual(['a']);
    expect(getByRole('button', { name: /^Add Alpha/ })).toHaveTextContent('What Alpha shows');
  });
});

describe('the keyboard', () => {
  it('has one way in, and one Tab stop in the edit mode', () => {
    const { getByRole, tile, store, container } = setup();
    expect(container.querySelectorAll('[data-widget-grid] [tabindex="0"]')).toHaveLength(0);
    const button = getByRole('button', { name: 'Edit widgets' });
    button.focus();
    fireEvent.click(button);
    expect(store.current.editing).toBe(true);
    expect(tile('a')).toHaveFocus();
    expect(container.querySelectorAll('[data-widget-grid] [tabindex="0"]')).toHaveLength(1);
  });

  it('goes from tile to tile, and moves the one it has picked up', () => {
    const onLayoutChange = jest.fn();
    const { edit, tile, key, order, said, focus } = setup({ onLayoutChange });
    edit();
    focus('a');
    key('ArrowRight');
    expect(tile('b')).toHaveFocus();
    key('Home');
    expect(tile('a')).toHaveFocus();
    key(' ');
    expect(said()).toBe('Alpha picked up, column 1, row 1.');
    expect(tile('a')).toHaveAttribute('data-held', 'move');
    key('ArrowRight');
    expect(onLayoutChange).not.toHaveBeenCalled();
    key(' ');
    expect(order()).toBe('bac');
    expect(onLayoutChange).toHaveBeenCalledTimes(1);
    expect(said()).toBe('Alpha dropped, column 2, row 1.');
  });

  it('goes back with Escape, and ends the edit mode with the next one', () => {
    const { edit, key, order, store, getByRole, focus } = setup();
    edit();
    focus('a');
    key(' ');
    key('End');
    key('Escape');
    expect([order(), store.current.editing]).toEqual(['abc', true]);
    key('Escape');
    expect(store.current.editing).toBe(false);
    expect(getByRole('button', { name: 'Edit widgets' })).toHaveFocus();
  });

  it('resizes with Shift, and says where it stops', () => {
    const { edit, key, size, said, focus } = setup();
    edit();
    focus('c');
    key('ArrowRight', { shiftKey: true });
    expect([size('c'), said()]).toEqual(['2x2', 'Gamma, 2 by 2.']);
    key('ArrowRight', { shiftKey: true });
    expect([size('c'), said()]).toEqual(['2x2', 'Gamma stays 2 by 2.']);
    key('ArrowUp', { shiftKey: true });
    expect(size('c')).toBe('2x1');
  });

  it('removes with Delete, and gives the focus to the tile in its place', () => {
    const { edit, tile, key, order, said, focus } = setup();
    edit();
    focus('a');
    key('Delete');
    expect([order(), said()]).toEqual(['bc', 'Alpha removed. It is in the gallery.']);
    expect(tile('b')).toHaveFocus();
  });

  it('undoes and redoes only in the edit mode', () => {
    const { edit, key, order, store, getByRole, focus } = setup();
    act(() => store.current.move('c', 0));
    getByRole('button', { name: 'Edit widgets' }).focus();
    key('z', { metaKey: true });
    expect(order()).toBe('cab');
    edit();
    focus('a');
    key('z', { metaKey: true });
    expect(order()).toBe('abc');
    key('z', { ctrlKey: true, shiftKey: true });
    expect(order()).toBe('cab');
    key('z', { ctrlKey: true });
    key('y', { ctrlKey: true });
    expect(order()).toBe('cab');
  });

  it('leaves the keys of what is in a tile alone', () => {
    const { edit, tile, order } = setup(
      {},
      {
        children: (
          <WidgetGrid.Item id="a">
            <input aria-label="name" />
          </WidgetGrid.Item>
        ),
      }
    );
    edit();
    fireEvent.keyDown(tile('a')!.querySelector('input')!, { key: 'Delete' });
    expect(order()).toBe('a');
  });
});

describe('the store', () => {
  it('leaves the focus where it is when the app removes a tile', () => {
    const { store, focus, edit, tile } = setup();
    act(() => store.current.remove('a'));
    expect(document.body).toHaveFocus();
    edit();
    focus('b');
    act(() => store.current.remove('b'));
    expect(tile('c')).toHaveFocus();
  });

  it('gives the focus of a widget that removes itself to the next one', () => {
    const { store, getByText } = setup(
      {},
      {
        children: [...'abc'].map((id) => (
          <WidgetGrid.Item key={id} id={id}>
            <button type="button" onClick={() => store.current.remove(id)}>
              Remove {id}
            </button>
          </WidgetGrid.Item>
        )),
      }
    );
    const button = getByText('Remove a');
    button.focus();
    fireEvent.click(button);
    expect(getByText('Remove b')).toHaveFocus();
  });
});

describe('what a tile may do', () => {
  const only = (props: Partial<React.ComponentProps<typeof WidgetGridItem>>) => ({
    children: [
      <WidgetGrid.Item key="a" id="a" label="Alpha" {...props} />,
      <WidgetGrid.Item key="b" id="b" label="Beta" />,
    ],
  });

  it('is not removed when it is not removable, by the keys either', () => {
    const { edit, key, order, queryByLabelText, focus } = setup({}, only({ removable: false }));
    edit();
    expect(queryByLabelText('Remove Alpha')).toBeNull();
    focus('a');
    key('Delete');
    expect(order()).toBe('ab');
  });

  it('is not resized when it is not resizable, by the keys either', () => {
    const { edit, tile, key, size, focus } = setup({}, only({ resizable: false }));
    edit();
    expect(tile('a')!.querySelector('[data-widget-grid-resize]')).toBeNull();
    focus('a');
    key('ArrowRight', { shiftKey: true });
    expect(size('a')).toBe('2x1');
  });

  it('cannot be used while it is being arranged', () => {
    const { edit, tile, store } = setup();
    expect(tile('a')!.querySelector('[inert]')).toBeNull();
    edit();
    expect(tile('a')!.querySelector('[inert]')).not.toBeNull();
    act(() => store.current.setEditing(false));
    expect(tile('a')!.querySelector('[inert]')).toBeNull();
  });
});

describe('the edit mode', () => {
  const hold = (element: Element, pointerType = 'mouse') => {
    fireEvent.pointerDown(element, { button: 0, clientX: 5, clientY: 5, pointerType });
    act(() => jest.advanceTimersByTime(450));
  };

  it('starts with a long press, and not with a short one or one that moves', () => {
    const onEditingChange = jest.fn();
    const { tile, store } = setup({ onEditingChange });
    fireEvent.pointerDown(tile('a')!, { button: 0, clientX: 5, clientY: 5 });
    act(() => jest.advanceTimersByTime(200));
    fireEvent.pointerUp(window);
    act(() => jest.advanceTimersByTime(400));
    expect(store.current.editing).toBe(false);

    fireEvent.pointerDown(tile('a')!, { button: 0, clientX: 5, clientY: 5 });
    fireEvent.pointerMove(window, { clientX: 40, clientY: 5 });
    act(() => jest.advanceTimersByTime(450));
    expect(store.current.editing).toBe(false);
    fireEvent.pointerUp(window);

    hold(tile('a')!);
    expect(store.current.editing).toBe(true);
    expect(onEditingChange).toHaveBeenCalledTimes(1);
  });

  it('leaves a press on a control, or where the app says so, to the widget', () => {
    const { container, store } = setup(
      {},
      {
        children: (
          <WidgetGrid.Item id="a">
            <button type="button">Press</button>
            <div data-no-long-press>Map</div>
          </WidgetGrid.Item>
        ),
      }
    );
    hold(container.querySelector('[data-widget-grid-item] button')!);
    hold(container.querySelector('[data-no-long-press]')!);
    expect(store.current.editing).toBe(false);
  });

  it('does not start by itself with longPress off, or when it is locked', () => {
    for (const [options, props] of [
      [{}, { longPress: false }],
      [{ editing: false }, {}],
    ] as const) {
      const { tile, store, queryByRole, unmount } = setup(options, props);
      hold(tile('a')!);
      expect(store.current.editing).toBe(false);
      expect(queryByRole('button', { name: 'Edit widgets' })).toBeNull();
      unmount();
    }
  });

  it('ends with a click on an empty part of the page, not on a control', () => {
    const { edit, store, container, tile } = setup();
    const button = document.body.appendChild(document.createElement('button'));
    edit();
    fireEvent.click(button);
    fireEvent.click(tile('a')!);
    fireEvent.click(container.querySelector('ul')!);
    expect(store.current.editing).toBe(true);
    fireEvent.click(document.body);
    expect(store.current.editing).toBe(false);
    button.remove();
  });

  it('stays with closeOnClickOutside off', () => {
    const { edit, store } = setup({}, { closeOnClickOutside: false });
    edit();
    fireEvent.click(document.body);
    expect(store.current.editing).toBe(true);
  });

  it('is the app that decides when it is controlled', () => {
    const onEditingChange = jest.fn();
    const { tile, store, update } = setup({ editing: false, onEditingChange });
    hold(tile('a')!);
    expect(onEditingChange).toHaveBeenCalledWith(true);
    expect(store.current.editing).toBe(false);
    update({ editing: true, onEditingChange });
    expect(store.current.editing).toBe(true);
  });
});

describe('a corner pulled to the edge of the screen', () => {
  const SCREEN = 390;
  const GRID = { left: 24, width: 342 };
  const COLUMN = GRID.width / 2;

  /**
   * A phone with two columns and `b` in the second one. The page is as wide as what is drawn in it
   * and scrolls that far, which is how the tile and the page used to run after each other.
   */
  function phone(limits = {}) {
    let scrolled = 0;
    const page = document.documentElement;
    const cells = () => {
      const layout = [...document.querySelectorAll<HTMLElement>('[data-widget-grid-item]')]
        .map(({ dataset, style }) => ({
          id: dataset.widgetGridItem!,
          order: Number(style.getPropertyValue('--widget-grid-order')),
          w: Number(style.getPropertyValue('--widget-grid-w')),
          h: Number(style.getPropertyValue('--widget-grid-h')),
        }))
        .sort((one, other) => one.order - other.order);
      return pack(layout, 2);
    };
    const drawn = () =>
      [...document.querySelectorAll<HTMLElement>('[data-widget-grid-item]')].map((item) => {
        const { x, w } = cells().get(item.dataset.widgetGridItem!)!;
        const { transform, width } = (item.firstElementChild as HTMLElement).style;
        const moved = Number(/translate3d\(([-\d.e]+)px/.exec(transform)?.[1] ?? 0);
        return GRID.left + x * COLUMN + moved + (parseFloat(width) || w * COLUMN);
      });
    const widest = () => Math.max(SCREEN, ...drawn());
    const rect = (left: number, top: number, width: number, height: number) =>
      ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;

    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element
    ) {
      const from = GRID.left - scrolled;
      const cell = cells().get((this as HTMLElement).dataset.widgetGridItem ?? '');
      if (!cell) return rect(from, 0, GRID.width, 400);
      return rect(from + cell.x * COLUMN, cell.y * 100, cell.w * COLUMN, cell.h * 100);
    });
    jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(GRID.width);
    jest.spyOn(page, 'clientWidth', 'get').mockReturnValue(SCREEN);
    jest.spyOn(page, 'scrollWidth', 'get').mockImplementation(widest);
    jest.spyOn(page, 'scrollLeft', 'get').mockImplementation(() => scrolled);
    page.scrollBy = (({ left }: ScrollToOptions) => {
      scrolled = Math.min(Math.max(0, scrolled + left!), widest() - SCREEN);
    }) as typeof page.scrollBy;
    Object.defineProperty(document, 'scrollingElement', { value: page, configurable: true });
    Object.defineProperty(window, 'innerWidth', { value: SCREEN, configurable: true });

    const onLayoutChange = jest.fn();
    const view = setup(
      {
        defaultLayout: [
          { id: 'a', w: 1, h: 2 },
          { id: 'b', w: 1, h: 1 },
        ],
        onLayoutChange,
      },
      {
        cols: 2,
        children: [
          <WidgetGrid.Item key="a" id="a" label="Alpha" />,
          <WidgetGrid.Item key="b" id="b" label="Beta" {...limits} />,
        ],
      }
    );
    view.edit();
    const corner = view.tile('b')!.querySelector('[data-widget-grid-resize]')!;
    const at = { clientX: GRID.left + GRID.width - 12, clientY: 90, pointerType: 'touch' };
    /** What the grid and the page are, frame after frame, with the finger there. */
    const pull = (clientX: number, frames = 60) => {
      fireEvent.pointerMove(window, { ...at, clientX });
      return Array.from({ length: frames }, () => {
        act(() => jest.advanceTimersByTime(16));
        return `${view.tile('b')!.style.getPropertyValue('--widget-grid-w')} columns, scrolled ${scrolled}, ${widest()} wide`;
      }).filter((frame, index, all) => frame !== all[index - 1]);
    };
    fireEvent.pointerDown(corner, { ...at, button: 0 });
    return { ...view, onLayoutChange, pull, start: at.clientX };
  }

  const { innerWidth } = window;
  afterEach(() => {
    // The click after a drag is dropped for a moment, and the next test has clicks of its own.
    fireEvent.pointerUp(window);
    act(() => jest.runAllTimers());
    Reflect.deleteProperty(document, 'scrollingElement');
    Reflect.deleteProperty(document.documentElement, 'scrollBy');
    Object.defineProperty(window, 'innerWidth', { value: innerWidth, configurable: true });
  });

  it('takes one more column, and the page does not go after it', () => {
    const { pull, size, onLayoutChange } = phone();
    expect(pull(SCREEN - 30)).toEqual(['1 columns, scrolled 0, 390 wide']);
    expect(pull(SCREEN - 4)).toEqual(['2 columns, scrolled 0, 390 wide']);
    fireEvent.pointerUp(window, { clientX: SCREEN - 4, clientY: 90 });
    expect(size('b')).toBe('2x1');
    expect(onLayoutChange).toHaveBeenCalledTimes(1);
  });

  it('gives the column back away from the edge, and not at the first tremble', () => {
    const { pull, start, size, onLayoutChange } = phone();
    pull(SCREEN - 4);
    expect(pull(SCREEN - 14)).toEqual(['2 columns, scrolled 0, 390 wide']);
    expect(pull(start)).toEqual(['1 columns, scrolled 0, 390 wide']);
    fireEvent.pointerUp(window, { clientX: start, clientY: 90 });
    expect(size('b')).toBe('1x1');
    expect(onLayoutChange).not.toHaveBeenCalled();
  });

  it('keeps the limit of the tile', () => {
    const { pull } = phone({ maxW: 1 });
    expect(pull(SCREEN - 4)).toEqual(['1 columns, scrolled 0, 390 wide']);
  });
});

describe('the gallery', () => {
  it('has what is not on the grid, and puts it back', () => {
    const { store, getByRole, queryByRole, getByText, order } = setup();
    act(() => store.current.remove('b'));
    expect(getByRole('button', { name: 'Add Beta, 1 by 1' })).toBeInTheDocument();
    fireEvent.click(getByRole('button', { name: 'Add Delta, 2 by 2' }), { detail: 1 });
    expect(order()).toBe('acd');
    expect(queryByRole('button', { name: /^Add Delta/ })).toBeNull();
    fireEvent.click(getByRole('button', { name: /^Add Beta/ }), { detail: 1 });
    expect(getByText('Everything is on the grid')).toBeInTheDocument();
  });

  it('draws the widgets in every gallery of the store', () => {
    let store!: WidgetGridStore;
    let setBoth!: (both: boolean) => void;
    function App() {
      store = useWidgetGrid({ defaultLayout: [] });
      const [both, set] = useState(true);
      setBoth = set;
      return (
        <>
          <WidgetGrid store={store}>
            <WidgetGrid.Item id="a">Inside a</WidgetGrid.Item>
          </WidgetGrid>
          <WidgetGrid.Gallery store={store} />
          {both && <WidgetGrid.Gallery store={store} orientation="vertical" />}
        </>
      );
    }
    const { queryAllByText } = testingRender(<App />, {
      wrapper: ({ children }) => <MantineProvider>{children}</MantineProvider>,
    });
    expect(queryAllByText('Inside a')).toHaveLength(2);
    act(() => setBoth(false));
    expect(queryAllByText('Inside a')).toHaveLength(1);
    act(() => store.add('a'));
    expect(queryAllByText('Inside a')).toHaveLength(1);
  });

  it('adds one widget with a double click, not the next one too', () => {
    const { store, getByRole, order } = setup();
    act(() => store.current.remove('b'));
    fireEvent.click(getByRole('button', { name: /^Add Beta/ }), { detail: 1 });
    fireEvent.click(getByRole('button', { name: /^Add Delta/ }), { detail: 2 });
    expect(order()).toBe('acb');
  });

  it('shows the widget itself', () => {
    const { container } = setup(
      {},
      {
        children: [
          <WidgetGrid.Item key="a" id="a" />,
          <WidgetGrid.Item key="z" id="z" label="Zeta">
            Inside Zeta
          </WidgetGrid.Item>,
        ],
      }
    );
    expect(container.querySelector('ul')).toHaveTextContent('Inside Zeta');
    expect(container.querySelector('[data-widget-grid]')).not.toHaveTextContent('Inside Zeta');
  });

  it('is exported on its own, for a page of server components', () => {
    expect(WidgetGrid.Item).toBe(WidgetGridItem);
    expect(WidgetGrid.Gallery).toBe(WidgetGridGallery);
  });
});

describe('the props', () => {
  it('say how many columns, how tall and how far apart for each width', () => {
    const { container } = setup(
      {},
      {
        cols: { base: 1, sm: 3, '900px': 5 },
        rowHeight: 'square',
        gap: { base: 'xs', '900px': 20 },
      }
    );
    const css = [...container.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    expect(css).toContain('--widget-grid-cols:1');
    expect(css).toMatch(/min-width: 48em\)[^}]*--widget-grid-cols:3/);
    expect(css).toMatch(/min-width: 900px\)[^}]*--widget-grid-cols:5/);
    expect(css).toContain('--widget-grid-row-height:var(--_column)');
    expect(css).toContain('--widget-grid-gap:var(--mantine-spacing-xs)');
  });

  it('go to the root, and a name to the grid', () => {
    const ref = createRef<HTMLDivElement>();
    const { getByRole, container } = setup(
      {},
      { ref, id: 'mine', 'aria-label': 'My board', variant: 'bare', radius: 'xl', color: 'teal' }
    );
    expect(ref.current).toHaveAttribute('id', 'mine');
    expect(ref.current).toHaveAttribute('data-variant', 'bare');
    expect(ref.current!.style.getPropertyValue('--widget-grid-radius')).toBe(
      'var(--mantine-radius-xl)'
    );
    expect(getByRole('group', { name: 'My board' })).toBe(
      container.querySelector('[data-widget-grid]')
    );
  });

  it('change the words', () => {
    const { store, said, getByRole } = setup(
      {},
      { labels: { removed: (label) => `${label} rimosso.`, gallery: 'Galleria' } }
    );
    expect(getByRole('list', { name: 'Galleria' })).toBeInTheDocument();
    act(() => store.current.remove('a'));
    expect(said()).toBe('Alpha rimosso.');
  });
});

describe('the page', () => {
  const page = (
    <MantineProvider>
      <WidgetGrid defaultLayout={[LAYOUT[1], LAYOUT[0]]}>
        <WidgetGrid.Item id="a" label="Alpha">
          First
        </WidgetGrid.Item>
        <WidgetGrid.Item id="b" label="Beta">
          Second
        </WidgetGrid.Item>
      </WidgetGrid>
    </MantineProvider>
  );

  it('has its own words in the HTML of the server', () => {
    function App() {
      const store = useWidgetGrid();
      return (
        <MantineProvider>
          <WidgetGrid store={store} labels={{ gallery: 'Galleria' }} />
          <WidgetGrid.Gallery store={store} />
        </MantineProvider>
      );
    }
    const html = renderToString(<App />);
    expect(html).toContain('aria-label="Galleria"');
  });

  it('has the widgets in their places before any script, and wakes up without a warning', () => {
    const html = renderToString(page);
    expect(html.indexOf('Second')).toBeLessThan(html.indexOf('First'));
    expect(html).not.toContain('inert');
    expect(html).toContain('--widget-grid-order:1');

    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = html;
    const recovered = jest.fn();
    act(() => {
      hydrateRoot(host, page, { onRecoverableError: recovered });
    });
    expect(recovered).not.toHaveBeenCalled();
    host.remove();
  });

  it('has no accessibility violation at rest and in the edit mode', async () => {
    jest.useRealTimers();
    const { container, edit } = setup();
    expect((await axe(container)).violations).toEqual([]);
    edit();
    expect((await axe(container)).violations).toEqual([]);
  });
});
