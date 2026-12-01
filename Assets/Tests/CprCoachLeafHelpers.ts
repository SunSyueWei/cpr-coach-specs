// Shared helpers for CPR Coach LEAF scenarios — one per done criterion in devpost/design-brief.md.
// Drives the real IK Interactables (PlacementPlane, SetupStartButton, ChestTarget, HudStopButton)
// with DefaultLeafInteractor; reads state from global.cprCoach (CprCoachMain's LEAF surface)
// and from the Text components actually rendered under the UI roots.
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep, nextFrame} from "Leaf.lspkg/Utils/common/Utils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"

export const BEAT_MS = 60000 / 110 // ~545 ms, the 110 bpm pace

export function coach(): any {
  const c = (global as any).cprCoach
  if (!c) throw new Error("global.cprCoach not found — CprCoachMain did not start")
  return c
}

export async function pinch(ix: DefaultLeafInteractor, name: string): Promise<void> {
  const target = findInteractablesByName(name, undefined, true)[0]
  if (!target) throw new Error(`Interactable "${name}" not found or not enabled`)
  await ix.trigger(target)
}

export function textsUnder(rootName: string): string[] {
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

export async function placeAndStart(ix: DefaultLeafInteractor): Promise<void> {
  await pinch(ix, "PlacementPlane")
  await sleep(300)
  expect(coach().getState()).toBe("PLACED")
  await pinch(ix, "Btn-Start")
}

// Compress `n` times at ~110 bpm: trigger, then wait out the rest of the beat interval.
export async function compressAtPace(ix: DefaultLeafInteractor, n: number, after = -1): Promise<number> {
  if (after >= 0) await sleep(Math.max(0, BEAT_MS - (getTime() - after) * 1000))
  let t0 = -1
  for (let i = 0; i < n; i++) {
    t0 = getTime()
    print(`[pace] pinch ${i + 1}/${n} count=${coach().getCount()} reminder=${coach().isSwitchReminderVisible()}`)
    await pinch(ix, "ChestTarget")
    const spentMs = (getTime() - t0) * 1000
    if (i < n - 1) await sleep(Math.max(0, BEAT_MS - spentMs))
  }
  return t0 // start time of the last pinch, so a follow-up can keep the pace
}

