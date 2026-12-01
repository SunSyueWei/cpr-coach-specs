import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep, nextFrame} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {BEAT_MS, coach, pinch, textsUnder, placeAndStart, compressAtPace} from "./CprCoachLeafHelpers"

// DC1: after placing + Start, target visible within 0.5 s and a 110 bpm beat runs.
@component
export class DC1StartShowsTargetAndBeat extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    await sleep(1500)
    await placeAndStart(ix)
    const pressedAt = getTime()
    while (!coach().isTargetVisible() && getTime() - pressedAt < 0.5) await nextFrame()
    expect(coach().isTargetVisible()).toBe(true)
    expect(getTime() - pressedAt <= 0.5).toBe(true)
    expect(coach().getTargetShownTime() - coach().getCprStartTime() <= 0.5).toBe(true)
    expect(findSceneObjectByName("ChestTarget").isEnabledInHierarchy).toBe(true)

    expect(coach().isBeatActive()).toBe(true)
    const b0 = coach().getBeatCount()
    await sleep(3300) // 110 bpm * 3.3 s ≈ 6 beats
    const beats = coach().getBeatCount() - b0
    print(`[DC1] beats in 3.3 s = ${beats} (expect ~6 at 110 bpm)`)
    expect(beats >= 5 && beats <= 7).toBe(true)
    expect(findSceneObjectByName("BeatRingVisual").isEnabledInHierarchy).toBe(true)
  }
}
