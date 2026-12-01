import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep, nextFrame} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {BEAT_MS, coach, pinch, textsUnder, placeAndStart, compressAtPace} from "./CprCoachLeafHelpers"

// DC3: after a (preview-shortened, 10) cycle the switch-rescuer reminder appears near the chest, then hides.
@component
export class DC3SwitchRescuerReminder extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    await sleep(1500)
    await placeAndStart(ix)
    await sleep(300)
    const tLast = await compressAtPace(ix, 9)
    expect(coach().isSwitchReminderVisible()).toBe(false)
    await compressAtPace(ix, 1, tLast)
    await sleep(100)
    expect(coach().getCount()).toBe(10)
    expect(coach().isSwitchReminderVisible()).toBe(true)
    const popup = findSceneObjectByName("HudSwitchRescuerPopup")
    expect(popup.isEnabledInHierarchy).toBe(true)
    const d = popup.getTransform().getWorldPosition()
      .distance(findSceneObjectByName("ChestTarget").getTransform().getWorldPosition())
    print(`[DC3] popup-to-target distance = ${d.toFixed(1)} cm`)
    expect(d < 25).toBe(true) // "on or near the chest"
    await sleep(3500)
    expect(coach().isSwitchReminderVisible()).toBe(false)
    expect(coach().getState()).toBe("CPR")
  }
}
