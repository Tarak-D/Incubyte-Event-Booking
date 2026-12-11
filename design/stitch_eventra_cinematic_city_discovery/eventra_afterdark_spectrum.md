---
name: "EVENTRA — Afterdark Spectrum"
description: "Cinematic afterdark design system for Eventra, blending editorial serif typography, interactive dark cartography, and high-contrast nocturnal surfaces."
---

## Overview

Eventra is a premium event discovery and ticket booking platform that makes finding a concert, exhibition, or conference feel like discovering a new place. The **Afterdark Spectrum** design system pairs deep nocturnal blues (`Obsidian` and `Deep Blue`) with sharp `Electric Blue` interactive states, `Signal Red` geographical accents, `Ember Orange` atmospheric highlights, and warm `Soft White` editorial surfaces.

- **Brand Personality:** Cinematic, Explorative, Premium, Contemporary, Artistic, Energetic, Sophisticated.
- **Design Style:** Editorial Cartography & Cinematic Minimalism — generous negative space, crisp 1px hairlines, intentional italic serif emphasis, and atmospheric full-bleed photography.
- **Do's and Don'ts:**
  - **Do** use the dark `Obsidian` (`#10131D`) and `Deep Blue` (`#192B50`) palette as the dominant identity.
  - **Do** pair `DM Serif Display` (with intentional italic emphasis) for editorial headlines, `Inter` for interface clarity, and `JetBrains Mono` for uppercase metadata, coordinates, and event codes.
  - **Do** use crisp 1px hairline borders (`outline-variant`) and tonal surface shifts instead of heavy drop shadows or rounded pill clutter.
  - **Don't** use beige/cream backgrounds, terracotta, green accents, purple gradients, rainbow gradients, or generic blue-and-white SaaS card grids.
  - **Don't** use `backdrop-blur` glassmorphism cards over the hero; use clean dark scrims and fine typographic overlays.

## Colors

The palette is anchored by Eventra's six core **Afterdark Spectrum** brand colors, extended with neutral tonal steps for layered dark surfaces and accessible text contrast.

- **Obsidian (`#10131D`):** Primary background canvas.
- **Deep Blue (`#192B50`):** Secondary backgrounds, atlas panels, and elevated containers.
- **Electric Blue (`#315BDB`):** Interactive highlights, active map markers, and primary actions.
- **Signal Red (`#F04438`):** Urgent seat alerts, active hotspot pings, and destructive/error states.
- **Ember Orange (`#FF713D`):** Cinematic gradients and featured event highlights.
- **Soft White (`#F2F0EB`):** Primary editorial text and selected high-contrast content surfaces.

```yaml
colors:
  obsidian: "#10131D"
  deep-blue: "#192B50"
  electric-blue: "#315BDB"
  signal-red: "#F04438"
  ember-orange: "#FF713D"
  soft-white: "#F2F0EB"
  surface: "#10131D"
  surface-container-low: "#181B26"
  surface-container: "#192B50"
  surface-container-high: "#1E2F55"
  surface-container-highest: "#2D303B"
  on-surface: "#F2F0EB"
  on-surface-variant: "#A9AAB8"
  primary: "#315BDB"
  on-primary: "#FFFFFF"
  primary-container: "#002780"
  on-primary-container: "#DCE1FF"
  secondary: "#192B50"
  on-secondary: "#F2F0EB"
  accent: "#FF713D"
  on-accent: "#10131D"
  error: "#F04438"
  on-error: "#10131D"
  outline: "#444652"
  outline-variant: "#2D303B"
```

## Typography

A deliberate three-voice typographic hierarchy: **DM Serif Display** for oversized editorial headlines and intentional italic accents, **Inter** for clean UI controls and readable descriptions, and **JetBrains Mono** for uppercase metadata, event codes, prices, and geographical coordinates.

```yaml
typography:
  display-xl:
    fontFamily: "DM Serif Display"
    fontSize: 88px
    fontWeight: 400
    lineHeight: 92px
    letterSpacing: -1.5px
  display-xl-mobile:
    fontFamily: "DM Serif Display"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: -0.5px
  display-lg:
    fontFamily: "DM Serif Display"
    fontSize: 56px
    fontWeight: 400
    lineHeight: 62px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "DM Serif Display"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "DM Serif Display"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 44px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "DM Serif Display"
    fontSize: 26px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "DM Serif Display"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 30px
    letterSpacing: -0.25px
  title-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.96px
  label-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 1.1px
```

## Layout & Spacing

Desktop layouts use a **12-column Fixed-Max-Width Grid** (`1280px` max container) with generous `32px` gutters and `96px` vertical section rhythm. Mobile (`390px`) and tablet (`768px`) collapse asymmetric two-column splits into stacked single-column compositions while preserving horizontal scrollable category strips. All spacing adheres to a `4px` / `8px` modular grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section-sm: 48px
  section-lg: 96px
  page-margin: 32px
```

## Elevation & Depth

Depth is achieved through **Tonal Layering** and **Crisp 1px Hairline Outlines** (`outline-variant` `#2D303B` and `outline` `#444652`), never heavy drop shadows or frosted-glass blur boxes. Stepping from `surface` (`#10131D`) to `surface-container-low` (`#181B26`) and `surface-container` (`#192B50`) establishes clear architectural hierarchy across map overlays, editorial cards, and operational tables.

## Shapes

Sharp, architectural geometry with restrained corner radii. Buttons, inputs, and editorial containers use crisp `2px`–`4px` corners (`sm` / `DEFAULT`), while interactive map markers and status dots use `full` (`9999px`). Avoid overly soft pill-shaped filter chips.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Motion is balanced, cinematic, and deliberate. Hero imagery reveals slowly, hotspot indicators pulse gently, and interactive states respond crisply within `150ms`. All animations respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and `color`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 450ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  hero-reveal:
    duration: 900ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Evocative, observant, and concise. Speaks like a well-traveled culture editor—never salesy or generic ("Find your somewhere", "A living guide to the things worth showing up for").
- **Capitalisation:** Sentence case for editorial headlines, descriptions, and actions; uppercase `JetBrains Mono` for metadata tags, district labels, event codes (`EVT-2026-041`), and navigation indices (`01`, `02`).
- **Button Labels:** Action-oriented verb phrases (`Explore Event`, `Book Tickets`, `View Atlas`, `Cancel Booking`).
- **Numbers & Dates:** Tabular numerals (`tabular-nums`) for all prices (`$85.00`), seat counts (`14 seats left`), and timestamps (`SAT 18 OCT · 20:00`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
