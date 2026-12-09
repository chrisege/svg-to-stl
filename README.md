# Relief Studio

Convert SVG artwork into an STL relief printing plate. Set the plate dimensions and relief depth, position the art, and check both faces in the 3D preview before exporting.

[Open Relief Studio](https://chrisege.github.io/svg-to-stl/)

## Development

```sh
bun install --frozen-lockfile
bun run dev
```

The app runs locally in the browser. GitHub Actions runs the geometry tests and builds the app before publishing it to GitHub Pages on pushes to `main`. The workflow also supports manual runs.

© 2026 Chris Ege
