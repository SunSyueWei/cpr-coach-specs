# CPR Coach — Devpost submission (English)

Copy the sections below into the Learn AR with SPECS Devpost form. Official materials are English only. This is a draft for review; do not submit until you are ready.

> **Content note (2026-12-03).** This draft follows the checked guidance: compressors swap about every 2 minutes, and the target is the center of the chest (lower half of the breastbone). Sources: `devpost/cpr-content-sources.md`.This draft follows the checked guidance instead: compressors swap about every 2 minutes, and the target is the center of the chest (lower half of the breastbone). The pause note on the score card is newer than the video. If the video calls the Lens "hands-free", read it as "pinch-driven": you pinch to place, start, count each compression, and stop. Sources: `devpost/cpr-content-sources.md`.

**Project name:** CPR Coach

**Tagline:** A CPR practice coach that lives on the chest, at real size, in your space. You pinch to place it, start, count each compression, and stop.

**Built with (tags):** clad, leaf, lens-studio, lens-studio-mcp, specs, interaction-kit, ui-kit, typescript, claude-code

---

## Inspiration

When Parkinson’s patients freeze, a line on the floor can get them walking again. When someone starts CPR, the same idea applies in reverse: the guidance has to appear on the chest, at real size, and then get out of the way.

Phone metronome apps pull your eyes and one hand off the patient. Tape on a manikin is always there, so it stops teaching. We wanted a cue that lives where the hands already are, appears when a cycle starts, and leaves when the session ends. CPR Coach is a training aid for practice on a manikin or a pillow — not a medical device — and it makes no certification claim.

## What it does

You pinch to place a life-size chest marker (about 35 × 50 cm, labeled as a stand-in) on a table or the floor in your space. Pinching Start shows an 8–10 cm target at the center of the chest (lower half of the breastbone) and starts a 110 bpm beat: pulsing rings plus an audible click (AHA recommended range 100–120 compressions per minute).

Each pinch on the target counts as one compression. A panel beside the chest — not on your face — shows the live rate, the count, the elapsed time, and an adult 5–6 cm depth cue labeled as a coached stand-in (the preview cannot sense force). The live rate is green inside 100–120 per minute and amber outside it, so you can read it at a glance while you keep looking down.

After each cycle a switch-rescuer reminder appears (real CPR swaps compressors about every 2 minutes, roughly 5 cycles of 30 compressions and 2 breaths; the preview shortens this to a 10-compression cycle). It appears on or near the chest, with a chime. If the chest leaves the narrow SPECS field of view, an arrow points back to it.

Pinching Stop, or finishing the last cycle, hides the beat and shows a score card about 80 cm in front of you, slightly below eye level: average rate (same green/amber band), count, time, and a one-line coaching note such as “Great pace - inside 100-120 per minute.” Gaps longer than 2 s count as pauses, not slow compressions, and a pause of 10 s or more gets its own note, because the fix is fewer pauses, not faster pushing. The card also says “Training stand-in - not medical certification.” Before Start, nothing but placement and Start is shown. A cue that never turns off stops working.

## How I built it

The project was planned with the official Devpost `plan-lens` skill, which wrote `devpost/design-brief.md`. Snap’s CLAD agents then built the Lens in Lens Studio 5.25.1 through the Lens Studio MCP, using Claude Code (Opus) and the Spectacles Interaction Kit and UI Kit. Mouse clicks in Interactive Preview and LEAF tests both map to pinches, so the same loop can be demonstrated without glasses and tested automatically.

Preview cannot recognize a real chest, so placement uses a World Query hit or a clear table-height plane, and each compression is a pinch on the target. Meshes are procedural (marker, target, rings), so the build does not depend on signed-in AI asset generation. Core timing and scoring live in TypeScript (`CprCoachBeatController`, `CprCoachState`, and related controllers) so the same rules can be tested. Five done criteria from the brief have LEAF scenarios in `Assets/Tests/` (six scenarios, including a cycle-end variant of the score card). They were run serially in Lens Studio Preview through the MCP. Two full rounds — before and after a design polish — both passed 6/6.

## Challenges I ran into

SPECS has a narrow field of view. A stats panel 15 cm off a centered chest can clip, so the layout keeps the target, rate panel, and Stop in the downward look. The additive display will not show dark fills reliably, so outlines and text stay light, and rate feedback uses bright green and amber rather than dark color chips.

Runtime audit was blocked once by a TypeScript compile race while the LEAF plugin was importing, and LEAF itself presents a “Trust and Load” plugin-permission dialog that has to be accepted in the editor before automated tests can finish. Thin cyan lines also showed at the score card's edges. They turned out to be the chest-marker outline behind the card, so the marker now hides when the card appears and the end card reads as a product, not an editor widget.

## Accomplishments that I'm proud of

A complete onboarding-to-score-card loop is in the scene at real-world scale, with five done criteria covered by LEAF and all six preview scenarios passing after polish. The design is deliberately quiet before Start, runs on pinches during the cycle (each compression is a pinch on the target; nothing detects your hands pressing), and is honest about what the preview cannot sense. The rate band is defined once and used both on the chest HUD and on the score card, including a coaching note that still makes no medical claim.

## What I learned

Good AR for this task is mostly about when to show nothing, and about placing numbers in centimetres and degrees, not in “screen space.” A beat you can hear still works when the rings leave the narrow view. Anything the preview cannot sense must be a labeled stand-in, or the demo will over-claim. Automated LEAF tests only count if they exercise the same pinch path the wearer will use.

## What's next

Try the loop on SPECS with trainers once a device is available (on-device LEAF needs an InternetModule require in the test index first). Comfort at kneeling distance, and reading the text on real glasses, are still unproven. Persistent placement spots between sessions, and real depth or force sensing, stay out of scope until they can be shown honestly. The Lens remains a training aid, not a certification tool.
