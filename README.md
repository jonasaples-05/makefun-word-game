[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jonasaples-05/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jonasaples-05/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Flipword — the two-faced letter game

An original word game for the make.fun bounty **“Build a Word Game People Want to Play”**.
It runs entirely offline as static files: serve `game/` and open `index.html` in desktop
Chrome. No build step, no network requests, no libraries.

## The twist

Every letter tile has **two faces**. One face is the answer's letter at that spot; the
other is a decoy, hidden until the tile is flipped. Flip tiles to spell the word the clue
describes — then press CHECK. The game never names a wrong tile: a check only tells you
**how many letters are right**, so you have to deduce which tiles to flip from the clue
and the count, like Mastermind with words.

## How a game goes

- **8 rounds**, words from 4 to 8 letters, drawn from a bank of 59 original clues.
- **45 seconds and 3 checks per round.** Run out of either and the round ends unsolved.
- **Scoring:** 100 base + 10 per letter + 20 per unused check + up to 30 time bonus +
  10 per round of your streak, minus 5 per flip — so a sharp player flips little and
  checks rarely. A hint (H) reveals one wrong tile for 15 points.
- **Game over screen** shows the total, words solved, best streak, total flips and a rank
  (Apprentice Flipper → Word Wizard). The best score is kept in the browser.

## Controls

- **Click a tile** (or `←` `→` to pick one and `Space` to flip it)
- **`Enter`** check the word · **`H`** hint · **`P`** pause · **`M`** mute
- Sounds are tiny Web Audio blips — no audio files.

## Files

| File | Job |
|---|---|
| `game/index.html` | The page: canvas + status line, loads `src/main.js` |
| `game/src/config.js` | Every tuning number and colour |
| `game/src/words.js` | The 59-clue word bank, grouped by length |
| `game/src/world.js` | The rules: rounds, tiles, flips, checks, hints, timer, score (no DOM) |
| `game/src/render.js` | Canvas drawing: title, play, pause, round end, game over |
| `game/src/input.js` | Keyboard and pointer input |
| `game/src/sound.js` | Web Audio blips |
| `game/src/shots.js` | The `?shot=` scenes the screenshots are taken from |
| `game/src/main.js` | Boot, the fixed-step loop, the five screens |
| `game/src/random.js` | Seeded random (mulberry32), from the kit's starter |
| `main.ts` | The entrypoint: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `vendor/makefun-game.ts` | The dossier library, unchanged from the kit |
| `screenshots/` | 4 real renders: title, play, feedback after a check, game over |

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Screenshots are staged deterministically — see `shots.json`:

```sh
http://localhost:8080/?shot=start&seed=7
http://localhost:8080/?shot=play&seed=7
http://localhost:8080/?shot=feedback&seed=7
http://localhost:8080/?shot=end&seed=7
```

Build the hand-in dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
