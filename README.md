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

## Tile Trap 3D

Pick a tile on each row and survive the trap to hop forward. Clear 20 rows to win, and spend coins from cleared rows on extra lives and shields.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory games/tile-trap-3d
```

Open [localhost:8000](http://127.0.0.1:8000) in a browser with WebGL 2. Move with Left and Right, press 1–3 to pick a tile, or use a controller or touch.
