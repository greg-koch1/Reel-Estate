# Vendored files

Copied from the npm registry on 2026-12-04 04:31 UTC by a one-time GitHub Action.
npm checks each package against the registry's published integrity hash when it downloads it.

- maplibre-gl@5.24.1: registry integrity sha512-HyiYBwtsbk3L1n1EPLJHWqdoyMiF80n7tEYXFZyu2m1TjvaNx6KMLiFeDdmszt1/mq2zvsR1TJuX/NMu5BonXQ==; tarball hashes to the same value
  registry says: sha512-HyiYBwtsbk3L1n1EPLJHWqdoyMiF80n7tEYXFZyu2m1TjvaNx6KMLiFeDdmszt1/mq2zvsR1TJuX/NMu5BonXQ==
  copied dist/maplibre-gl.js to vendor/maplibre-gl/5.24.1
  copied dist/maplibre-gl.css to vendor/maplibre-gl/5.24.1
  copied LICENSE.txt to vendor/maplibre-gl/5.24.1
- maplibre-contour@0.1.1: registry integrity sha512-0m267124bx+LJ5zM1mpB23uvO4sCrgOb4dWgwbUbGWGsDsWNA4g93XTXPoRQga6GAD6TDI7tzyowBzdADSPusg==; tarball hashes to the same value
  registry says: sha512-0m267124bx+LJ5zM1mpB23uvO4sCrgOb4dWgwbUbGWGsDsWNA4g93XTXPoRQga6GAD6TDI7tzyowBzdADSPusg==
  copied dist/index.min.js to vendor/maplibre-contour/0.1.1
  copied LICENSE to vendor/maplibre-contour/0.1.1
- @fontsource/public-sans@5.3.0: registry integrity sha512-kjODI0S3zdv0mBYCIQ8TbBayaiqszpc2UbhJiO3bjIqVVXzcWfHSt2o3WBCLOY3juaGaQoy4MoWCcgmfI5hCuA==; tarball hashes to the same value
  registry says: @fontsource/public-sans@5.3.0 'sha512-kjODI0S3zdv0mBYCIQ8TbBayaiqszpc2UbhJiO3bjIqVVXzcWfHSt2o3WBCLOY3juaGaQoy4MoWCcgmfI5hCuA=='
  copied files/public-sans-latin-400-normal.woff2 to vendor/public-sans
  copied files/public-sans-latin-ext-400-normal.woff2 to vendor/public-sans
  copied files/public-sans-latin-500-normal.woff2 to vendor/public-sans
  copied files/public-sans-latin-ext-500-normal.woff2 to vendor/public-sans
  copied files/public-sans-latin-600-normal.woff2 to vendor/public-sans
  copied files/public-sans-latin-ext-600-normal.woff2 to vendor/public-sans
  copied files/public-sans-latin-700-normal.woff2 to vendor/public-sans
  copied files/public-sans-latin-ext-700-normal.woff2 to vendor/public-sans
  copied LICENSE to vendor/public-sans
  copied 400.css to vendor/public-sans (used only for its unicode ranges, then removed)

## Added by hand

- `public-sans/public-sans.css`: `@font-face` rules for the Latin and Latin Extended files above, with the unicode ranges from Fontsource's `400.css`.
- `glyphs/Open Sans Semibold/`: the 256 map label glyph files (SDF protobuf, `{range}.pbf`) that MapLibre's demo server, demotiles.maplibre.org, serves. Copied from the `gh-pages` branch of github.com/maplibre/demotiles at commit 601ae60796ceceda2cbd2ed3d2ea92d17a84be4b. `Open Sans LICENSE.txt` is the Apache License 2.0 that github.com/openmaptiles/fonts lists for Open Sans.

## Licenses

- MapLibre GL JS and maplibre-contour: BSD 3-Clause (`LICENSE.txt`, `LICENSE` next to each file).
- Public Sans: SIL Open Font License 1.1 (`public-sans/LICENSE`).
- Open Sans glyphs: Apache License 2.0 (`glyphs/Open Sans LICENSE.txt`).

## Package contents seen

```
.
./LICENSE.txt
./README.md
./build
./build/banner.ts
./build/check-bundle-size.js
./build/eslint-rules
./build/generate-dist-package.js
./build/generate-doc-images.ts
./build/generate-docs.ts
./build/generate-shaders.ts
./build/generate-struct-arrays.ts
./build/generate-style-code.ts
./build/generate-unicode-data.ts
./build/readme.md
./build/rollup
./build/rollup_plugins.ts
./dist
./dist/LICENSE.txt
./dist/maplibre-gl-csp-dev.js
./dist/maplibre-gl-csp-dev.js.map
./dist/maplibre-gl-csp-worker-dev.js
./dist/maplibre-gl-csp-worker-dev.js.map
./dist/maplibre-gl-csp-worker.js
./dist/maplibre-gl-csp-worker.js.map
./dist/maplibre-gl-csp.js
./dist/maplibre-gl-csp.js.map
./dist/maplibre-gl-dev.js
./dist/maplibre-gl-dev.js.map
./dist/maplibre-gl.css
./dist/maplibre-gl.d.ts
./dist/maplibre-gl.js
./dist/maplibre-gl.js.map
./dist/package.json
./package.json
./src
./src/css
./src/data
./src/geo
./src/index.test.ts
./src/index.ts
./src/render
./src/shaders
./src/source
./src/style
./src/symbol
./src/tile
./src/ui
./src/util
./src/webgl
.
./LICENSE
./README.md
./build
./build/bundle_prelude.js
./build/mlcontour.js
./dist
./dist/actor.d.ts
./dist/add-protocol-worker.d.ts
./dist/add-protocol-worker.js
./dist/cache.d.ts
./dist/config.d.ts
./dist/decode-image.d.ts
./dist/dem-source.d.ts
./dist/height-tile.d.ts
./dist/index.cjs
./dist/index.d.ts
./dist/index.js
./dist/index.min.js
./dist/index.mjs
./dist/isolines.d.ts
./dist/local-dem-manager.d.ts
./dist/performance.d.ts
./dist/remote-dem-manager.d.ts
./dist/staging
./dist/types.d.ts
./dist/utils.d.ts
./dist/vtpbf.d.ts
./dist/worker-dispatch.d.ts
./dist/worker.d.ts
./package.json
./src
./src/actor.test.ts
./src/actor.ts
./src/add-protocol-worker.ts
./src/cache.test.ts
./src/cache.ts
./src/config.ts
./src/decode-image.ts
./src/dem-source.ts
./src/e2e.test.ts
./src/height-tile.test.ts
./src/height-tile.ts
./src/index.ts
./src/isolines.test.ts
./src/isolines.ts
./src/local-dem-manager.ts
./src/performance.ts
./src/remote-dem-manager.ts
./src/setup-jest.ts
./src/types.ts
./src/utils.test.ts
./src/utils.ts
./src/vtpbf.test.ts
./src/vtpbf.ts
./src/worker-dispatch.ts
./src/worker.ts
.
./100-italic.css
./100.css
./200-italic.css
./200.css
./300-italic.css
./300.css
./400-italic.css
./400.css
./500-italic.css
./500.css
./600-italic.css
./600.css
./700-italic.css
./700.css
./800-italic.css
./800.css
./900-italic.css
./900.css
./CHANGELOG.md
./LICENSE
./README.md
./files
./files/public-sans-latin-100-italic.woff
./files/public-sans-latin-100-italic.woff2
./files/public-sans-latin-100-normal.woff
./files/public-sans-latin-100-normal.woff2
./files/public-sans-latin-200-italic.woff
./files/public-sans-latin-200-italic.woff2
./files/public-sans-latin-200-normal.woff
./files/public-sans-latin-200-normal.woff2
./files/public-sans-latin-300-italic.woff
./files/public-sans-latin-300-italic.woff2
./files/public-sans-latin-300-normal.woff
./files/public-sans-latin-300-normal.woff2
./files/public-sans-latin-400-italic.woff
./files/public-sans-latin-400-italic.woff2
./files/public-sans-latin-400-normal.woff
./files/public-sans-latin-400-normal.woff2
./files/public-sans-latin-500-italic.woff
./files/public-sans-latin-500-italic.woff2
./files/public-sans-latin-500-normal.woff
./files/public-sans-latin-500-normal.woff2
./files/public-sans-latin-600-italic.woff
./files/public-sans-latin-600-italic.woff2
./files/public-sans-latin-600-normal.woff
./files/public-sans-latin-600-normal.woff2
./files/public-sans-latin-700-italic.woff
./files/public-sans-latin-700-italic.woff2
./files/public-sans-latin-700-normal.woff
./files/public-sans-latin-700-normal.woff2
./files/public-sans-latin-800-italic.woff
./files/public-sans-latin-800-italic.woff2
./files/public-sans-latin-800-normal.woff
./files/public-sans-latin-800-normal.woff2
./files/public-sans-latin-900-italic.woff
./files/public-sans-latin-900-italic.woff2
./files/public-sans-latin-900-normal.woff
./files/public-sans-latin-900-normal.woff2
./files/public-sans-latin-ext-100-italic.woff
./files/public-sans-latin-ext-100-italic.woff2
./files/public-sans-latin-ext-100-normal.woff
./files/public-sans-latin-ext-100-normal.woff2
./files/public-sans-latin-ext-200-italic.woff
./files/public-sans-latin-ext-200-italic.woff2
./files/public-sans-latin-ext-200-normal.woff
./files/public-sans-latin-ext-200-normal.woff2
./files/public-sans-latin-ext-300-italic.woff
./files/public-sans-latin-ext-300-italic.woff2
./files/public-sans-latin-ext-300-normal.woff
./files/public-sans-latin-ext-300-normal.woff2
./files/public-sans-latin-ext-400-italic.woff
./files/public-sans-latin-ext-400-italic.woff2
./files/public-sans-latin-ext-400-normal.woff
./files/public-sans-latin-ext-400-normal.woff2
./files/public-sans-latin-ext-500-italic.woff
./files/public-sans-latin-ext-500-italic.woff2
./files/public-sans-latin-ext-500-normal.woff
./files/public-sans-latin-ext-500-normal.woff2
./files/public-sans-latin-ext-600-italic.woff
```
