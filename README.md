# HEPPIFY

A scroll-driven landing page built with Vite, TypeScript, Three.js and GLSL.

## Local development

Use Node.js 22.12 or newer and npm. On a fresh checkout, run `npm ci` once.

```sh
npm run dev
```

Run `npm run build` to type-check the project and create the static site in
`dist/`. Use `npm run preview` to inspect that build locally.
Run `node --experimental-strip-types --test tests/quality.test.mjs` to check
the rendering limits and frame timing logic.

## Artwork

- The SVG in `index.html` defines the wordmark. Its entrance and responsive
  layout live in `src/style.css`. The tagline uses local Latin subsets of Inter
  Tight and Instrument Serif. Their licenses are in `public/fonts/`.
- `src/scroll.ts` maps native scroll progress to four scenes. At 0 the
  wordmark fills the frame, 1 shows the tagline, 2 separates the three
  disciplines, and 3 places the email inside the ring. CSS positions the
  static art and the renderer reads its bounds at layout time.
- `src/sculpture.ts` renders three adjoining patches on one canvas. The
  middle patch has extra subdivisions for its ridges. Rendering pauses
  when the tab is hidden.
- `src/quality.ts` targets the display's pixel density up to 3× and a 4K
  pixel budget. Sustained slow frames lower resolution in steps. Several
  smooth seconds restore detail. Moving to a different pixel density
  restarts at the highest supported resolution.
- `src/shaders/form.vert.glsl` pinches the patches at their seams, curves
  each into a separate form, then joins them into a pointer-responsive ring.
  `src/shaders/metal.frag.glsl` controls the three finishes and reflections.
- The six WebP files in `public/` are still renders without lettering.
  Reduced motion and JavaScript-free browsing use four stacked scenes.
  Without WebGL 2, the animation crossfades the stills. Refresh them after
  significant changes to the shaders.
