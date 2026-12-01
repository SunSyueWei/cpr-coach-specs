// CprCoachHudUI — passive view for the compression phase: stats panel, Stop button,
// "switch rescuers" popup and off-view chest arrow. Renders what is pushed, reports onStopPressed.

import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"
import {
  addButton,
  addColumnText,
  addContentToElement,
  addRowText,
  applyTextRole,
  contentHost,
  contentOn,
  dynamicText,
  flexColumn,
  flexRow,
  FlexAlign,
  FlexJustify,
  makeFixedFrame,
  obj,
  roleSize,
  TextRole
} from "./UIKitHelpers"
import {rateBand} from "./CprCoachState"

const VIEW_DISTANCE_CM = 85
const WHITE = new vec4(1, 1, 1, 1)
const LIGHT_CYAN = new vec4(0.6, 0.95, 1, 1)
const SOFT_RED = new vec4(1, 0.45, 0.45, 1)
const GOOD_GREEN = new vec4(0.55, 1, 0.6, 1)
const AMBER = new vec4(1, 0.8, 0.4, 1)

// Light colors only (additive display): green inside 100–120 bpm, amber outside, red before any rate.
function rateColor(bpm: number): vec4 {
  const b = rateBand(bpm)
  return b === "good" ? GOOD_GREEN : b === "none" ? SOFT_RED : AMBER
}
const CAPTION = "Depth 5–6 cm (coached range, stand-in)"

function findByName(name: string): SceneObject | null {
  const walk = (o: SceneObject): SceneObject | null => {
    if (o.name === name) return o
    for (let i = 0; i < o.getChildrenCount(); i++) {
      const hit = walk(o.getChild(i))
      if (hit) return hit
    }
    return null
  }
  for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
    const hit = walk(global.scene.getRootObject(i))
    if (hit) return hit
  }
  return null
}

// requireAsset needs a literal path at the call site, so callers pass a thunk.
function loadIcon(path: string, load: () => Asset): Texture | undefined {
  try {
    return load() as Texture
  } catch (e) {
    print("[CprCoachHudUI] icon missing, text-only fallback: " + path)
    return undefined
  }
}

function formatRate(bpm: number): string {
  return bpm > 0 ? `${Math.round(bpm)} bpm` : "-- bpm"
}

function formatTime(seconds: number): string {
  const s = Math.max(0, seconds)
  const ss = Math.floor(s % 60)
  return Math.floor(s / 60) + ":" + (ss < 10 ? "0" : "") + ss
}

function poseFacing(root: SceneObject, pos: vec3, faceToward: vec3): void {
  const t = root.getTransform()
  t.setWorldPosition(pos)
  let d = faceToward.sub(pos)
  d = new vec3(d.x, d.y, d.z)
  if (d.length > 1e-4) t.setWorldRotation(quat.lookAt(d.normalize(), vec3.up()))
}

function orDefault(v: vec3, fallback: vec3): vec3 {
  return v && v.length > 0 ? v : fallback
}

@component
export class CprCoachHudUI extends BaseScriptComponent {
  @input @allowUndefined hudStatsPanel: SceneObject
  @input @allowUndefined hudStopButton: SceneObject
  @input @allowUndefined hudSwitchRescuerPopup: SceneObject
  @input @allowUndefined hudOffViewArrow: SceneObject
  @input @allowUndefined cameraObject: SceneObject
  @input statsOffset: vec3 = new vec3(16, 13, 0)
  @input stopOffset: vec3 = new vec3(16, 30, 0)
  @input popupOffset: vec3 = new vec3(0, 12, 4)
  @input statsInnerSize: vec2 = new vec2(16, 12)
  @input popupInnerSize: vec2 = new vec2(17, 7)
  @input stopButtonSize: vec2 = new vec2(9, 4.5)

  private stopPressedEvent = new Event<void>()
  readonly onStopPressed: PublicApi<void> = this.stopPressedEvent.publicApi()

  private statsRoot: SceneObject | null = null
  private stopRoot: SceneObject | null = null
  private popupRoot: SceneObject | null = null
  private arrowRoot: SceneObject | null = null
  private camera: SceneObject | null = null
  private arrowBaseRot: quat | null = null

  // Cached values: the stats Frame builds its text asynchronously on first enable.
  private rateText: Text | null = null
  private countText: Text | null = null
  private timeText: Text | null = null
  private rateValue = formatRate(0)
  private rateBpm = 0
  private countValue = "0"
  private timeValue = formatTime(0)

  onAwake(): void {
    this.statsRoot = this.resolveRoot(this.hudStatsPanel, "HudStatsPanel")
    this.stopRoot = this.resolveRoot(this.hudStopButton, "HudStopButton")
    this.popupRoot = this.resolveRoot(this.hudSwitchRescuerPopup, "HudSwitchRescuerPopup")
    this.arrowRoot = this.resolveRoot(this.hudOffViewArrow, "HudOffViewArrow")

    if (this.statsRoot) {
      this.buildStats(this.statsRoot, {
        rate: loadIcon("../Icons/favorite.png", () => requireAsset("../Icons/favorite.png")),
        count: loadIcon("../Icons/tag.png", () => requireAsset("../Icons/tag.png")),
        time: loadIcon("../Icons/timer.png", () => requireAsset("../Icons/timer.png")),
        depth: loadIcon("../Icons/straighten.png", () => requireAsset("../Icons/straighten.png"))
      })
    }
    if (this.stopRoot) {
      const w = this.stopButtonSize.x > 0 ? this.stopButtonSize.x : 9
      const h = this.stopButtonSize.y > 0 ? this.stopButtonSize.y : 4.5
      // No parent FlexLayout on the root -> the button sits at the root origin.
      addButton(this.stopRoot, "Stop", w, h, () => this.stopPressedEvent.invoke(), {
        variant: {shape: "Capsule", style: "Secondary"},
        leadingIcon: loadIcon("../Icons/stop_circle.png", () => requireAsset("../Icons/stop_circle.png"))
      })
    }
    if (this.popupRoot) this.buildPopup(this.popupRoot, loadIcon("../Icons/swap_horiz.png", () => requireAsset("../Icons/swap_horiz.png")))
    if (this.arrowRoot) this.buildArrow(this.arrowRoot, loadIcon("../Icons/arrow_downward.png", () => requireAsset("../Icons/arrow_downward.png")))

    this.setHudVisible(false)
    print("[CprCoachHudUI] ready")
  }

  placeAroundTarget(targetWorldPos: vec3, faceToward: vec3): void {
    if (this.statsRoot) {
      poseFacing(this.statsRoot, targetWorldPos.add(orDefault(this.statsOffset, new vec3(16, 13, 0))), faceToward)
    }
    if (this.stopRoot) {
      poseFacing(this.stopRoot, targetWorldPos.add(orDefault(this.stopOffset, new vec3(16, 30, 0))), faceToward)
    }
    if (this.popupRoot) {
      poseFacing(this.popupRoot, targetWorldPos.add(orDefault(this.popupOffset, new vec3(0, 12, 4))), faceToward)
    }
  }

  setHudVisible(visible: boolean): void {
    if (this.statsRoot) this.statsRoot.enabled = visible
    if (this.stopRoot) this.stopRoot.enabled = visible
    if (!visible) {
      this.setSwitchRescuerVisible(false)
      if (this.arrowRoot) this.arrowRoot.enabled = false
    }
  }

  setRate(bpm: number): void {
    this.rateValue = formatRate(bpm)
    this.rateBpm = bpm
    if (this.rateText) {
      this.rateText.text = this.rateValue
      this.rateText.textFill.color = rateColor(bpm)
    }
  }

  setCount(count: number): void {
    this.countValue = `${Math.max(0, Math.round(count))}`
    if (this.countText) this.countText.text = this.countValue
  }

  setElapsed(seconds: number): void {
    this.timeValue = formatTime(seconds)
    if (this.timeText) this.timeText.text = this.timeValue
  }

  setSwitchRescuerVisible(visible: boolean): void {
    if (this.popupRoot) this.popupRoot.enabled = visible
  }

  setArrow(visible: boolean, worldPos: vec3, angleDeg: number): void {
    if (!this.arrowRoot) return
    this.arrowRoot.enabled = visible
    if (!visible) return
    const t = this.arrowRoot.getTransform()
    t.setWorldPosition(worldPos)
    const cam = this.findCamera()
    if (cam) {
      let d = cam.getTransform().getWorldPosition().sub(worldPos)
      d = new vec3(d.x, d.y, d.z)
      if (d.length > 1e-4) this.arrowBaseRot = quat.lookAt(d.normalize(), vec3.up())
    }
    // No camera: keep the last (or authored) facing, re-apply roll only.
    if (!this.arrowBaseRot) this.arrowBaseRot = t.getWorldRotation()
    // Roll about local +Z (toward the viewer): positive = counter-clockwise as seen by the viewer.
    const roll = quat.angleAxis((angleDeg * Math.PI) / 180, vec3.forward())
    t.setWorldRotation(this.arrowBaseRot.multiply(roll))
  }

  isHudVisible(): boolean {
    return this.statsRoot ? this.statsRoot.enabled : false
  }

  isSwitchRescuerVisible(): boolean {
    return this.popupRoot ? this.popupRoot.enabled : false
  }

  isArrowVisible(): boolean {
    return this.arrowRoot ? this.arrowRoot.enabled : false
  }

  private resolveRoot(input: SceneObject | undefined, name: string): SceneObject | null {
    const root = input && !isNull(input) ? input : findByName(name)
    if (!root) print("[CprCoachHudUI] root " + name + " not found")
    return root
  }

  private findCamera(): SceneObject | null {
    if (this.camera && !isNull(this.camera)) return this.camera
    this.camera = this.cameraObject && !isNull(this.cameraObject) ? this.cameraObject : findByName("Camera")
    return this.camera
  }

  private buildStats(
    root: SceneObject,
    icons: {rate?: Texture; count?: Texture; time?: Texture; depth?: Texture}
  ): void {
    const w = this.statsInnerSize.x > 0 ? this.statsInnerSize.x : 16
    const h = this.statsInnerSize.y > 0 ? this.statsInnerSize.y : 12
    const frame = makeFixedFrame(root)
    frame.onInitialized.add(() => {
      frame.innerSize = new vec2(w, h)
      const col = flexColumn(contentHost(root), w, h, {gap: 0.3, justify: FlexJustify.Center, align: FlexAlign.Stretch})
      const rowH = 3
      const labelW = w * 0.45
      const valueW = w - labelW - 1
      const row = (label: string, icon: Texture | undefined, value: string, color: vec4): Text => {
        const r = flexRow(col, w, rowH, {gap: 0.5, padX: 0.25, justify: FlexJustify.SpaceBetween, align: FlexAlign.Center})
        const ec = addRowText(r, label, "Headline1", labelW, rowH, "left", icon)
        ec.textSize = roleSize("Headline1", VIEW_DISTANCE_CM)
        if (icon) ec.leadingIconSize = 2
        const t = dynamicText(r, value, "Title1", valueW, rowH, color)
        applyTextRole(t, "Title1", VIEW_DISTANCE_CM)
        return t
      }
      this.rateText = row("Rate", icons.rate, this.rateValue, rateColor(this.rateBpm))
      this.countText = row("Count", icons.count, this.countValue, WHITE)
      this.timeText = row("Time", icons.time, this.timeValue, WHITE)
      const cap = addColumnText(col, CAPTION, "Caption", w, h - 3 * rowH - 1.2, "left", icons.depth)
      cap.textSize = roleSize("Caption", VIEW_DISTANCE_CM)
      if (icons.depth) cap.leadingIconSize = 1.4
    })
  }

  private buildPopup(root: SceneObject, icon: Texture | undefined): void {
    const w = this.popupInnerSize.x > 0 ? this.popupInnerSize.x : 17
    const h = this.popupInnerSize.y > 0 ? this.popupInnerSize.y : 7
    const frame = makeFixedFrame(root)
    frame.onInitialized.add(() => {
      frame.innerSize = new vec2(w, h)
      const role: TextRole = "Headline1"
      const ec = contentOn(contentHost(root), "Switch rescuers now", role, w, h, "center", icon)
      ec.textSize = roleSize(role, VIEW_DISTANCE_CM)
      if (icon) ec.leadingIconSize = 3
      ec.useTextColorOverride = true
      ec.textColorOverride = WHITE
    })
  }

  private buildArrow(root: SceneObject, icon: Texture | undefined): void {
    // Standalone ElementContent: icon stacked above the label (iconLayout "top"), no backing.
    const host = obj(root, "ArrowContent")
    const ec = addContentToElement(host, {
      text: icon ? "Chest" : "v Chest",
      leadingIcon: icon,
      iconLayout: "top",
      textSize: roleSize("Callout", VIEW_DISTANCE_CM),
      sizeOverride: new vec2(6, 7)
    })
    if (icon) ec.leadingIconSize = 4
    ec.useTextColorOverride = true
    ec.textColorOverride = LIGHT_CYAN
  }
}
