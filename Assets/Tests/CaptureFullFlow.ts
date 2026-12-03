import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {coach, pinch, textsUnder, compressAtPace} from "./CprCoachLeafHelpers"

// Capture helper (not a done criterion): drives the whole flow for a screen recording and prints
// "[CAPTURE] <step> t=<s>" so steps can be lined up with the video. Stays under 30 compressions
// (maxCycles 3 x cycleLength 10) so only Stop ends the session.
@component
export class CaptureFullFlow extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    const t0 = getTime()
    const mark = (step: string) => print(`[CAPTURE] ${step} t=${(getTime() - t0).toFixed(1)}`)
    mark("begin")
    await sleep(1500)

    await pinch(ix, "PlacementPlane")
    mark(`placed (119/AED hint) placementVisible=${coach().isPlacementVisible()}`)
    expect(coach().isPlacementVisible()).toBe(true)
    await sleep(3000)

    await pinch(ix, "Btn-Start")
    mark("start")
    await sleep(500)

    await compressAtPace(ix, 10)
    mark("10th compression (switch reminder)")
    expect(coach().isSwitchReminderVisible()).toBe(true)
    while (coach().isSwitchReminderVisible()) await sleep(100)
    mark("switch reminder hidden")

    await compressAtPace(ix, 5)
    mark("5 more compressions done, pause begins")
    await sleep(11500)
    mark("pause ends")
    await compressAtPace(ix, 5)
    mark("5 more compressions done")
    await sleep(500)

    await pinch(ix, "Btn-Stop")
    await sleep(300)
    const lines = textsUnder("ScoreCard")
    mark(`score card: ${lines.join(" | ")}`)
    expect(lines.some((t) => t.startsWith("Long pause"))).toBe(true)
    await sleep(3000)

    await pinch(ix, "Btn-Practice again")
    await sleep(300)
    mark(`practice again -> ${coach().getState()}`)
    expect(coach().getState()).toBe("PLACED")
    await sleep(2000)
    mark("end")
  }
}
