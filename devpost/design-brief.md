---
status: approved
---

# Design brief: CPR Coach

> **Content corrections (2026-12-03).** This approved brief is kept in the learner's words. Where it differs from the checked guidance in `devpost/cpr-content-sources.md`, the guidance wins: (1) "mid-sternum" means the center of the chest, lower half of the breastbone; (2) the 5–6 cm depth is for adults (about 5 cm for children and 4 cm for infants); (3) "after 30 compressions" for the switch-rescuer reminder should read "about every 2 minutes (about 5 cycles of 30 compressions and 2 breaths)"; the preview's 10-compression cycle stands in for that interval; (4) "leaves the body free so both hands can keep compressing" and "Hands stay on the chest" describe the design goal, not the build: the build has no hand tracking for compressions, and you pinch to place the marker, press Start, count each compression (a pinch on the target), and press Stop. The public demo video was recorded before these corrections.

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment
The user is kneeling beside a person or manikin, looking down at the chest. A hand-sized target sits on the chest at real size. Metronome rings or bars appear around the compression area. Hands stay on the chest; eyes stay on the patient, not on a phone.

CPR Coach is a SPECS Lens that guides a person through CPR on a manikin or pillow in front of them. It marks the compression point on the chest at real size, shows a 110 bpm visual and audio beat (AHA recommended range 100–120), displays compression count and elapsed time, reminds the user to switch rescuers, and ends with a score card.

## Why it belongs on glasses
- Uses: shares your view, draws in the world, leaves your body free.
- Why it's better than the phone or laptop version: It shares the user's view of the chest, draws guidance in the world at real size where the hands already are, and leaves the body free so both hands can keep compressing.

## Product or overlay
- Type: overlay: it responds to something real (a real chest or manikin).
- What the real version would sense: the real chest of a person or manikin, and compression depth/force.
- Stand-in for the preview: Preview cannot recognize a real chest or measure compression depth, so use a stand-in: the user first places a life-size chest marker on a table or the floor in the preview room (pinch to place). Each compression in preview is a pinch or click on the chest target. Depth is taught as a 5–6 cm coached range and must be labeled a stand-in / feel unproven. Do not pretend the preview can sense force.

## Where things live
- Where the user is looking during the main task: down at the chest, kneeling beside it, about 40–60 cm away.
- Chest marker (stand-in): life-size chest marker placed by pinch on a table or the floor, about 35 x 50 cm (default), light outline so it shows on the additive display.
- Chest target: an 8–10 cm circle on the placed marker, mid-sternum.
- Beat rings: on or around the chest, about 40–60 cm from the kneeling user, looking down. Rings pulse out to about 20 cm across on each beat (default).
- Rate and count: beside the chest, not stuck to the face; in view while looking down at the task. Panel about 12 x 8 cm (default), about 15 cm to the side of the target (default), tilted to face the kneeling user, text at least 2 cm tall (default). Shows rate (bpm), compression count, elapsed time, and the 5–6 cm depth cue labeled as a coached range (stand-in).
- Switch-rescuer reminder: on or near the chest, just above the target, about 15 x 6 cm (default).
- Score card: after the session, in front of the user at about 80 cm, a little below eye level (about 15 cm below (default)), large enough to read: about 30 x 20 cm (default). Shows rate, count, and time.
- Start button: beside the placed marker, about 8 cm across (default).
- Stop button: beside the rate and count panel during CPR, about 8 cm across (default).

## Hands and input
- Place the chest marker: pinch on the table or floor.
- Start: pinch the Start button.
- Each compression: pinch the chest target.
- Stop: pinch the Stop button.
- No custom two-hand gestures (preview cannot show them).
- Targets are big and highlight when aimed at.
- Voice (if any) and the button that does the same job: voice is optional; if voice is used, there must be a button that does the same job (Start and Stop buttons always exist).

## When things show
- Placement and Start controls: show before Start (no beat, no score card); hide when Start is pinched.
- Chest target, beat (110 bpm rings plus audible click), rate, count and time: show during CPR only; hide after Stop or end of cycle.
- Switch-rescuer reminder: appears on or near the chest after 30 compressions (or a preview-shortened cycle of 10 compressions (default)); hides after about 3 s (default).
- Score card: appears after Stop or end of cycle, when the beat hides.
- If something needs attention out of view: the audible beat keeps playing, and a small arrow points back toward the chest.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. After placing the chest stand-in and pinching Start, a compression target is visible on the stand-in within 0.5 s and a 110 bpm beat is audible or visible.
2. Pinching the chest target about 10 times at a pace near 110 bpm shows a rate in the 100–120 range and increments the compression count.
3. After 30 compressions (or a preview-shortened cycle), a switch-rescuer reminder appears on or near the chest.
4. Pinching Stop or ending the cycle hides the beat and shows a readable score card with rate, count, and time.
5. Before Start, there is no beat and no score card; only placement and Start controls.

## Out of scope
- Real force or depth sensing.
- Live camera recognition of a real person.
- A two-person shared Lens.
- A full AED voice protocol.
- Memory across sessions.
- Any claim of medical certification.

## Risks and open questions
- Preview stand-ins for placement and each compression.
- Depth coaching is feel unproven on real glasses.
- SPECS narrow field of view means guidance must stay in the downward look at the chest, not at face-locked UI.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
