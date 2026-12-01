import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep, nextFrame} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {BEAT_MS, coach, pinch, textsUnder, placeAndStart, compressAtPace} from "./CprCoachLeafHelpers"

// DC4: pinching Stop hides the beat and shows a readable score card with rate, count and time.
@component
export class DC4StopShowsScoreCard extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    await sleep(1500)
    await placeAndStart(ix)
    await sleep(300)
    await compressAtPace(ix, 6)
    await sleep(300)
    await pinch(ix, "Btn-Stop")
    await sleep(300)
    expect(coach().getState()).toBe("SCORE")
    expect(coach().isBeatActive()).toBe(false)
    expect(findSceneObjectByName("BeatRingVisual").isEnabledInHierarchy).toBe(false)
    expect(coach().isTargetVisible()).toBe(false)
    expect(coach().isScoreCardVisible()).toBe(true)
    const lines = textsUnder("ScoreCard")
    print(`[DC4] score card text: ${lines.join(" | ")}`)
    expect(lines.some((t) => /^Average rate: \d+ bpm$/.test(t))).toBe(true)
    expect(lines.some((t) => t === "Compressions: 6")).toBe(true)
    expect(lines.some((t) => /^Time: \d+:\d\d$/.test(t))).toBe(true)
    // Paced at ~110 bpm, so the coaching note must report the in-range band.
    expect(lines.some((t) => t.startsWith("Great pace"))).toBe(true)
  }
}
