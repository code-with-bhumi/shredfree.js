# ShredFree

A skateboard-themed browser tribute to Chris Pirih's 1991 **SkiFree**. Vanilla HTML5 Canvas, CSS3 and JavaScript.
No frameworks, no image or audio files: every sprite is drawn with Canvas primitives and every sound is synthesized with the Web Audio API.

## Run it

No build step and no server needed: plain `<script>` tags (no ES modules). Double-click `index.html`.

**Share a playable link with GitHub Pages:** push the folder, then *Settings > Pages > Deploy from a branch > main / (root)*. Your game goes live at `https://<user>.github.io/<repo>/`.

Works on phones too: drag to steer, hold **TUCK**, tap **JUMP**.

## Controls

| Input | Action |
| --- | --- |
| `A` `D` / Left Right | Steer (hard left, diagonal, straight, diagonal, hard right) |
| `S` / Down | Tuck for top speed; in the air, kickflip for +150 style |
| `W` / Up / Space | Jump |
| Mouse | Skier turns toward the cursor, click to jump, cursor near the bottom tucks |
| Touch | Drag to steer, hold TUCK button, tap JUMP button |
| `P` | Pause |

## Gameplay

- Trees and rocks wipe you out. Moguls slow you down. Rainbow ramps launch you high enough to clear trees (+500 style).
- Dogs and beginner snowboarders cross the slope.
- At 2,000 m the Yeti appears and runs faster than normal skiing. Hold tuck and weave to reach 2,500 m (+1,000 style). He returns every 2,000 m.
- Score is distance + style. The high score is saved in `localStorage`.

## Architecture

| File | Responsibility |
| --- | --- |
| `index.html` / `style.css` | Full-screen sunset/neon UI, glass HUD, touch buttons, overlays |
| `main.js` | Input, game states (menu, play, paused, over), HUD, render order, `requestAnimationFrame` loop with clamped delta time |
| `player.js` | Heading and speed physics, jump arc with shadow, tricks, crash and recovery, skier sprite |
| `obstacles.js` | Endless world generated from a coordinate hash (nothing stored), collision queries, roaming dogs and snowboarders, sprites |
| `yeti.js` | Chase, eating and retreat states plus sprite |
| `audio.js` | Oscillator and noise based 8-bit sound effects, mute flag |

Design notes: world positions are plain pixels (12 px = 1 m). The camera keeps the player at 30% of the screen height. Everything is depth-sorted by `y` each frame. Obstacles trigger once, so a recovered skier is not instantly re-crashed.

Load order matters (`audio`, `player`, `obstacles`, `yeti`, `main`) because the files share one global scope.

## Ideas

Pixel-matrix sprites, touch buttons, difficulty levels, a global leaderboard.

## Credits

Inspired by SkiFree by Chris Pirih. This project is an unaffiliated tribute.
