# BOMBERMAN

A three-stage, browser-based Bomberman game. Move through the maze, place bombs, defeat enemies, collect power-ups, and find the exit.

## How to Play

1. Press **Space** or **Digit 1** to start a new campaign.
2. Move with the arrow keys or the touch controls.
3. Place bombs with **Space**.
4. Defeat enemies and destroy soft crates with bomb explosions.
5. Reveal the exit by destroying crates and defeat the remaining enemies.
6. Enter the exit to clear the stage.
7. Complete all three stages to finish the game.

The player starts with three lives. A life is lost after contact with an enemy or an explosion. The game ends when all lives are lost.

## Controls

| Key or button | Action |
| --- | --- |
| Arrow keys | Move |
| Space | Place a bomb / confirm and continue |
| Q | Change bomb type |
| E | Detonate remote bombs |
| P | Pause or resume |
| H / F1 | Show or hide help |
| R | Open or close ranking |
| Enter | Confirm / close ranking |
| Escape | Return to the menu |
| F2 | Toggle path visualization |
| F3 | Open a lab scene |
| F4 | Start a new campaign |
| F5 | Save a screenshot |
| N | Turn sound on |
| M | Turn sound off |

On mobile or touch devices, use the on-screen directional buttons and the **TYPE**, **REMOTE**, and **BOMB** buttons.

## Bombs and Power-ups

Bombs explode after a short fuse. Their flames destroy soft crates and damage enemies and the player.

- **Fire:** increases the explosion range.
- **Bomb:** increases the number of bombs that can be placed at once.
- **Speed:** increases movement speed.

Power-ups are revealed from destructible crates. Do not collect them immediately while the crate is still breaking; wait until the item appears on the board.

## Stage Rules

- **Orange enemies** move in a straight direction and change direction when blocked.
- **Purple enemies** chase the player using a shortest-path search.
- Hard stone blocks cannot be destroyed.
- Soft crates can be destroyed and may contain power-ups.
- The exit is hidden beneath the stage layout and must be revealed by explosions.
- Stage advancement requires a clear exit and defeated enemies.

## HUD

The game displays:

- Current score
- High score
- Stage number
- Map and random seed
- Remaining lives
- Bomb, fire, and speed counts
- Current status and key hints

## Run the Game

Open `index.html` in a browser, or serve the project with a local static web server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Project Structure

- `index.html` - page layout and controls
- `app.js` - browser input and animation loop
- `game-core.js` - compiled game core
- `session.js` - UI state and fixed-step game scheduling
- `render.js` - canvas rendering and help screens
- `audio.js` - sound playback
- `style.css` - layout and responsive styling
- `assets/` - item images used by the game
