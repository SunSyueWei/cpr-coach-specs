import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep, nextFrame} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {BEAT_MS, coach, pinch, textsUnder, placeAndStart, compressAtPace} from "./CprCoachLeafHelpers"

// DC2: ~10 pinches near 110 bpm -> rate 100–120 shown, count increments.
@component
export class DC2RateAndCount extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    await sleep(1500)
    await placeAndStart(ix)
    await sleep(300)
    const c0 = coach().getCount()
    const tLast = await compressAtPace(ix, 9) // 9 keeps us below the 10-compression switch cycle
    await sleep(100)
    const rate = coach().getRateBpm()
    print(`[DC2] count=${coach().getCount()} rate=${rate.toFixed(1)} HUD=${textsUnder("HudStatsPanel").join(" | ")}`)
    expect(coach().getCount() - c0).toBe(9)
    expect(rate >= 100 && rate <= 120).toBe(true)
    const hud = textsUnder("HudStatsPanel")
    expect(hud.some((t) => t === `${Math.round(rate)} bpm`)).toBe(true)
    expect(hud.some((t) => t === "9")).toBe(true)
    // the 10th compression still counts (cycle boundary)
    await compressAtPace(ix, 1, tLast)
    await sleep(100)
    expect(coach().getCount() - c0).toBe(10)
    const rate10 = coach().getRateBpm()
    print(`[DC2] 10th rate=${rate10.toFixed(1)}`)
    expect(rate10 >= 100 && rate10 <= 120).toBe(true)
  }
}
