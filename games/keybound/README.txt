KEYBOUND • Three-level game and editable source

HOW TO PLAY ON YOUR COMPUTER

1. Open the games/keybound folder.
2. Open a terminal in the games/keybound folder. With Python 3 installed,
   run the command for your computer.

   Mac or Linux
     python3 -m http.server 8000 --bind 127.0.0.1

   Windows
     py -3 -m http.server 8000 --bind 127.0.0.1

3. Open http://127.0.0.1:8000 in a browser with WebGL 2, such as Chrome.
   Leave the terminal open while playing. Press Ctrl+C there to stop.

The game loads JavaScript modules, so use the local server above.
Double-clicking index.html may leave the game blank. No internet
connection is needed once Python and the browser are installed.

CONTROLS

Walk with the left and right arrow keys. Jump with Space.
Press X to swing your sword or enter a tunnel. R restarts the level.
Press V to show the dragons' edge sensors.

On a standard controller, use the left stick or D-pad to walk.
The bottom face button jumps. The left face button swings or enters.

LEVEL SHORTCUTS

Sky islands      http://127.0.0.1:8000/
Lava Caves       http://127.0.0.1:8000/#lava
Star Hall        http://127.0.0.1:8000/#tunnels

WHAT'S INSIDE

game.js          Game rules, 3D models, animations and sounds.
three.js         The Three.js library for drawing the 3D world.
index.html       Game screen, styles and controls.
lilita.ttf       Lilita One font.
OFL.txt          Font license.
THREE-LICENSE.txt    Three.js license.

To experiment, change speed, jumpSpeed or gravity near the top of
game.js and refresh the browser. Try changing one number at a time.
