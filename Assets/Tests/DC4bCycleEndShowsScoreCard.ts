import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep, nextFrame} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {BEAT_MS, coach, pinch, textsUnder, placeAndStart, compressAtPace} from "./CprCoachLeafHelpers"

// DC4b: ending the cycle (maxCycles x cycleLength = 30 compressions) also ends the session.
@component
export class DC4bCycleEndShowsScoreCard extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    await sleep(1500)
    await placeAndStart(ix)
    await sleep(300)
    const tLast = await compressAtPace(ix, 29)
    await sleep(Math.max(0, BEAT_MS - (getTime() - tLast) * 1000))
    // The 30th pinch ends the session and hides ChestTarget mid-pinch (by design), so LEAF's
    // trigger() would wait forever for trigger-end: fire it without awaiting, then poll.
    const target = findInteractablesByName("ChestTarget", undefined, true)[0]
    ix.trigger(target).catch(() => {})
    const t0 = getTime()
    while (coach().getState() !== "SCORE" && getTime() - t0 < 2) await sleep(50)
    await sleep(300) // same settle time as DC4 before reading the card text
    print(`[DC4b] state=${coach().getState()} count=${coach().getCount()} beat=${coach().isBeatActive()} card=${coach().isScoreCardVisible()} text=${textsUnder("ScoreCard").join(" | ")}`)
    expect(coach().getState()).toBe("SCORE")
    expect(coach().isBeatActive()).toBe(false)
    expect(coach().isScoreCardVisible()).toBe(true)
    expect(textsUnder("ScoreCard").some((t) => t === "Compressions: 30")).toBe(true)
  }
}
