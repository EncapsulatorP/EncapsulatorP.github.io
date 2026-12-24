# Geometry in the paper collections

## How a shape opens

This edition separates pure body geometry in `assets/paper-shape-lab.js` from the
WebGL renderer in `assets/paper-map-engine.js` and the reading interface in
`assets/paper-atlas.js`. A shape accepts an opening parameter from zero to one.
Its faces, landmarks and camera bounds can be inspected without opening a browser.
The same body can appear alone in Paper studio or above a sailing chart in
Origami voyages.

The Paper shapes workflow runs on relevant changes and on manual dispatch. It
checks geometry, lifecycle, framing and the links between the visual collection
and the existing research subjects. The workflow does not generate new shapes,
publish its own commits, call an AI service, or measure visitors.

## What the checks measure

For a hinged polyhedron, face lengths and shared edges describe the geometry of the hinges. Overlap area and cut length describe the flat layout. On a surface that changes shape, triangle collapse, sudden jumps and landmark collisions describe different failures. A single score would hide those differences.

Camera bounds describe the visible region during opening. Passing a geometry check alone does not establish that a diagram is legible or that a physical model can fold.

[Shape sources and mathematical scope](shape-lab-sources.md) · [Collection comparison](rendering-experiment.md)
