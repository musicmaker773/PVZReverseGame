# Plants vs. Zombies · Reversed

A mirrored fan game. Inspired by Valmor's short [“What If PvZ Was Reversed?”](https://www.youtube.com/shorts/s7Rk9QOIieA), where the plants put on the browncoats, raise the brain flag, and march on the zombie house — and the zombies fight back with garden artillery.

This is a standalone vanilla HTML/CSS/JS game. No dependencies, no assets, no network calls. All characters are inline SVG drawn in code.

## Run

Open `index.html` in a modern browser, or serve the folder:

```
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## How the reversal plays

- **Choose your lineup before each run.** The opening screen has the full zombie roster; pick up to six. Click a gold tile to drop it; clicking an unpicked zombie when all slots are full swaps out your newest pick. Picks are saved in the browser and reused next time. **Restart** reopens the picker.
- The **nursery is on the left** and the **zombie house is on the right**. Plants walk left → right; your defenders face left and fire leftward.
- **Brains** are the currency. Click brain tokens (25 each) dropped by Brainblooms, plus occasional stray brains that fall on the lawn.
- Keep the plants off the porch. If one gets through, that lane's rusty mower runs once. After that, a breach eats your brains and ends the run.
- Survive four waves. **Every plant is now a Gargantua Sunflower** — a 2,600 HP giant that smashes defenders flat — and they arrive two at a time. Every so often the nursery sends a **Doom Shroom** instead: a purple bomb that walks a few steps, then wipes every zombie on the lawn.

### Your defenders (zombies with captured garden tech)

| Card | Cost | Role |
| --- | --- | --- |
| **Brainbloom** | 50 | Zombie with a sunflower growing out of its head. Produces brain tokens. Put it at the back. |
| **Cabbage Pult** | 100 | Lobbed cabbage, 22 damage every 1.4s. Can pivot slightly to hit plants that slip behind it. |
| **Bucketblock** | 50 | 1,400 HP bucket-shield wall. Holds a lane for ~28 seconds of chewing. |
| **Fish Cannon** | 100 | Two 90-damage exploding fish every 1.2s. Each fish has a 1% chance to nuke every enemy on the board. |
| **Frost Pult** | 175 | Icy cabbages: 16 damage plus a strong slow. |
| **Cherry Bomb Zombie** | 150 | One-shot. Explodes 3×3 after a 1.2s fuse. |
| **Gatling Ghoul** | 250 | Four 55-damage exploding fish every 1.5s — the heaviest sustained lane damage. |
| **Iron Bucketblock** | 125 | 2,600 HP armored wall for the last line. |
| **Twin Brainbloom** | 125 | Two heads, two brain tokens (50 total) every 9s. |
| **Chomper Ghoul** | 150 | Swallows any plant that comes within a tile, then chews for 12s before it can bite again. |
| **Torch Ghoul** | 100 | Fish from the Fish Cannon and Gatling Ghoul that pass through it ignite for 1.8× damage. |
| **Spike Zombie** | 100 | Caltrop cluster that chews back: 24 damage/s to plants gnawing on it. |
| **Gargantuar Zombie** | 450 | 3,200 HP giant. Flattens a plant with a telephone pole every 3.4s; only 700 damage per swing against the boss. |

### The plant horde

The nursery mostly grows Gargantua Sunflowers. Every wave spawns pairs of these 2,600 HP giants that smash defenders flat. Non-boss spawns have a 15% chance (`doomShroomChance`) to send a **Doom Shroom** instead — a 700 HP purple bomb with a 4-second fuse that pulverizes every zombie defender on the board, no matter the lane. The old peashooter, conehead, buckethead, flag and commando definitions remain in the code but are no longer used by the waves.

## Controls

- Pick up to six zombies on the opening screen, then click a card and click a lawn tile. Keys **1–6** pick cards, the last key digs (shovel).
- **Space** pauses, **Esc** clears the selection.
- Speed selector: 0.5×–3×. Sound toggle in the top bar.

## Implementation notes

- Board is 720 × 500 logical px (9 × 5 cells of 80 px); entity x-coordinates are logical and rendered as percentages, while `--cell` (set from the lawn width on resize) drives all art sizing.
- Waves advance on a timer like the original game; leftover stragglers carry into the next wave instead of freezing the cycle.
- Catapults can target a little behind themselves (130 px) to avoid unkillable plants parked behind the firing line.
- Marching peashooters fire with a `hold: false` flag; the Commando uses `hold: true` and stops to shoot. Ranged plants only engage once they are actually on the lawn.
- Gun zombies fire exploding fish. A fish flies down the lane and detonates on the first plant it touches, hitting everything within a small blast radius. Fish explosions have a 1% chance (`fishNukeChance`) to wipe every enemy on the board with a full-lawn blast. The Fish Cannon costs 100; the Gatling Ghoul still fires four at a time for 250.
- `spawnEnemy` forces every wave spawn to the `boss` Gargantua Sunflower and emits two per spawn entry, except that a 15% roll (`doomShroomChance`) replaces the pair with a single `doom` Doom Shroom. The Doom Shroom ticks its fuse down in `Enemy.update`, pulses red for the last 1.5 seconds, then `detonate()` kills every defender and clears the board. The original enemy roster is kept only for direct construction/tests.
- Torch Ghouls buff straight shots once per projectile when they cross its tile; fish ignite into fire fish and lobbed cabbages are unaffected.
- Chomper Ghouls use an instant kill with a chew timer instead of an attack loop; Spike Zombies apply contact DPS to anything in their radius.
- The Gargantuar Zombie carries `giantDef`, so the boss's smash deals 1,200 to it instead of a one-shot kill; its own smash does 700 to the boss rather than a one-shot.
- Victory requires every plant in the final wave to be flattened. A straggler cannot stall the win.

## Checks

```
node --check script.js
node tests/game.test.cjs
```

The headless test suite uses a minimal DOM adapter and covers reversed marching, placement/affordability/cooldowns, lobbing and rear targeting, walls, the brains economy, the cherry blast, frost slow, walker and commando fire, the loadout picker, chomper and torch interactions, exploding fish, the nuke-fish board wipe, all-gargantuar spawns, the Doom Shroom board wipe, twin bloom, spikes, the Gargantuar, boss scale, the one-shot mower, defeat, victory, pause, and the off-screen sniper regression.
