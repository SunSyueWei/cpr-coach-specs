# CPR Coach

> **Differences from the public video (recorded before the 2026-12-03 content polish).** The video may describe the switch reminder as "30 compressions" and the target as "mid-sternum". This draft uses the checked guidance: swap compressors about every 2 minutes; press the center of the chest (lower half of the breastbone). Sources: `devpost/cpr-content-sources.md`.

When Parkinson’s patients freeze, a line on the floor can get them walking again. When someone starts CPR, the same idea applies in reverse: the guidance has to appear on the chest, at real size, and then get out of the way. CPR Coach is a SPECS Lens for a person kneeling beside a manikin or a pillow. It marks the compression point, plays a 110 bpm beat (AHA recommended range 100–120), counts compressions and time, reminds you to switch rescuers, and ends with a score card.

## Inspiration

Phone metronome apps pull your eyes and one hand off the patient. Tape on a manikin is always there, so it stops teaching. We wanted the cue to live where the hands already are, to appear when a cycle starts, and to leave when the session ends. The Lens is a training aid, not a medical device, and it makes no certification claim.

## What it does

- **Place once.** Pinch to drop a life-size chest marker on a table or the floor in your space.
- **Start.** A target (8–10 cm) at the center of the chest (lower half of the breastbone) appears on the marker and a 110 bpm visual ring plus click begins.
- **Compress.** Each pinch on the target is a compression. The rate and count sit beside the chest, in view while you look down. An adult 5–6 cm depth range is coached as a labeled stand-in; the preview cannot sense force.
- **Switch.** After a cycle a reminder appears on or near the chest. Real CPR swaps compressors about every 2 minutes (roughly 5 cycles of 30 compressions and 2 breaths); the preview shortens this to a 10-compression cycle.
- **Stop or finish.** The beat hides. A score card in front of you shows average rate, count, and time. The rate turns green inside 100–120 per minute and amber outside it, with a one-line note ("Great pace", "Push faster", "Slow down a little"). Gaps over 2 s count as pauses, not slow compressions, and a pause of 10 s or more gets its own note. The live rate beside the chest uses the same colors.

Before Start, nothing but placement and Start is shown. That is deliberate: a cue that never turns off stops working.

## How I built it

The project was planned with the Devpost `plan-lens` skill, which wrote `devpost/design-brief.md`. Snap’s CLAD agents then built the Lens in Lens Studio through the Lens Studio MCP, using the Spectacles Interaction Kit and UI Kit so mouse clicks in Interactive Preview and LEAF tests map to pinches.

Preview cannot recognize a real chest, so placement uses a World Query hit or an obvious table-height placement plane, and each compression is a pinch on the target. Meshes are procedural (marker, target, rings) so the build does not depend on signed-in AI asset generation. Core timing and scoring live in TypeScript (`CprCoachBeatController`, `CprCoachState`, and related controllers) so the same rules can be tested.

## Challenges

SPECS has a narrow field of view. A stats panel 15 cm off a centered chest can clip, so the layout keeps the target, rate panel, and Stop in the downward look. The additive display will not show dark fills, so outlines and text stay light. Runtime audit in this pass was blocked once by a TypeScript compile race while the LEAF plugin was importing, and LEAF itself presents a “Trust and Load” plugin-permission dialog that has to be accepted in the editor before automated tests can finish.

## Accomplishments

A complete onboarding-to-score-card loop is authored in the scene at real-world scale, with all five done criteria covered by six LEAF scenarios (`Assets/Tests/`, one file per criterion), and all six pass in the Lens Studio preview. Audio cues (beat, tap, buttons, switch chime, session complete) are in the project. The design brief is approved and the repo carries the planning `devpost/` folder required by the hackathon.

## What I learned

Good AR for this task is mostly about when to show nothing, and about placing numbers in centimetres and degrees, not in “screen space.” A beat that you can hear still works when the rings leave the narrow view. Anything the preview cannot sense must be a labeled stand-in, or the demo will over-claim.

## What's next

Run the same LEAF scenarios on a SPECS device (they have only run in preview so far), then try the loop with CPR trainers. Spots that persist between sessions, and real depth sensing, stay out of scope until they can be shown honestly.

## Built with

clad, leaf, lens-studio, lens-studio-mcp, specs, interaction-kit, ui-kit, typescript, claude-code
