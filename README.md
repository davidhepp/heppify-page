# HEPPIFY

A single-screen landing page built with Vite, TypeScript, Three.js and GLSL.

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
  layout live in `src/style.css`.
- `src/sculpture.ts` manages the camera, pointer response, resolution and render
  loop. Rendering pauses when the tab is hidden.
- `src/shaders/form.vert.glsl` deforms a UV grid into a closed loop.
  `src/shaders/metal.frag.glsl` generates the studio reflections.
- `public/sculpture.webp` is a square still of the opening pose without the
  lettering. It remains visible when reduced motion is enabled or WebGL 2
  is unavailable. Refresh it after significant changes to the shaders.
