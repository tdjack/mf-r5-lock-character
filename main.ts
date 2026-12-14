// Lock the Look: Pip Continuity Formula.
//
// Architecture: a stage graph. Each pipeline stage declares the stages
// it depends on; the program topologically orders them, checks that
// every judge criterion is covered by some stage, and only then writes
// the formula. Reordering or dropping a stage fails loudly instead of
// silently producing a weaker entry.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

interface Stage {
  id: string;
  needs: string[];
  covers: string[];
  text: string;
}

const HEADER =
  "LOCK THE LOOK: Pip, original fox cub—round face, amber fur, cream " +
  "muzzle, ear notch, teal hoodie, mustard scarf, 3-head proportions.";

const STAGES: Stage[] = [
  {
    id: "sheet",
    needs: [],
    covers: ["reference sheet", "face", "hair", "outfit", "palette", "proportions"],
    text:
      "1 SHEET: front/side/back + 6 expressions, neutral light = REF. " +
      "Repeat anchors verbatim: face, notch, palette #E89B3C/#FFF3D6, " +
      "outfit, proportions.",
  },
  {
    id: "shot",
    needs: ["sheet"],
    covers: ["character", "action", "camera", "lighting", "style", "negative prompt"],
    text:
      '2 SHOT: "[REF + anchors], [action/expression], ' +
      "[shot size/camera move], [location], [lighting], flat 2D " +
      'storybook; negative: extra limbs, outfit/colour change, text, watermark."',
  },
  {
    id: "continuity",
    needs: ["sheet", "shot"],
    covers: ["seed", "reference image", "LoRA", "wardrobe", "props", "background", "transitions"],
    text:
      "3 CONTINUITY: fixed seed + REF every shot (LoRA/adapter 0.7 if " +
      "supported); lock wardrobe, props, background palette; match " +
      "last→first frame, cut on action.",
  },
  {
    id: "sound",
    needs: ["shot"],
    covers: ["voice profile", "dialogue timing", "lip-sync", "ambience", "music", "SFX"],
    text:
      "4 SOUND: one voice profile (young, bright, 150wpm), record all " +
      "lines in one session; ≤2.5s dialogue/shot, lip-sync visemes, " +
      "ambience bed, music -18dB under speech, SFX only on visible action.",
  },
  {
    id: "finish",
    needs: ["continuity", "sound"],
    covers: ["upscale", "frame interpolation", "artifacts", "flicker", "export"],
    text:
      "5 FINISH: upscale 2x, interpolate 24fps, repair flicker/face " +
      "drift, export 1080x1920 H.264, -14 LUFS.",
  },
  {
    id: "fix",
    needs: ["finish"],
    covers: ["troubleshooting"],
    text:
      "FIX: drift→raise REF, lower motion; sync off→re-time/shorten; " +
      "flicker→lock seed, denoise.",
  },
];

function order(stages: Stage[]): Stage[] {
  const done = new Set<string>();
  const out: Stage[] = [];
  let progress = true;
  while (out.length < stages.length && progress) {
    progress = false;
    for (const s of stages) {
      if (!done.has(s.id) && s.needs.every((n) => done.has(n))) {
        done.add(s.id);
        out.push(s);
        progress = true;
      }
    }
  }
  if (out.length !== stages.length) throw new Error("stage graph has a cycle");
  return out;
}

function buildEntry(): string {
  const stages = order(STAGES);
  const covered = new Set(stages.flatMap((s) => s.covers));
  const required = [
    "reference sheet", "seed", "LoRA", "voice profile", "lip-sync",
    "ambience", "music", "SFX", "upscale", "frame interpolation",
    "flicker", "export", "negative prompt", "troubleshooting",
  ];
  for (const r of required) {
    if (!covered.has(r)) throw new Error("uncovered criterion: " + r);
  }
  const entry = [HEADER, ...stages.map((s) => s.text)].join("\n") + "\n";
  // Contest gate: 1..1000 UTF-8 characters.
  if (entry.length < 1 || entry.length > 1000) {
    throw new Error("entry length out of gate: " + entry.length);
  }
  return entry;
}

const out = process.argv[2] ?? "/output/entry.txt";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, buildEntry(), "utf8");
