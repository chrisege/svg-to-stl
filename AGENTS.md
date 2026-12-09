# Working on Relief Studio

Relief Studio is a client-side React and TypeScript app built with Vite. Use Bun for dependency management and tests. Update `bun.lock` when dependencies change.

## Source layout

- `src/App.tsx` mounts the editor. `src/editor/` composes the workspace, inspector, and file actions, and coordinates mesh generation.
- `src/canvas/` renders the interactive 2D layout and the orbitable 3D preview.
- `src/document/` owns SVG import, plate and placement settings, and physical units.
- `src/geometry/` samples artwork, builds watertight meshes in a worker, and encodes binary STL.
- `src/components/ui/` contains shared shadcn/ui primitives. The theme and workspace styles live in `src/styles.css`.

Put each app component in its own file. Keep unit and integration tests in a `tests/` folder near the feature they cover. Put shared test setup in `src/tests/` when needed.

## Documentation blocks

Add a leading `/** @file … */` JSDoc block to TypeScript modules, including tests and fixtures. Use native comment syntax in other authored source files. Document exported contracts and tricky logic where units, coordinate systems, invariants, compatibility, or side effects matter. Update the documentation when those details change.

## Behavior to preserve

- Keep physical dimensions and STL coordinates in millimeters. Switching display units must preserve the geometry.
- Keep placement, mirror, inversion, and border behavior consistent across 2D, 3D, and export. The 3D preview and STL share the same mesh. Export the current mesh only after its settings have been applied.
- Keep exported plates watertight with their lowest point at Z=0. Preserve the plate footprint, front relief height, and the depth and orientation of underside lettering.
- Keep SVG import and processing in the browser. Preserve browser-rendered strokes, clipping, and internally referenced shapes. Keep the editor usable if browser storage is unavailable.

## Verification

Run `bun run test:coverage` and `bun run build` for code changes. Add focused regression tests for changed behavior. Test geometry and serialization directly, including physical dimensions, edge connectivity, and winding where relevant. Use Happy DOM and React Testing Library for component suites as needed. Verify SVG rendering, pointer interactions, browser layout, and 3D behavior in a real browser when a change depends on them.

## README and changelog

Keep the README focused on users and contributors. Explain how to run the app, use its main workflow, verify changes, and publish it. Update the relevant instructions when behavior or commands change.

Prepend one entry to `CHANGELOG.md` in each commit, including documentation and refactor commits. Describe what changed in one or two sentences.
