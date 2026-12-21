# HEPPIFY

A scroll-driven landing page built with Vite, TypeScript, Three.js and GLSL.

## Local development

Use Node.js 22.12 or newer and npm. On a fresh checkout, run `npm ci` once.

```sh
npm run dev
```

Run `npm run build` to type-check the project and create the static site in
`dist/`. Use `npm run preview` to inspect that build locally.

## Vercel

Import the repository using the Vite preset. The build command is
`npm run build` and the output directory is `dist`. No environment variables
or server functions are required.

## Artwork

- The SVG in `index.html` defines the wordmark. Its entrance and responsive
  layout live in `src/style.css`. The tagline uses local Latin subsets of Inter
  Tight and Instrument Serif. Their licenses are in `public/fonts/`.
- `src/scroll.ts` maps native scroll progress to the wordmark, tagline and
  sculpture. The CSS layout of `.loop` defines the final pose on each screen.
- `src/sculpture.ts` manages the camera, pointer response, resolution and render
  loop. Rendering pauses when the tab is hidden.
- `src/shaders/form.vert.glsl` deforms a UV grid into a closed loop.
  `src/shaders/metal.frag.glsl` generates the studio reflections.
- `public/sculpture.webp` and `public/loop.webp` show the opening and closing
  poses without lettering. Reduced motion and JavaScript-free browsing use
  two stacked scenes. Without WebGL 2, the animation crossfades the stills.
  Refresh both images after significant changes to the shaders.
