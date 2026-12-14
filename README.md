# Lock the Look: Pip Continuity Formula

[![make.fun · u-jackxyz72-lock-the-character-lock-the-look-5384e976](https://make.fun/badge/u-jackxyz72-lock-the-character-lock-the-look-5384e976.svg)](https://make.fun/bounty/u-jackxyz72-lock-the-character-lock-the-look-5384e976?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-lock-the-character-lock-the-look-5384e976)
[![rank](https://make.fun/badge/u-jackxyz72-lock-the-character-lock-the-look-5384e976/tdjack/mf-r5-lock-character/rank.svg)](https://make.fun/bounty/u-jackxyz72-lock-the-character-lock-the-look-5384e976/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-lock-the-character-lock-the-look-5384e976)
[![reward](https://make.fun/badge/u-jackxyz72-lock-the-character-lock-the-look-5384e976/tdjack/mf-r5-lock-character/reward.svg)](https://make.fun/bounty/u-jackxyz72-lock-the-character-lock-the-look-5384e976?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-lock-the-character-lock-the-look-5384e976)

![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)
![Node 22+](https://img.shields.io/badge/node-22%2B-brightgreen.svg)
![Deterministic](https://img.shields.io/badge/output-deterministic-orange.svg)
![Entry: 998 chars](https://img.shields.io/badge/entry-996%2F1000%20chars-purple.svg)

A make.fun entry for **Lock the Character, Lock the Look**: one reusable
AI video formula that keeps an original animated character (Pip, a fox
cub) recognizable in every shot, with a steady voice, clean sound and a
polished finish.

## How it works

`main.ts` models the pipeline as a stage graph — reference sheet →
shot template → continuity → sound → finish → troubleshooting. Each
stage declares its dependencies and the judge criteria it covers
(identity anchors, seed/reference/LoRA continuity, voice profile,
lip-sync, ambience/music/SFX, upscale, interpolation, flicker repair,
export, troubleshooting). The program topologically orders the stages,
fails if any criterion is uncovered, checks the 1,000-character gate,
and only then writes the formula.

## Run

```sh
node main.ts              # writes /output/entry.txt
node main.ts out.txt      # writes to a chosen path
```

Requires Node 22.18+ (runs TypeScript directly). Output is
deterministic: repeated runs are byte-identical.

## License

MIT — see [LICENSE](LICENSE).
