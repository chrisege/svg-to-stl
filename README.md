# Relief Studio

Relief Studio turns SVG artwork into STL relief printing plates. Arrange the artwork in 2D, inspect both faces in 3D, and export a solid plate for your slicer. Processing runs in the browser.

**[Open Relief Studio](https://chrisege.github.io/svg-to-stl/)**

## Run locally

Install [Bun](https://bun.sh/), then run these commands from the checkout.

```sh
bun install --frozen-lockfile
bun run dev
```

Open the local URL printed by Vite.

## Make a plate

1. Choose **Open SVG** or drop an SVG onto the 2D layout.
2. In **Plate dimensions**, set width, height, base depth, and relief depth. Inches are the default. Switching to millimeters or centimeters preserves the plate size.
3. Drag the artwork, enter offsets, or choose **Fit to plate**. **Mirror for printing** flips the artwork horizontally. **Invert plate** raises the surrounding plate face and leaves the dark artwork recessed.
4. Enable **Raised border** to set its width and inset. The **Back label** starts with the SVG filename and local date. Edit or clear the text, or change its depth and style.
5. Drag the 3D model to orbit, including underneath to check the label. Choose **Export STL** to download the current plate in millimeter coordinates.

Dark SVG marks become raised in the default mode. White and transparent areas stay at base level. Very fine SVG details can be lost during contour sampling.

## Make spot-color separations

The editor starts with the four-ink squares.svg example. Choose a **Printing pass**, select another ink under **Combine with**, then click **Combine into** to move all its artwork to the selected pass. The selected pass keeps its settings.

Use Undo and Redo in the toolbar or Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z. Opening a file starts a fresh history. Dragging snaps to each centerline within six screen pixels. Hold Option/Alt to bypass snapping. Inch fields step by 0.1 with the arrow keys. Back labels accept multiple lines in bold Helvetica or Arial, aligned at the lower left when viewed from behind.

Open a flat-color SVG to detect its paints. Multicolor artwork opens in **Spot separations**. Assign each source swatch to an ink or Paper, then select a printing pass to name the ink, reorder it, adjust proof opacity, or switch from knockout to overprint. Spread into a neighboring ink to trap their shared edge. Each pass has independent border width, inset, and editable back text. **Mirror for printing** defaults to on.

The **Print proof** shows the paper side. Hide or solo inks and use the horizontal registration offset to inspect seams. In the preview menu, **3D plate** shows the selected physical plate and **All plates** arranges every pass in printing order in one orbitable grid, with relief faces colored by ink. **Export plates (.zip)** downloads one numbered STL per assigned ink with a common plate origin. Gradients, raster images and stylesheet-driven artwork require conversion to flat SVG paints. The proof approximates the appearance of real inks.

## Save and reopen a project

Choose **Save project** to download a `.relief.json` file with the original SVG, layout, plate settings, display units, and back label. Choose **Open project** to restore it without needing the original SVG file. Saved labels retain their text and date when reopened.

## Develop

| Command | Purpose |
| --- | --- |
| `bun test` | Run the regression tests |
| `bun run test:coverage` | Enforce coverage thresholds and write `coverage/lcov.info` |
| `bun run build` | Type-check the app and tests, then build the static site into `dist/` |
| `bun run preview` | Serve the production build locally |

See [AGENTS.md](AGENTS.md) for source layout and testing guidance and [CHANGELOG.md](CHANGELOG.md) for changes.

## Publish to GitHub Pages

Set **Settings → Pages → Source** to **GitHub Actions**. Every push to `main` runs the tests, builds the app for the configured Pages path, and deploys it. To deploy manually, open **Actions → Publish to GitHub Pages** and choose **Run workflow** on `main`.

© 2026 Chris Ege
