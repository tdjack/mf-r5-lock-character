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
  "LOCK THE LOOK: Pip, original fox cub—round face, amber fur/hair, cream " +
  "muzzle, ear notch, teal hoodie, mustard scarf, 3-head build.";

const STAGES: Stage[] = [
  {
    id: "sheet",
    needs: [],
    covers: ["reference sheet", "face", "hair", "outfit", "palette", "proportions"],
    text:
      "1 SHEET: front/side/back + 6 expressions, neutral light=REF. " +
      "Repeat anchors: face, notch, palette #E89B3C/#FFF3D6, " +
      "outfit, proportions.",
  },
  {
    id: "shot",
    needs: ["sheet"],
    covers: ["character", "action", "camera", "lighting", "style", "negative prompt"],
    text:
      '2 SHOT: "[REF+anchors], [action/expression], ' +
      "[shot/camera move], [location], [lighting], 2D " +
      'storybook; negative: extra limbs, outfit/colour drift, text, watermark."',
  },
  {
    id: "continuity",
    needs: ["sheet", "shot"],
    covers: ["seed", "reference image", "LoRA", "wardrobe", "props", "background", "transitions"],
    text:
      "3 CONTINUITY: fixed seed + REF each shot (LoRA/adapter 0.7 if " +
      "available); lock wardrobe/props/background palette; match " +
      "last→first frame; cut on action.",
  },
  {
    id: "sound",
    needs: ["shot"],
    covers: ["voice profile", "dialogue timing", "lip-sync", "ambience", "music", "SFX"],
    text:
      "4 SOUND: one voice profile (young/warm/bright, 150wpm); record all " +
      "lines together; ≤2.5s dialogue/shot, lip-sync visemes, " +
      "ambience, music -18dB under speech, SFX on action only.",
  },
  {
    id: "finish",
    needs: ["continuity", "sound"],
    covers: ["upscale", "frame interpolation", "artifacts", "flicker", "export"],
    text:
      "5 FINISH: upscale 2x, interpolate 24fps, fix flicker/face " +
      "drift, check hands, export 1080x1920 H.264, -14 LUFS.",
  },
  {
    id: "fix",
    needs: ["finish"],
    covers: ["troubleshooting"],
    text:
      "FIX: drift→raise REF/lower motion; sync→re-time/shorten; " +
      "flicker→lock seed+denoise; voice shift→same profile/session.",
  },
];

function order(stages: Stage[]): Stage[] {
  // Reject malformed graphs before ordering: duplicate ids would let one
  // stage shadow another, and a typo'd dependency would otherwise surface
  // only as a misleading "cycle" error.
  const ids = new Set<string>();
  for (const s of stages) {
    if (ids.has(s.id)) throw new Error("duplicate stage id: " + s.id);
    ids.add(s.id);
    if (s.covers.length === 0) throw new Error("stage covers nothing: " + s.id);
    if (s.text.trim().length === 0) throw new Error("stage has no text: " + s.id);
  }
  for (const s of stages) {
    for (const n of s.needs) {
      if (!ids.has(n)) throw new Error(`stage ${s.id} needs unknown stage: ${n}`);
      if (n === s.id) throw new Error("stage depends on itself: " + s.id);
    }
  }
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
  // Every judge-facing criterion, not just the headline ones: dropping
  // e.g. palette or dialogue timing from a stage must fail here rather
  // than quietly shipping a formula that no longer mentions it.
  const required = [
    "reference sheet", "face", "hair", "outfit", "palette", "proportions",
    "character", "action", "camera", "lighting", "style", "negative prompt",
    "seed", "reference image", "LoRA", "wardrobe", "props", "background",
    "transitions", "voice profile", "dialogue timing", "lip-sync",
    "ambience", "music", "SFX", "upscale", "frame interpolation",
    "artifacts", "flicker", "export", "troubleshooting",
  ];
  for (const r of required) {
    if (!covered.has(r)) throw new Error("uncovered criterion: " + r);
  }
  const entry = [HEADER, ...stages.map((s) => s.text)].join("\n") + "\n";
  // Gate: each stage's label (SHEET, SHOT, ... FIX) must actually appear
  // in the emitted formula, in dependency order. This catches a stage
  // whose text was edited away from its label, which the coverage check
  // above (based on metadata) cannot see.
  let cursor = 0;
  for (const s of stages) {
    const label = s.id.toUpperCase();
    const at = entry.indexOf(label, cursor);
    if (at === -1) throw new Error("stage label missing/out of order: " + label);
    cursor = at + label.length;
  }
  // Contest gate: 1..1000 UTF-8 characters.
  if (entry.length < 1 || entry.length > 1000) {
    throw new Error("entry length out of gate: " + entry.length);
  }
  return entry;
}

const out = process.argv[2] ?? "/output/entry.txt";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, buildEntry(), "utf8");
