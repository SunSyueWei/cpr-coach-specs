import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {coach, placeAndStart, compressAtPace} from "./CprCoachLeafHelpers"

// Capture helper (not a done criterion): reach the real switch-rescuer reminder at ~110 bpm,
// then hold it on screen for 60 s so a Preview still can be taken (product default is 3 s).
@component
export class CaptureSwitchReminderHold extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    await sleep(1500)
    await placeAndStart(ix)
    await sleep(300)
    await compressAtPace(ix, 10)
    await sleep(100)
    expect(coach().isSwitchReminderVisible()).toBe(true)
    coach().reminderUntil = getTime() + 60
  }
}
