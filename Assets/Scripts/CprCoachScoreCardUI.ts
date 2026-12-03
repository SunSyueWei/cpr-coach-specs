// CprCoachScoreCardUI — passive end-of-session score card (fixed Frame, no buttons).
// Renders what showScoreCard() pushes; holds no domain state beyond the last pushed values.

import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"
import {
  FlexAlign,
  FlexJustify,
  addButton,
  addRowText,
  applyTextRole,
  contentHost,
  dynamicText,
  flexColumn,
  flexRow,
  makeFixedFrame,
  obj,
  TextRole
} from "./UIKitHelpers"
import {rateBand, LONG_PAUSE_SEC} from "./CprCoachState"

const VIEW_DISTANCE_CM = 80
const BUTTON_ROW_CM = 5
const GREEN = new vec4(0.55, 1, 0.6, 1)
const AMBER = new vec4(1, 0.8, 0.4, 1)
const CYAN = new vec4(0.6, 0.95, 1, 1)
const LIGHT = new vec4(0.85, 0.9, 0.9, 1)

// Coaching note per rate band (training feedback only, not a medical assessment).
const NOTES = {
  none: "Too few compressions to measure a rate",
  slow: "Push faster - aim for 100-120 per minute",
  good: "Great pace - inside 100-120 per minute",
  fast: "Slow down a little - aim for 100-120 per minute"
}

// A long hands-off pause outranks the pace note: the fix is "fewer pauses", not "push faster".
function noteFor(avgRateBpm: number, longestPauseSec: number): string {
  if (longestPauseSec >= LONG_PAUSE_SEC) {
    return `Long pause (${Math.round(longestPauseSec)} s) - keep pauses under ${LONG_PAUSE_SEC} s`
  }
  return NOTES[rateBand(avgRateBpm)]
}

type ScoreData = {avgRateBpm: number; count: number; elapsedSec: number; longestPauseSec?: number}

function pad2(n: number): string {
  return n < 10 ? "0" + n : "" + n
}

function findByName(o: SceneObject, name: string): SceneObject | null {
  if (o.name === name) return o
  for (let i = 0; i < o.getChildrenCount(); i++) {
    const hit = findByName(o.getChild(i), name)
    if (hit) return hit
  }
  return null
}

@component
export class CprCoachScoreCardUI extends BaseScriptComponent {
  @input
  @allowUndefined
  scoreCard: SceneObject

  @input
  @hint("Frame inner size (cm)")
  innerSize: vec2 = new vec2(30, 20)

  private practiceAgainEvent = new Event<void>()
  readonly onPracticeAgainPressed: PublicApi<void> = this.practiceAgainEvent.publicApi()

  private root: SceneObject | null = null
  private rateText: Text | null = null
  private countText: Text | null = null
  private timeText: Text | null = null
  private noteText: Text | null = null
  private avgRate = 0
  private longestPause = 0
  private lines: string[] = ["Average rate: -- bpm", "Compressions: 0", "Time: 0:00"]

  onAwake(): void {
    this.root = this.scoreCard ?? this.resolveRoot("ScoreCard")
    if (!this.root) {
      print("[CprCoachScoreCardUI] root ScoreCard not found")
      return
    }

    let trophy: Texture | null = null
    try {
      trophy = requireAsset("../Icons/trophy.png") as Texture
    } catch (e) {
      print("[CprCoachScoreCardUI] WARN trophy icon missing, header is text-only")
    }

    const w = this.innerSize.x > 0 ? this.innerSize.x : 30
    // Extra height for the Practice again button row.
    const h = (this.innerSize.y > 0 ? this.innerSize.y : 20) + BUTTON_ROW_CM
    const panel = obj(this.root, "ScoreFrame")
    const frame = makeFixedFrame(panel)
    frame.onInitialized.add(() => {
      frame.innerSize = new vec2(w, h)
      this.build(contentHost(frame.content), w - 2, h - 2, trophy)
      this.applyLines()
    })

    this.root.enabled = false
    print("[CprCoachScoreCardUI] ready")
  }

  showScoreCard(data: ScoreData, worldPos: vec3, faceToward: vec3): void {
    if (!this.root) return
    this.lines = this.format(data)
    this.avgRate = data.avgRateBpm
    this.longestPause = data.longestPauseSec || 0
    this.applyLines()
    const t = this.root.getTransform()
    t.setWorldPosition(worldPos)
    let d = faceToward.sub(worldPos)
    d = new vec3(d.x, d.y, d.z)
    if (d.length > 1e-4) t.setWorldRotation(quat.lookAt(d.normalize(), vec3.up()))
    this.root.enabled = true
  }

  hideScoreCard(): void {
    if (this.root) this.root.enabled = false
  }

  isScoreCardVisible(): boolean {
    return this.root ? this.root.enabled : false
  }

  /** The three value lines joined with "\n" (for LEAF assertions). */
  getScoreText(): string {
    return this.lines.join("\n")
  }

  private format(d: ScoreData): string[] {
    const rate = d.avgRateBpm > 0 ? `${Math.round(d.avgRateBpm)}` : "--"
    const s = Math.max(0, d.elapsedSec || 0)
    return [
      `Average rate: ${rate} bpm`,
      `Compressions: ${Math.max(0, Math.round(d.count || 0))}`,
      `Time: ${Math.floor(s / 60)}:${pad2(Math.floor(s % 60))}`
    ]
  }

  private applyLines(): void {
    if (this.rateText) this.rateText.text = this.lines[0]
    if (this.countText) this.countText.text = this.lines[1]
    if (this.timeText) this.timeText.text = this.lines[2]
    const band = rateBand(this.avgRate)
    if (this.rateText) this.rateText.textFill.color = band === "good" ? GREEN : band === "none" ? LIGHT : AMBER
    if (this.noteText) this.noteText.text = noteFor(this.avgRate, this.longestPause)
  }

  private text(parent: SceneObject, value: string, role: TextRole, w: number, h: number, color: vec4): Text {
    const t = dynamicText(parent, value, role, w, h, color)
    applyTextRole(t, role, VIEW_DISTANCE_CM) // dynamicText sizes for 110 cm; card is read at 80 cm
    return t
  }

  private build(host: SceneObject, w: number, h: number, trophy: Texture | null): void {
    const col = flexColumn(host, w, h, {gap: 0.6, padY: 0.5, justify: FlexJustify.Center, align: FlexAlign.Center})

    const header = flexRow(col, w, 3.6, {gap: 1, justify: FlexJustify.Center, align: FlexAlign.Center})
    if (trophy) addRowText(header, "", "Body", 3, 3, "center", trophy).leadingIconSize = 2.6
    this.text(header, "Session complete", "Title2", 18, 3.6, GREEN)

    this.rateText = this.text(col, this.lines[0], "Title2", w, 3, LIGHT)
    this.noteText = this.text(col, NOTES.none, "Headline2", w, 2.2, LIGHT)
    this.countText = this.text(col, this.lines[1], "Title2", w, 3, CYAN)
    this.timeText = this.text(col, this.lines[2], "Title2", w, 3, CYAN)
    this.text(col, "Training stand-in - not medical certification", "Caption", w, 2, LIGHT)
    addButton(col, "Practice again", 15, 4.5, () => this.practiceAgainEvent.invoke(), {
      variant: {shape: "Capsule", style: "Primary"}
    })
  }

  private resolveRoot(name: string): SceneObject | null {
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
      const hit = findByName(global.scene.getRootObject(i), name)
      if (hit) return hit
    }
    return null
  }
}
