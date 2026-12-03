// CprCoachSetupUI — passive view for the setup phase: placement hint panel + Start button.
// Renders what is pushed (placed / visibility / pose) and reports intent (onStartPressed).

import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"
import {
  addButton,
  applyTextRole,
  contentHost,
  contentOn,
  dynamicText,
  flexChild,
  flexRow,
  FlexAlign,
  FlexJustify,
  makeFixedFrame
} from "./UIKitHelpers"

const TEXT_NOT_PLACED = "Pinch a table or floor to place the chest (stand-in)"
const TEXT_PLACED = "Chest placed - pinch Start"
// Practice only; in a real emergency these come first (devpost/cpr-content-sources.md).
const TEXT_SAFETY = "Real emergency? Check for a response, call 119/911, and send someone for an AED first."
const SAFETY_HEIGHT_CM = 3
const SAFETY_OFFSET_CM = 3.5 // below the status row's centre line
const TEXT_COLOR = new vec4(1, 1, 1, 1)
const SAFETY_COLOR = new vec4(1, 0.85, 0.5, 1) // light amber: readable on the additive display
const VIEW_DISTANCE_CM = 85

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
    print("[CprCoachSetupUI] icon missing, text-only fallback: " + path)
    return undefined
  }
}

@component
export class CprCoachSetupUI extends BaseScriptComponent {
  @input @allowUndefined setupPlacementPanel: SceneObject
  @input @allowUndefined setupStartButton: SceneObject
  @input placementInnerSize: vec2 = new vec2(26, 8)
  @input startButtonSize: vec2 = new vec2(9, 4.5)

  private startPressedEvent = new Event<void>()
  readonly onStartPressed: PublicApi<void> = this.startPressedEvent.publicApi()

  private placementRoot: SceneObject | null = null
  private startRoot: SceneObject | null = null
  private statusText: Text | null = null
  private placed = false

  onAwake(): void {
    this.placementRoot = this.resolveRoot(this.setupPlacementPanel, "SetupPlacementPanel")
    this.startRoot = this.resolveRoot(this.setupStartButton, "SetupStartButton")
    const touchIcon = loadIcon("../Icons/touch_app.png", () => requireAsset("../Icons/touch_app.png"))
    const playIcon = loadIcon("../Icons/play_arrow.png", () => requireAsset("../Icons/play_arrow.png"))

    if (this.placementRoot) this.buildPlacementPanel(this.placementRoot, touchIcon)
    if (this.startRoot) {
      const w = this.startButtonSize.x > 0 ? this.startButtonSize.x : 9
      const h = this.startButtonSize.y > 0 ? this.startButtonSize.y : 4.5
      // No parent FlexLayout on the root -> the button sits at the root origin.
      addButton(this.startRoot, "Start", w, h, () => this.startPressedEvent.invoke(), {
        variant: {shape: "Capsule", style: "Primary"},
        leadingIcon: playIcon
      })
    }

    this.setPlacementVisible(true)
    this.setStartVisible(false)
    print("[CprCoachSetupUI] ready")
  }

  setPlacementVisible(visible: boolean): void {
    if (this.placementRoot) this.placementRoot.enabled = visible
  }

  setPlaced(placed: boolean): void {
    this.placed = placed
    if (this.statusText) this.statusText.text = placed ? TEXT_PLACED : TEXT_NOT_PLACED
  }

  setStartVisible(visible: boolean): void {
    if (this.startRoot) this.startRoot.enabled = visible
  }

  placeStart(worldPos: vec3, faceToward: vec3): void {
    if (!this.startRoot) return
    const t = this.startRoot.getTransform()
    t.setWorldPosition(worldPos)
    let d = faceToward.sub(worldPos)
    d = new vec3(d.x, d.y, d.z)
    if (d.length > 1e-4) t.setWorldRotation(quat.lookAt(d.normalize(), vec3.up()))
  }

  isPlacementVisible(): boolean {
    return this.placementRoot ? this.placementRoot.enabled : false
  }

  isStartVisible(): boolean {
    return this.startRoot ? this.startRoot.enabled : false
  }

  private resolveRoot(input: SceneObject | undefined, name: string): SceneObject | null {
    const root = input && !isNull(input) ? input : findByName(name)
    if (!root) print("[CprCoachSetupUI] root " + name + " not found")
    return root
  }

  private buildPlacementPanel(root: SceneObject, icon: Texture | undefined): void {
    const w = this.placementInnerSize.x > 0 ? this.placementInnerSize.x : 26
    const h = this.placementInnerSize.y > 0 ? this.placementInnerSize.y : 8
    const frame = makeFixedFrame(root)
    frame.onInitialized.add(() => {
      frame.innerSize = new vec2(w, h)
      const host = contentHost(root)
      const row = flexRow(host, w, h, {gap: 1, padX: 1, justify: FlexJustify.Center, align: FlexAlign.Center})
      const iconCm = 3
      if (icon) {
        flexChild(row, {w: iconCm, h: iconCm}, (cell) => {
          const ec = contentOn(cell, "", "Body", iconCm, iconCm, "center", icon)
          ec.leadingIconSize = iconCm * 0.8
        })
      }
      const textW = w - 2 - (icon ? iconCm + 1 : 0)
      const t = dynamicText(row, this.placed ? TEXT_PLACED : TEXT_NOT_PLACED, "Headline2", textW, h - 1, TEXT_COLOR)
      applyTextRole(t, "Headline2", VIEW_DISTANCE_CM)
      t.horizontalOverflow = HorizontalOverflow.Wrap
      this.statusText = t
      // Safety line: a separate text below the status row (host has no FlexLayout, so we place it by hand).
      const safety = dynamicText(host, TEXT_SAFETY, "Caption", w - 2, SAFETY_HEIGHT_CM, SAFETY_COLOR)
      applyTextRole(safety, "Caption", VIEW_DISTANCE_CM)
      safety.horizontalOverflow = HorizontalOverflow.Wrap
      const st = safety.getSceneObject().getTransform()
      const p = st.getLocalPosition()
      st.setLocalPosition(new vec3(p.x, p.y - SAFETY_OFFSET_CM, p.z))
    })
  }
}
