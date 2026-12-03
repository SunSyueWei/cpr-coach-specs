# CPR Coach — build report

Date: 2026-12-01 · Lens Studio 5.25.1 · Preview device: SPECS 27 (Interactive Preview)

## What was built

CPR Coach is a SPECS Lens for CPR practice on a manikin or pillow. You pinch to place a life-size chest marker (a stand-in, about 35 x 50 cm) on a table or the floor. Pinching Start shows an 8–10 cm target at the center of the chest (lower half of the breastbone) and starts a 110 bpm beat (pulsing rings plus a click). Each pinch on the target counts as one compression. A panel beside the chest shows the live rate, the count, the elapsed time, and an adult 5–6 cm depth cue labeled as a coached stand-in. After each cycle (10 compressions in preview, standing in for the real swap about every 2 minutes), a switch-rescuer reminder appears above the chest for about 3 s. If the chest leaves your view, an arrow points back to it. Pinching Stop, or finishing the last cycle, hides the beat and shows a score card about 80 cm in front of you.

Interaction uses Interaction Kit and UI Kit, so mouse clicks in Interactive Preview and LEAF interactors both work as pinches. All meshes are procedural. The Lens makes no medical-certification claim, and the score card says "Training stand-in - not medical certification".

## Done criteria with LEAF tests

All five done criteria from `devpost/design-brief.md` have LEAF scenarios in `Assets/Tests/`, one file per criterion. They are registered in `LeafIndex.ts`, and shared steps live in `CprCoachLeafHelpers.ts`.

| Done criterion | Scenario id | File |
| --- | --- | --- |
| 1. Target visible within 0.5 s of Start, 110 bpm beat | dc1-start-target-beat | DC1StartShowsTargetAndBeat.ts |
| 2. ~10 pinches near 110 bpm → rate in 100–120, count increments | dc2-rate-count | DC2RateAndCount.ts |
| 3. Switch-rescuer reminder after a (preview-shortened) cycle | dc3-switch-rescuer | DC3SwitchRescuerReminder.ts |
| 4. Stop hides beat, shows readable score card | dc4-stop-score-card | DC4StopShowsScoreCard.ts |
| 4. Cycle end hides beat, shows score card | dc4b-cycle-end-score-card | DC4bCycleEndShowsScoreCard.ts |
| 5. Before Start: no beat, no score card, only placement + Start | dc5-before-start | DC5BeforeStartOnlySetup.ts |

## LEAF preview runs

Every run was in the Lens Studio preview, one at a time, through the Lens Studio MCP (`run_leaf_scenario`, `onDevice: false`). TypeScript was recompiled through the MCP before each round, and every compile succeeded.

**Round 1 (before polish):** 6 scenarios found, 6 succeeded.

**Round 2 (after polish, final):**

| Scenario | Outcome | Detail |
| --- | --- | --- |
| dc1-start-target-beat | ✅ succeeded | — |
| dc2-rate-count | ✅ succeeded | — |
| dc3-switch-rescuer | ✅ succeeded | — |
| dc4-stop-score-card | ✅ succeeded | Now also checks that the "Great pace" coaching note shows at ~110 bpm |
| dc4b-cycle-end-score-card | ✅ succeeded | — |
| dc5-before-start | ✅ succeeded | — |

No scenario failed or timed out, so no failure investigation was needed. A preview startup log check after the polish showed no script errors (only engine depth-format and material-batcher warnings).

## Polish changes

- **Rate feedback in color (light colors only, for the additive display).** The live rate beside the chest and the average rate on the score card turn green inside 100–120 per minute and amber outside it. Before any rate exists, the HUD shows red and the score card shows light gray. The 100–120 band is defined once, in `rateBand()` in `CprCoachState.ts`.
- **Coaching note on the score card.** One line under the rate: "Great pace - inside 100-120 per minute", "Push faster - aim for 100-120 per minute", "Slow down a little - aim for 100-120 per minute", or "Too few compressions to measure a rate". It is training feedback only and makes no medical assessment.
- **Larger score-card values.** Rate, count, and time moved from Headline1 to Title2 type, so they read more easily at 80 cm. This was checked in a runtime capture of the score card.
- **Test coverage for the polish.** DC4 now asserts the in-range coaching note.

Already in place from the earlier build, and checked against the brief: placement-first onboarding with a "stand-in" label; real-scale placement in centimeters; the depth cue labeled as a coached stand-in; pinch-only input with Start and Stop buttons; an off-view arrow back to the chest; and light text on the additive display.

## Content polish (2026-12-03)

- CPR numbers and wording were checked against public sources; see `devpost/cpr-content-sources.md`. The docs now say "center of the chest (lower half of the breastbone)" instead of "mid-sternum", label the 5–6 cm cue as adult, and describe the switch-rescuer reminder as a stand-in for swapping about every 2 minutes.
- `CprCoachState` now skips gaps longer than 2 s when it computes the rate, so a pause no longer reads as "Push faster". It also tracks the longest pause. The score card shows "Long pause (N s) - keep pauses under 10 s" when a pause reached 10 s; otherwise the note is unchanged.
- World Query placement (device only) now keeps the real surface height instead of snapping to the stand-in plane's height.
- The pure logic in `CprCoachState.ts` has no Lens API dependency and can be checked with plain Node outside Lens Studio. **The LEAF scenarios have not been re-run after these changes**; that needs Lens Studio.

## Leftover risks

- **On-device testing was skipped because no SPECS device was connected.** All results above come from the preview only. Before any on-device LEAF run, add `require('LensStudio:InternetModule');` to `LeafIndex.ts`.
- **Comfort and feel are unproven.** This includes real hand tracking at kneeling distance, panel placement in the narrow SPECS field of view, and reading the text on real glasses.
- **Depth and force are not sensed.** The 5–6 cm cue is a labeled coached range. Each compression is a pinch, not a real press.
- **The preview cycle is 10 compressions.** In real CPR, compressors swap about every 2 minutes (about 5 cycles of 30 compressions and 2 breaths), not after every 30 compressions.
- **Thin cyan lines at the score card's edges** showed in early captures. They were first taken for UI Kit Frame handles, but they were the chest-marker outline behind the card. A later commit hides the marker when the card appears (`CprCoachMain.stop()`).
- **Uncommitted editor-helper packages.** `Packages/AiPreviewAgentInspect.lspkg`, `AiPreviewAgentInteract.lspkg`, and `Bitmoji 3D.lsc` sit untracked in the working tree and were left alone. Leave them out of the commit if they are only editor helpers.
