import {
  clampSize,
  indexTowards,
  landings,
  moveTo,
  nearestIndex,
  neighbour,
  pack,
  sameLayout,
  tileSize,
  type Metrics,
} from './layout';

const tiles = (...sizes: [string, number, number][]) => sizes.map(([id, w, h]) => ({ id, w, h }));
const places = (layout: ReturnType<typeof tiles>, cols: number) =>
  [...pack(layout, cols)].map(([id, { x, y }]) => `${id}${x}${y}`).join(' ');

describe('pack', () => {
  it('puts each tile in the first place it fits, as a dense CSS grid', () => {
    expect(places(tiles(['a', 2, 1], ['b', 2, 2], ['c', 1, 1]), 3)).toBe('a00 b01 c20');
  });

  it('fills a hole left behind by a big tile', () => {
    expect(places(tiles(['a', 1, 1], ['b', 3, 1], ['c', 2, 1]), 3)).toBe('a00 b01 c10');
  });

  it('gives a tile no more columns than there are', () => {
    const cell = pack(tiles(['a', 6, 2]), 2).get('a')!;
    expect(cell).toMatchObject({ x: 0, y: 0, w: 2, h: 2 });
  });
});

describe('landings', () => {
  it('says where a tile would be at every index, as packing each layout would', () => {
    const sizes = [1, 2, 1, 3, 1, 1, 2, 4, 1, 2];
    const layout = sizes.map((w, i) => ({ id: `${i}`, w, h: sizes[(i * 7 + 3) % 10] % 3 || 1 }));
    for (const cols of [2, 4, 6]) {
      layout.forEach(({ id }) => {
        const each = layout.map((_, index) => pack(moveTo(layout, id, index), cols).get(id));
        expect(landings(layout, id, cols)).toEqual(each);
      });
    }
  });
});

describe('moveTo', () => {
  const layout = tiles(['a', 1, 1], ['b', 1, 1], ['c', 1, 1]);
  const order = (index: number, id = 'a') =>
    moveTo(layout, id, index)
      .map((item) => item.id)
      .join('');

  it('moves a tile, and keeps an index past the ends inside them', () => {
    expect([order(0), order(1), order(2), order(Infinity), order(-3, 'c')]).toEqual([
      'abc',
      'bac',
      'bca',
      'bca',
      'cab',
    ]);
  });

  it('leaves the layout as it is for a tile that is not in it', () => {
    expect(moveTo(layout, 'z', 0)).toBe(layout);
  });
});

describe('nearestIndex', () => {
  const metrics: Metrics = {
    cols: 3,
    width: 320,
    colGap: 10,
    rowGap: 10,
    colWidth: 100,
    rowHeight: 100,
    rtl: false,
  };
  const layout = tiles(['a', 1, 1], ['b', 1, 1], ['c', 1, 1], ['d', 1, 1]);
  const at = (left: number, top: number, from = metrics) =>
    nearestIndex(layout, 'a', { left, top }, from);

  it('takes the place nearest to the tile in hand', () => {
    expect([at(5, 5), at(112, 3), at(225, -4), at(10, 108)]).toEqual([0, 1, 2, 3]);
  });

  it('holds on to the place it has until another one is clearly nearer', () => {
    expect([at(60, 0), at(72, 0)]).toEqual([0, 1]);
  });

  it('counts from the right in a page that reads from there', () => {
    expect(at(220, 0, { ...metrics, rtl: true })).toBe(0);
    expect(at(0, 0, { ...metrics, rtl: true })).toBe(2);
  });
});

describe('the arrows', () => {
  // a a b
  // a a c
  // d e e
  const layout = tiles(['a', 2, 2], ['b', 1, 1], ['c', 1, 1], ['d', 1, 1], ['e', 2, 1]);

  it('go to the tile on that side', () => {
    expect(neighbour(layout, 'a', 'right', 3)).toBe('b');
    expect(neighbour(layout, 'a', 'down', 3)).toBe('d');
    expect(neighbour(layout, 'e', 'up', 3)).toBe('a');
    expect(neighbour(layout, 'c', 'left', 3)).toBe('a');
  });

  it('go nowhere past the edge', () => {
    expect(neighbour(layout, 'a', 'left', 3)).toBeNull();
    expect(neighbour(layout, 'a', 'up', 3)).toBeNull();
  });

  it('move the tile in hand to the next place on that side', () => {
    const row = tiles(['a', 1, 1], ['b', 1, 1], ['c', 1, 1]);
    expect(indexTowards(row, 'a', 'right', 2)).toBe(1);
    expect(indexTowards(row, 'a', 'down', 2)).toBe(2);
    expect(indexTowards(row, 'a', 'up', 2)).toBe(0);
  });

  it('go on to the next row from the end of one', () => {
    const row = tiles(['a', 1, 1], ['b', 1, 1], ['c', 1, 1]);
    expect(indexTowards(row, 'b', 'right', 2)).toBe(2);
    expect(indexTowards(row, 'c', 'left', 2)).toBe(1);
  });
});

describe('sizes', () => {
  it('keep to the limits of the tile and to the columns there are', () => {
    expect(clampSize({ w: 9, h: 9 }, {}, 4)).toEqual({ w: 4, h: 9 });
    expect(clampSize({ w: 0, h: 0 }, {}, 4)).toEqual({ w: 1, h: 1 });
    expect(clampSize({ w: 1, h: 5 }, { minW: 2, maxH: 3 }, 4)).toEqual({ w: 2, h: 3 });
  });

  it('let the columns win over a minimum that does not fit', () => {
    expect(clampSize({ w: 1, h: 1 }, { minW: 4 }, 2)).toEqual({ w: 2, h: 1 });
  });

  it('count the gaps inside the tile', () => {
    const metrics = { cols: 2, colWidth: 100, colGap: 10, rowHeight: 50, rowGap: 6 } as Metrics;
    expect(tileSize({ w: 3, h: 2 }, metrics)).toEqual({ width: 210, height: 106 });
  });
});

it('compares two layouts by what is in them', () => {
  const layout = tiles(['a', 1, 1], ['b', 2, 1]);
  expect(sameLayout(layout, tiles(['a', 1, 1], ['b', 2, 1]))).toBe(true);
  expect(sameLayout(layout, tiles(['b', 2, 1], ['a', 1, 1]))).toBe(false);
  expect(sameLayout(layout, tiles(['a', 1, 1], ['b', 1, 1]))).toBe(false);
  expect(sameLayout(null, layout)).toBe(false);
});
