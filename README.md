# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/lrsx163/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/lrsx163/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**PRISM DRIFT** — a neon twin-stick arena shooter. You pilot a prism ship against waves of geometric shards: drifters, weavers, telegraphed chargers, splitters, orbiting gunners, and the PRISM WARDEN boss every fifth wave. Kills drop cores — chain pickups to push your multiplier to ×8, graze enemy bullets for bonus points, dash through danger with brief invulnerability, and spend prism bombs when the screen fills up. Getting hit resets the multiplier, so every point is a risk you chose. Three ships, an extra ship every 50,000 points, synthesized WebAudio sound, particles, screen shake and hit-stop throughout. Keyboard + mouse, keyboard-only aim assist, and touch sticks.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is static files under `game/` with no build step and no network requests. `main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Controls

- **WASD / arrows** — move · **Mouse** — aim, hold to fire
- **Shift / right-click** — dash · **X / middle-click** — prism bomb
- **Space** — fire at the nearest shard (keyboard-only play)
- **P / Esc** — pause · **R** — restart · **M** — mute

---

<sub>Entered on [make.fun](https://make.fun/?ref=bbm3gbcq&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
