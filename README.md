# Oybek Karimjonov — Interactive Fantasy Portfolio

### Explore. Discover. Experience.

An immersive, walkable 3D portfolio built with **Three.js**, transforming a traditional developer portfolio into an interactive fantasy world.

Instead of navigating conventional pages, visitors become explorers. Travel across a mysterious river island, discover an ancient castle, wander through a winter forest, and interact with glowing portals to uncover projects, professional experience, technical skills, résumé and contact information.

**Live Experience:** https://fantasy-portfolio-bay.vercel.app/

---

## Overview

The portfolio is designed as a low-poly 3D environment where exploration replaces traditional navigation.

The world combines stylized landscapes, animated 3D objects, atmospheric lighting and spatial audio to create a distinctive digital experience.

Every environment serves as part of the portfolio, connecting interactive exploration with professional information.

## Features

- **Walkable 3D World** — Freely explore an interconnected fantasy environment.
- **Multiple Environments** — Discover a river island, an atmospheric castle and a winter forest.
- **Interactive Portals** — Access portfolio sections through glowing interactive objects.
- **Character Movement** — Walk, run and jump throughout the environment.
- **Dynamic Lighting** — Switch between day and night atmospheres.
- **Spatial Audio** — Environmental sound designed to enhance immersion.
- **Animated 3D Models** — Bring the environment to life with animated objects.
- **Interactive Navigation** — Keyboard, mouse and touch controls.
- **Dedicated Portfolio Sections** — Explore projects, experience, skills, résumé and contact information.
- **Lightweight Résumé Access** — A separate entry point for visitors who prefer a faster, more direct experience.

## Technology Stack

| Technology | Purpose |
|---|---|
| Three.js | Real-time 3D rendering |
| JavaScript (ES Modules) | Interactive world and application logic |
| HTML5 | Application structure |
| CSS3 | Interface and visual styling |
| Web Audio API | Environmental audio |
| Vercel | Live deployment |

## Getting Started

### Requirements

- Node.js
- A modern WebGL-compatible browser
- Internet connection for external libraries, fonts and assets

### Run Locally

Clone the repository:

```bash
git clone https://github.com/MrOybek1202/fantasy-portfolio.git
cd fantasy-portfolio
```

Start the local preview server:

```bash
node scripts/preview-server.cjs
```

Open the local address printed by the server. The default preview port is `8774`.

Alternatively, use Python:

```bash
python -m http.server 8000
```

Then visit:

```text
http://localhost:8000
```

**Note:** The experience must be served over HTTP or HTTPS. Opening `index.html` directly through `file://` may prevent 3D assets from loading correctly.

## Controls

| Input | Action |
|---|---|
| W / A / S / D | Move |
| Arrow Keys | Move |
| Shift | Run |
| Space | Jump |
| Mouse Drag | Rotate camera view |
| E | Interact with nearby portals |
| Click Glowing Orb | Open a portfolio section |
| Night Mode | Toggle the world lighting |

Touch controls are also supported on compatible mobile devices.

## Project Structure

```text
.
├── index.html
├── quick.html
├── combined-world.js
├── pages/
├── assets/
└── scripts/
    └── preview-server.cjs
```

- **index.html** — Main entry point and interactive 3D world.
- **quick.html** — Lightweight résumé entry point.
- **combined-world.js** — Core world implementation and supporting functionality.
- **pages/** — Portfolio sections and 3D model viewers.
- **assets/** — 3D models, audio, images and résumé materials.
- **scripts/** — Local development and preview utilities.

## Live Demo

Experience the interactive portfolio:

**https://fantasy-portfolio-bay.vercel.app/**

The live version is hosted on Vercel.

## Credits & Technologies

- Three.js — Real-time 3D graphics.
- jsDelivr — External library delivery.
- Google Fonts — Typography.
- Vercel — Hosting and deployment.

Third-party assets and libraries remain subject to their respective licenses.

---

## Project Information

**Creator:** Oybek Karimjonov  
**Project:** Interactive Fantasy Portfolio  
**Category:** 3D Web Experience / Personal Portfolio  
**Rendering Engine:** Three.js  
**Platform:** Web  
**Deployment:** Vercel  
**Live Website:** https://fantasy-portfolio-bay.vercel.app/

*An alternative way to experience a developer's work — not through pages, but through exploration.*
