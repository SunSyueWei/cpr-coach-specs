import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep, nextFrame} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {BEAT_MS, coach, pinch, textsUnder, placeAndStart, compressAtPace} from "./CprCoachLeafHelpers"

// DC5: before Start — no beat, no score card; only placement and Start controls.
@component
export class DC5BeforeStartOnlySetup extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    await sleep(1500)
    const check = (startVisible: boolean) => {
      expect(coach().isBeatActive()).toBe(false)
      expect(coach().getBeatCount()).toBe(0)
      expect(coach().isScoreCardVisible()).toBe(false)
      expect(coach().isTargetVisible()).toBe(false)
      expect(findSceneObjectByName("HudStatsPanel").isEnabledInHierarchy).toBe(false)
      expect(findSceneObjectByName("HudStopButton").isEnabledInHierarchy).toBe(false)
      expect(coach().isPlacementVisible()).toBe(true)
      expect(coach().isStartVisible()).toBe(startVisible)
    }
    expect(coach().getState()).toBe("IDLE")
    check(false)
    await pinch(ix, "PlacementPlane")
    await sleep(1500) // give a beat time to (wrongly) appear
    expect(coach().getState()).toBe("PLACED")
    check(true)
    // the chest target is not pinchable before Start
    expect(findInteractablesByName("ChestTarget", undefined, true).length).toBe(0)
  }
}
