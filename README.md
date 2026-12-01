# Brain Noise Studio

**From noise to form. From imagination to canvas.**

A browser-based visual noise canvas generator inspired by closed-eye visual perception, designed for noise-guided digital painting.

## Concept

Brain Noise Studio originated from an observation of closed-eye visual imagery: subtle visual noise appears to fade in areas where attention and imagination become concentrated, allowing imagined shapes and colors to emerge.

This project recreates that experience as a digital painting canvas, providing an alternative creative workflow based on noise removal, shape discovery, and progressive refinement.

## Features

- Customizable background color
- Randomized noise density range
- Independent per-particle opacity sampling
- Adjustable grain size and canvas resolution
- White and grayscale noise modes
- Interactive composite previews
- Transparent RGBA PNG export
- Background and composite PNG export
- Fully client-side image generation

## Creative Workflow

1. Generate a noise canvas.
2. Import the background and transparent noise layer into a painting application.
3. Gradually erase noise to reveal imagined shapes.
4. Develop the shapes into color blocks and visual structures.
5. Refine the composition into a finished illustration.

## Local Development

```bash
npm install
npm run dev
```

## Deployment

Deploy using Cloudflare Workers Static Assets:

```bash
npx wrangler login
npm run deploy
```

## Technology

- HTML5 Canvas
- Vanilla JavaScript
- CSS
- Cloudflare Workers Static Assets

No backend image processing, database, or external image-generation service is required.

## License

Released under the [MIT License](LICENSE).