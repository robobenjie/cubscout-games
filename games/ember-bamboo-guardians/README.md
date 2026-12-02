# Ember: Bamboo Guardians

A browser game about Master Ember, an original red-panda martial artist defending a mountain dojo against giant panda challengers. The characters, Canvas artwork, and sound effects are created in code; there are no external assets or dependencies.

## Play

Open `index.html` directly in a modern browser. You can also serve this folder with Python 3 from the repository root:

```sh
python3 -m http.server 8001 --bind 127.0.0.1 --directory games/ember-bamboo-guardians
```

On Windows, replace `python3` with `py -3`. Open http://127.0.0.1:8001 and select **Enter the dojo**. The whole game works offline.

## Controls

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move | WASD or arrow keys | Left stick or D-pad |
| Attack (hold to repeat) | J or Space | A or X |
| Jade Storm special | Q or K | Y |
| Dodge | Shift | B |
| Pause or resume | P or Escape | Start |

Touch controls appear on devices with a coarse pointer. Use the music-note button to mute or enable sound. Leaving the browser tab pauses the game.

## Game rules

- Begin with 12 hearts. A challenger strike removes one heart; brief invulnerability prevents simultaneous hits from draining the whole health bar.
- Giant pandas mark the ground before striking. Move away or dodge to avoid the attack.
- Jade Storm damages and knocks back nearby challengers. It recharges in 10 seconds, with a bonus for defeating challengers, and starts ready.
- Clear each wave to recover two hearts, restore Jade Storm, and advance through five weapons: Bamboo Staff, Ironwood Staff, Crescent Glaive, Jade Twin Blades, and Sunfire Spear.
- Collect heart pickups to restore two hearts, up to a maximum of 12.
- Losing every heart automatically restarts at wave one after three seconds, resetting the score and weapons.
- Challengers disappear in puffs of light. Later waves bring more, tougher opponents.

## Source and checks

`index.html` contains the screen and styles. `engine.js` contains combat, health, upgrades, and wave rules. `game.js` draws the scene and connects keyboard, controller, touch, and sound input.

Run the game-rule checks with Node.js from the repository root:

```sh
node games/ember-bamboo-guardians/check-game.cjs
node --check games/ember-bamboo-guardians/engine.js
node --check games/ember-bamboo-guardians/game.js
```

To experiment, change one weapon's `damage` or `range` in `engine.js`, refresh the game, and compare how it feels.
