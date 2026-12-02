# Cubscout Games

## Keybound

A three-level 3D platformer. Serve the game locally with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory games/keybound
```

Open [localhost:8000](http://127.0.0.1:8000) in a browser with WebGL 2. Use the arrow keys to walk, Space to jump, and X to swing your sword or enter a tunnel.

## Redwood Run

Fly a dragon through a redwood forest. Run the game locally with Node.js 20.9 or newer and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Steer with Left and Right or A and D, and press Up to breathe fire. The game also supports controllers.

Run `npm run typecheck` and `npm run build` to check the Redwood Run source and production build.
