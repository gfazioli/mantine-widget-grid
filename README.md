# Mantine Widget Grid

<img alt="Mantine Widget Grid" src="https://mantine-extensions.vercel.app/images/mantine-widget-grid.jpeg" />

<div align="center">

  [![NPM version](https://img.shields.io/npm/v/%40gfazioli%2Fmantine-widget-grid?style=for-the-badge)](https://www.npmjs.com/package/@gfazioli/mantine-widget-grid)
  [![NPM Downloads](https://img.shields.io/npm/dm/%40gfazioli%2Fmantine-widget-grid?style=for-the-badge)](https://www.npmjs.com/package/@gfazioli/mantine-widget-grid)
  [![NPM Downloads](https://img.shields.io/npm/dy/%40gfazioli%2Fmantine-widget-grid?style=for-the-badge&label=%20&color=f90)](https://www.npmjs.com/package/@gfazioli/mantine-widget-grid)
  ![NPM License](https://img.shields.io/npm/l/%40gfazioli%2Fmantine-widget-grid?style=for-the-badge)

---

[<kbd> <br/> ❤️ If this component has been useful to you or your team, please consider becoming a sponsor <br/> </kbd>](https://github.com/sponsors/gfazioli?o=esc)  

</div>

<div align="center">
  <p><img src="https://raw.githubusercontent.com/gfazioli/gfazioli/master/glancecard/mantine-widget-grid.svg" width="880" alt="mantine-widget-grid at a glance, refreshed daily: commits, releases, stars, issues and pull requests, a year of commit activity, the weekly rhythm, languages, latest commits and releases, contributors" /><br>
  <sub>Made with <a href="https://github.com/gfazioli/glancecard">glancecard</a> · refreshed daily</sub></p>
</div>

## Overview

This component is created on top of the [Mantine](https://mantine.dev/) library.
It requires **Mantine 9.x** and **React 19**.

[Mantine Widget Grid](https://gfazioli.github.io/mantine-widget-grid/) is a dashboard that its users arrange, the way they arrange the widgets of a phone: hold a tile until they all jiggle, drag it and the others make room, pull a corner to resize it, remove it, and take it back from the gallery. The layout is a short array in order, ready to save.

> [!note]
>
> → [Demo and Documentation](https://gfazioli.github.io/mantine-widget-grid/) → [More Mantine Components](https://mantine-extensions.vercel.app/)

## Features

- 👆 **Long press to edit**: hold any tile, or start the edit mode from your own button
- 🧲 **Always packed**: the others make room as you drag, and a later tile that fits a gap fills it by itself
- 📐 **Resize from the corner**, in whole cells, with a minimum and a maximum for each widget
- 🗂️ **A gallery** with the widgets that are not on the grid, drawn for real: drag one in, drag one out
- 💾 **A layout that is easy to save**: `{ id, w, h }[]`, and one call for every finished change
- ↩️ **Undo, redo and reset**, by keyboard and from your own toolbar
- 📱 **Responsive by container**: 2, 4 or 6 columns from the width of the grid, one order for all of them or a layout apart for the phone
- ⚡ **No layout shift**: it is a CSS grid, so a server that knows the layout renders every tile where it will be
- 🪟 **Nothing in the way**: the tile in your hand is over scrolling parents, drawers and modals
- ⌨️ **All by keyboard, and all by tap**: no step needs a drag
- ♿ **Accessible**: every step is said to a screen reader, in your language
- 🐢 **Reduced motion**: no jiggle and no springs, and a calm version for everyone with `jiggle={false}`
- 🧩 **Styles API** and **TypeScript** support, like every Mantine component

## Video tutorial

[![Build a dashboard your users can arrange | Mantine Extensions Tutorial 35](https://i.ytimg.com/vi/Odkrhheb3VQ/maxresdefault.jpg)](https://www.youtube.com/watch?v=Odkrhheb3VQ)

**Build a dashboard your users can arrange** (2:31): install Widget Grid, put four widgets on a grid and hold one to rearrange them, drag a tile and pull its corner, save the layout from onLayoutChange, add your own Edit and Undo buttons with useWidgetGrid and a gallery for the widgets that are not on the grid, then see the same order in two columns and move a tile with the keyboard. More in the [Mantine Extensions Tutorials](https://www.youtube.com/playlist?list=PLdYqZHmBU1Bk) playlist.

## Installation

```sh
npm install @gfazioli/mantine-widget-grid
```
or 

```sh
yarn add @gfazioli/mantine-widget-grid
```

After installation import package styles at the root of your application:

```tsx
import '@gfazioli/mantine-widget-grid/styles.css';
```

## Usage

```tsx
import { WidgetGrid } from '@gfazioli/mantine-widget-grid';

function Demo() {
  return (
    <WidgetGrid>
      <WidgetGrid.Item id="orders" label="Orders" w={3} h={2} minW={2}>
        <Orders />
      </WidgetGrid.Item>
      <WidgetGrid.Item id="weather" label="Weather">
        <Weather />
      </WidgetGrid.Item>
    </WidgetGrid>
  );
}
```

With `useWidgetGrid` you save the layout, and get what a toolbar and a gallery need:

```tsx
import { useWidgetGrid, WidgetGrid } from '@gfazioli/mantine-widget-grid';

function Demo({ layout, saveLayout }) {
  const grid = useWidgetGrid({ layout, onLayoutChange: saveLayout });

  return (
    <>
      <button onClick={grid.toggleEditing}>{grid.editing ? 'Done' : 'Edit'}</button>

      <WidgetGrid store={grid}>
        <WidgetGrid.Item id="orders" label="Orders" w={3} h={2} minW={2}>
          <Orders />
        </WidgetGrid.Item>
        <WidgetGrid.Item id="weather" label="Weather">
          <Weather />
        </WidgetGrid.Item>
      </WidgetGrid>

      {grid.editing && <WidgetGrid.Gallery store={grid} />}
    </>
  );
}
```

## Sponsor

<div align="center">

[<kbd> <br/> ❤️ If this component has been useful to you or your team, please consider becoming a sponsor <br/> </kbd>](https://github.com/sponsors/gfazioli?o=esc)

</div>

Your support helps me:

- Keep the project actively maintained with timely bug fixes and security updates	
- Add new features, improve performance, and refine the developer experience	
- Expand test coverage and documentation for smoother adoption	
- Ensure long‑term sustainability without relying on ad hoc free time	
- Prioritize community requests and roadmap items that matter most

Open source thrives when those who benefit can give back—even a small monthly contribution makes a real difference. Sponsorships help cover maintenance time, infrastructure, and the countless invisible tasks that keep a project healthy.

Your help truly matters.

💚 [Become a sponsor](https://github.com/sponsors/gfazioli?o=esc) today and help me keep this project reliable, up‑to‑date, and growing for everyone.
