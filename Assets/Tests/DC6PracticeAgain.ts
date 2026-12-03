import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {coach, pinch, placeAndStart, compressAtPace} from "./CprCoachLeafHelpers"

// DC6: after a session, "Practice again" on the score card returns to PLACED with a fresh count,
// keeps the chest marker where it was, and a second Start counts normally.
@component
export class DC6PracticeAgain extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    await sleep(1500)
    await placeAndStart(ix)
    await sleep(300)
    await compressAtPace(ix, 4)
    await sleep(300)
    await pinch(ix, "Btn-Stop")
    await sleep(300)
    expect(coach().getState()).toBe("SCORE")
    expect(coach().isScoreCardVisible()).toBe(true)
    const markerPos = findSceneObjectByName("ChestMarker").getTransform().getWorldPosition()

    await pinch(ix, "Btn-Practice again")
    await sleep(300)
    print(`[DC6] after Practice again: state=${coach().getState()} count=${coach().getCount()}`)
    expect(coach().getState()).toBe("PLACED")
    expect(coach().isScoreCardVisible()).toBe(false)
    expect(coach().isStartVisible()).toBe(true)
    expect(coach().isPlacementVisible()).toBe(true)
    expect(coach().isBeatActive()).toBe(false)
    expect(coach().isTargetVisible()).toBe(false)
    expect(coach().getCount()).toBe(0)
    expect(coach().getRateBpm()).toBe(0)
    expect(coach().getElapsedSec()).toBe(0)
    const marker = findSceneObjectByName("ChestMarker")
    expect(marker.isEnabledInHierarchy).toBe(true)
    expect(marker.getTransform().getWorldPosition().distance(markerPos) < 0.01).toBe(true)

    await pinch(ix, "Btn-Start")
    await sleep(300)
    expect(coach().getState()).toBe("CPR")
    await compressAtPace(ix, 3)
    await sleep(100)
    print(`[DC6] second session: count=${coach().getCount()}`)
    expect(coach().getCount()).toBe(3)
  }
}
