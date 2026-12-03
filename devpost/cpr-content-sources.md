# CPR content sources

Every CPR number or instruction that CPR Coach shows or claims, with the public page it was checked against (fetched 2026-12-03). Quotes are copied from the page. CPR Coach is a practice aid for a manikin or pillow, not a medical device; follow a certified course for real training.

## Pages that could not be read

The primary guideline pages blocked automated reading on 2026-12-03, so the quotes below come from secondary public pages that cite them. These were **not read**:

- AHA: https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support, `.../pediatric-basic-life-support`, `.../cpr-and-ecc-guidelines`, https://cpr.heart.org/en/cpr-courses-and-kits/hands-only-cpr (HTTP 403); https://www.ahajournals.org/doi/10.1161/CIR.0000000000001368 and `.../CIR.0000000000000916` (HTTP 403)
- ERC: https://www.resuscitationjournal.com/article/S0300-9572(21)00062-X/fulltext and `.../S0300-9572(25)00283-7/fulltext` (HTTP 403); https://www.cprguidelines.eu/ (HTTP 526). https://www.erc.edu/science-research/guidelines/guidelines-2025/guidelines-2025-english loaded but is an index page with no clinical text.
- American Red Cross: https://www.redcross.org/take-a-class/cpr/performing-cpr/cpr-steps and `.../learn-first-aid/adult-cpr` (HTTP 403)
- Taiwan: https://www.nfa.gov.tw/cht/index.php?code=list&ids=871 (redirect placeholder only); https://tw-aed.mohw.gov.tw/UploadContent/2021CPR.pdf (no readable text layer). No readable Taiwan page with depth, rate, or 叫叫CABD steps was found.

## Sources read

- [M-adult] MedlinePlus (NIH), "CPR - adult and child after onset of puberty": https://medlineplus.gov/ency/article/000013.htm — cites the 2025 AHA Guidelines, Part 7 (Adult BLS)
- [M-child] MedlinePlus, child CPR: https://medlineplus.gov/ency/article/000012.htm — cites 2025 AHA Part 6 (Pediatric BLS)
- [M-infant] MedlinePlus, "CPR - infant": https://medlineplus.gov/ency/article/000011.htm — cites 2025 AHA Part 6
- [SJA] St John Ambulance (UK), CPR: https://www.sja.org.uk/first-aid-advice/cpr/
- [WP] Wikipedia, Cardiopulmonary resuscitation: https://en.wikipedia.org/wiki/Cardiopulmonary_resuscitation (secondary source)
- [TW-AED] Taiwan MOHW AED site: https://tw-aed.mohw.gov.tw/content/4

## Claims

| Claim in CPR Coach | Source | Quote from the page | Where it appears in the project |
| --- | --- | --- | --- |
| Rate 100–120 compressions per minute (110 beat sits inside it) | [M-adult] | "Do 100 to 120 compressions per minute." | `Assets/Scripts/CprCoachState.ts` (`rateBand`), `CprCoachMain.ts` (`bpm` slider 100–120), `CprCoachScoreCardUI.ts` (notes), README, all `devpost/` docs |
| Same rate for children and infants | [M-child], [M-infant] | "Use a chest compression rate of 100 to 120 per minute." | not shown in the Lens (adult-only practice) |
| Adult depth 5–6 cm | [SJA]; [WP] | "to a depth of about five-six centimetres before releasing the pressure and allowing the chest to come back up." / "chest compressions for adults between 5 cm (2.0 in) and 6 cm (2.4 in) deep" | `CprCoachHudUI.ts` (`CAPTION`), README, `devpost/` docs |
| Adult depth at least 5 cm (AHA 2025 via NIH) | [M-adult] | "Press down about 2 inches (5 centimeters) into the chest." | same as above. The 6 cm upper limit was confirmed only from [SJA] and [WP], not from a readable AHA or ERC page. |
| Child and infant depth differ (about 5 cm and 4 cm) | [M-child], [M-infant] | "Press down on the child's chest so that it compresses about 2 inches (5 cm)." / "press down hard and fast on the infant's chest about 1 ½ inches (4 cm)." | not in the Lens; docs now say the 5–6 cm cue is for **adults** |
| Full recoil: let the chest come back up | [M-adult]; [WP] | "Let the chest rise completely after each compression." / "completely relaxing pressure between compressions" | added to docs ("let the chest fully rise"); not yet in the Lens HUD (needs a layout check in Lens Studio) |
| Keep pauses short (under 10 s) | [M-adult] | "Pauses in chest compressions for rescue breaths should be less than 10 seconds." | `CprCoachState.ts` (`LONG_PAUSE_SEC = 10`), score-card pause note in `CprCoachScoreCardUI.ts` |
| Swap compressors about every 2 minutes, not every 30 compressions | [M-adult]; [SJA] | "switch compressors every 2 minutes or after about 5 cycles of 30 compressions and 2 breaths" / "If there is a helper, you should swap every one to two minutes" | `CprCoachMain.ts` (`cycleLength`: preview-shortened 10), README, `devpost/` docs |
| 30 compressions then 2 breaths (single rescuer) | [M-adult] | "Give 30 chest compressions followed by 2 breaths" | docs mention the 30:2 cycle only to explain the 2-minute swap; the Lens practices compressions only |
| Hand position: center of the chest, lower half of the breastbone | [M-adult]; [WP]; [SJA] | "Place the heel of one hand in the center of the person's chest -- right between the nipples." / "the chest compressions push on the lower half of the sternum" / "put the heel of your hand on the middle of their chest" | target on `ChestMarker` (`CprCoachChestVisuals.ts`); docs used to say "mid-sternum", now "center of the chest (lower half of the breastbone)" |
| Check responsiveness, call the emergency number, use an AED as soon as possible | [M-adult] | "Check for responsiveness." / "If there is no response, Call 911 or the local emergency number." / "If an AED is available, use it as soon as possible." | README disclaimer; not in the Lens yet (needs a layout check in Lens Studio) |
| Taiwan: 119 and CPR+AED until EMTs arrive | [TW-AED] | "在119救護車與EMT尚未抵達之前持續進行CPR+AED" | README disclaimer. The 叫叫CABD wording could not be confirmed from a readable government page, so it is not used. |
| Hands-only CPR for untrained bystanders | none read | NOT FOUND on the pages read (AHA hands-only page returned 403) | not claimed anywhere |
| Target circle 8–10 cm, marker 35 × 50 cm, beat 110, reminder 3 s | design values | not guideline numbers | `CprCoachChestVisuals.ts`, `CprCoachMain.ts`, `devpost/design-brief.md` |
| "When Parkinson's patients freeze, a line on the floor can get them walking again" | none checked | not verified; this is not a CPR claim | `devpost/submission.md`, `devpost/project-writeup-draft.md` (opening line) |
