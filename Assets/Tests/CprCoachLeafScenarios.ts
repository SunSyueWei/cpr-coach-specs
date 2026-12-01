// LEAF scenarios for CPR Coach — one per done criterion in devpost/design-brief.md.
// Drives the real IK Interactables (PlacementPlane, SetupStartButton, ChestTarget, HudStopButton)
// with DefaultLeafInteractor; reads state from global.cprCoach (CprCoachMain's LEAF surface)
// and from the Text components actually rendered under the UI roots.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep, nextFrame} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"

const BEAT_MS = 60000 / 110 // ~545 ms, the 110 bpm pace

function coach(): any {
  const c = (global as any).cprCoach
  if (!c) throw new Error("global.cprCoach not found — CprCoachMain did not start")
  return c
}

async function pinch(ix: DefaultLeafInteractor, name: string): Promise<void> {
  const target = findInteractablesByName(name, undefined, true)[0]
  if (!target) throw new Error(`Interactable "${name}" not found or not enabled`)
  await ix.trigger(target)
}

function textsUnder(rootName: string): string[] {
  const out: string[] = []
  const walk = (o: SceneObject) => {
    if (!o.isEnabledInHierarchy) return
    const t = o.getComponent("Component.Text") as Text
    if (t) out.push(t.text)
    for (let i = 0; i < o.getChildrenCount(); i++) walk(o.getChild(i))
  }
  walk(findSceneObjectByName(rootName))
  return out
}

async function placeAndStart(ix: DefaultLeafInteractor): Promise<void> {
  await pinch(ix, "PlacementPlane")
  await sleep(300)
  expect(coach().getState()).toBe("PLACED")
  await pinch(ix, "SetupStartButton")
}

// Compress `n` times at ~110 bpm: trigger, then wait out the rest of the beat interval.
async function compressAtPace(ix: DefaultLeafInteractor, n: number): Promise<void> {
  for (let i = 0; i < n; i++) {
    const t0 = getTime()
    await pinch(ix, "ChestTarget")
    const spentMs = (getTime() - t0) * 1000
    if (i < n - 1) await sleep(Math.max(0, BEAT_MS - spentMs))
  }
}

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

// DC2: ~10 pinches near 110 bpm -> rate 100–120 shown, count increments.
@component
export class DC2RateAndCount extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    await sleep(1500)
    await placeAndStart(ix)
    await sleep(300)
    const c0 = coach().getCount()
    await compressAtPace(ix, 9) // 9 keeps us below the 10-compression switch cycle
    await sleep(100)
    const rate = coach().getRateBpm()
    print(`[DC2] count=${coach().getCount()} rate=${rate.toFixed(1)} HUD=${textsUnder("HudStatsPanel").join(" | ")}`)
    expect(coach().getCount() - c0).toBe(9)
    expect(rate >= 100 && rate <= 120).toBe(true)
    const hud = textsUnder("HudStatsPanel")
    expect(hud.some((t) => t === `${Math.round(rate)} bpm`)).toBe(true)
    expect(hud.some((t) => t === "9")).toBe(true)
    // the 10th compression still counts (cycle boundary)
    await sleep(BEAT_MS)
    await pinch(ix, "ChestTarget")
    await sleep(100)
    expect(coach().getCount() - c0).toBe(10)
    const rate10 = coach().getRateBpm()
    expect(rate10 >= 100 && rate10 <= 120).toBe(true)
  }
}

// DC3: after a (preview-shortened, 10) cycle the switch-rescuer reminder appears near the chest, then hides.
@component
export class DC3SwitchRescuerReminder extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    await sleep(1500)
    await placeAndStart(ix)
    await sleep(300)
    await compressAtPace(ix, 9)
    expect(coach().isSwitchReminderVisible()).toBe(false)
    await sleep(BEAT_MS)
    await pinch(ix, "ChestTarget")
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
    await pinch(ix, "HudStopButton")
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
  }
}

// DC4b: ending the cycle (maxCycles x cycleLength = 30 compressions) also ends the session.
@component
export class DC4bCycleEndShowsScoreCard extends Scenario {
  async run(): Promise<void> {
    const ix = new DefaultLeafInteractor()
    await sleep(1500)
    await placeAndStart(ix)
    await sleep(300)
    await compressAtPace(ix, 30)
    await sleep(300)
    expect(coach().getState()).toBe("SCORE")
    expect(coach().isBeatActive()).toBe(false)
    expect(coach().isScoreCardVisible()).toBe(true)
    expect(textsUnder("ScoreCard").some((t) => t === "Compressions: 30")).toBe(true)
  }
}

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
