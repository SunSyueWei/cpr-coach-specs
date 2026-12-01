# CPR Coach

A SPECS (Spectacles) Lens that coaches CPR practice on a manikin or pillow. You pinch to place a life-size chest marker in your space. Start shows an 8–10 cm mid-sternum target and a 110 bpm beat (AHA range 100–120). Each pinch on the target is a compression. A panel beside the chest shows rate, count, and time. After a cycle you get a switch-rescuer reminder; at the end, a score card.

This is a training aid, not a medical device. It makes no certification claim. Depth and force are not sensed; the 5–6 cm depth cue is a labeled coached stand-in.

Built for the [Learn AR with SPECS](https://learn-specs.devpost.com/) Devpost hackathon (Round 2) with the official `plan-lens` skill, Snap CLAD, and the Lens Studio MCP, in Lens Studio 5.25.1.

## Requirements

- Lens Studio 5.25+ (Apple silicon build used: 5.25.1)
- This project opened in Lens Studio (target platform: Spectacles)
- Optional: Claude Code with the `lens-studio` MCP and the `ls-clad` plugin, for rebuilds and LEAF runs

## Open the project

1. Open `Base Template 2.esproj` (or the `.esproj` at the repo root) in Lens Studio.
2. Set I'm Building For = SPECS if asked. Preview device: SPECS 27, Interactive Preview.
3. If the LEAF plugin asks for permissions (filesystem, asset_library, push_to_device), choose **Trust and Load**.
4. Press Play in Preview. Clicking in Interactive Preview is a pinch.

You do not need a Snap login to preview this Lens; meshes are procedural.

## Try the loop

1. Pinch the placement plane to drop the 35 × 50 cm chest marker.
2. Pinch **Start**. The target and 110 bpm rings plus click should appear within about half a second.
3. Pinch the chest target in time with the beat. The rate should land in 100–120 (green); outside that band it turns amber.
4. After a preview-shortened cycle of 10 compressions (standing in for 30), a switch-rescuer reminder appears.
5. Pinch **Stop**, or finish the last cycle, to hide the beat and see the score card (rate, count, time, coaching note, and the training-stand-in disclaimer).

## Tests

LEAF scenarios live in `Assets/Tests/`, one file per done criterion, registered in `LeafIndex.ts`.

| Done criterion | Scenario id |
| --- | --- |
| 1. Target and 110 bpm beat after Start | `dc1-start-target-beat` |
| 2. Rate in 100–120 and count increments | `dc2-rate-count` |
| 3. Switch-rescuer reminder after a cycle | `dc3-switch-rescuer` |
| 4. Stop shows a readable score card | `dc4-stop-score-card` |
| 4. Cycle end shows the score card | `dc4b-cycle-end-score-card` |
| 5. Before Start: no beat, no score card | `dc5-before-start` |

They are meant to be run **serially** in Lens Studio Preview through the Lens Studio MCP (`run_leaf_scenario`, not on-device unless a SPECS is connected). Two full preview rounds (before and after polish) passed 6/6 on 2026-12-01. See `devpost/build-report.md`.

Before any **on-device** LEAF run, add this as the first line of `Assets/Tests/LeafIndex.ts`:

```ts
require('LensStudio:InternetModule');
```

Then recompile and push to a device on the same Wi-Fi network.

## Repo layout

- `Assets/Scripts/` — TypeScript controllers and UI
- `Assets/Tests/` — LEAF scenarios
- `Assets/Icons/`, `Assets/GeneratedSFX/`, `Assets/Materials/`
- `devpost/` — design brief, build report, video shot list, write-up draft
- `.agents/skills/plan-lens/` — official contest skill pack (keep this)

Editor-helper packages such as Bitmoji 3D and AiPreview agents may appear locally; they are not part of the experience and should stay untracked.

## Submission notes

- New work after 2026-11-10, planned with `npx skills add challengepost/learn-specs --all -y`, built through CLAD + Lens Studio MCP.
- Official write-up is English only. See `devpost/` for the planning docs and drafts.

## Demo video

Public YouTube demo (1:51, under 3 minutes), including a screen recording of the Lens Studio Preview:

- Video: https://youtu.be/EIoqO9MZqEM
- Thumbnail: https://i.ytimg.com/vi/EIoqO9MZqEM/hqdefault.jpg

[![CPR Coach demo](https://i.ytimg.com/vi/EIoqO9MZqEM/hqdefault.jpg)](https://youtu.be/EIoqO9MZqEM)

## AI use and media credits

This project was planned with the official Devpost Learn `plan-lens` skill pack (documents in `devpost/`) and built in Lens Studio through Snap CLAD and the Lens Studio MCP, with a coding agent (Claude Code). Official Lens Studio templates and the Spectacles Interaction Kit and UI Kit are used as permitted starter tools. No pre-existing project code was imported beyond those templates, kits, and the skill pack.

The contest demo video uses a Meta AI (Muse) synthesized voiceover. The music and sound effects were synthesized in code. It does not include third-party copyrighted music or trademarked material.

## License and medical disclaimer

This project is a hackathon training prototype. It is not a medical device and does not certify CPR skill. Follow official CPR guidance from a qualified instructor or organization such as the AHA or Red Cross when you practice on a manikin or in a class.
