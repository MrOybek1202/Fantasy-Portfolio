# Oybek Karimjonov — Interactive Fantasy Portfolio

A walkable, low-poly 3D portfolio built with Three.js. Visitors can explore a river island, a castle, and a winter forest, then open pages for projects, experience, skills, résumé, and contact information. The experience includes keyboard and touch controls, day/night lighting, spatial audio, and animated 3D models.

## Run locally

Serve this folder over HTTP (3D assets do not load reliably from ile://):

`sh
node scripts/preview-server.cjs
`

Then open the local address printed by the server (the project preview uses port 8774). Alternatively, run python -m http.server 8000 and open http://localhost:8000.

## Controls

- **WASD / arrow keys:** move
- **Shift:** run
- **Space:** jump
- **Drag:** rotate the view
- **E / click a glowing orb:** open a portfolio section
- **Night mode:** toggle from the world navigation

## Project layout

- index.html — start screen and 3D world
- quick.html — lightweight résumé entry
- combined-world.js and supporting modules — world, movement, collisions, lighting, sound, and navigation
- pages/ — portfolio sections and model viewers
- ssets/ — 3D models, audio, images, and résumé materials
- scripts/ — local preview server

Three.js is loaded from jsDelivr and the display font from Google Fonts, so an internet connection is needed when first opening the site.
