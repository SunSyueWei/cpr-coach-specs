// CprCoachMain — entry script on CprCoachRoot (top of hierarchy).
// Owns: the IDLE -> PLACED -> CPR -> SCORE state machine, event wiring between controllers and
// UI modules, the switch-rescuer reminder timer, the off-view arrow, and the LEAF surface
// (exposed as global.cprCoach). Training stand-in only: counts pinches, never senses force/depth.
// Expects @inputs: 4 controllers, 3 UI modules, ChestAnchor, Camera Object (wired by bootstrap).
// Must not: create UI text/UIKit components or build meshes (those live in *UI.ts / controllers).

import { CprCoachState, CprPhase } from "./CprCoachState"
import {
  START_OFFSET_CM,
  SCORE_AHEAD_CM,
  SCORE_BELOW_CM,
  ARROW_AHEAD_CM,
  ARROW_BELOW_CM,
  VIEW_HALF_ANGLE_DEG,
} from "./CprCoachSceneContracts"
import { CprCoachPlacementController } from "./CprCoachPlacementController"
import { CprCoachChestVisuals } from "./CprCoachChestVisuals"
import { CprCoachBeatController } from "./CprCoachBeatController"
import { CprCoachAudioController } from "./CprCoachAudioController"
import { CprCoachSetupUI } from "./CprCoachSetupUI"
import { CprCoachHudUI } from "./CprCoachHudUI"
import { CprCoachScoreCardUI } from "./CprCoachScoreCardUI"

@component
export class CprCoachMain extends BaseScriptComponent {
  @input debugColliders: boolean = false
  // DEMO ONLY: auto-plays a paced CPR flow for video capture. Leave off for tests and the shipped lens.
  @input demoAutoPlay: boolean = false


  @input @widget(new SliderWidget(100, 120, 1)) bpm: number = 110
  // Preview-shortened switch-rescuer cycle. Real CPR swaps compressors about every 2 minutes
  // (about 5 cycles of 30 compressions + 2 breaths), not after every 30 compressions.
  @input @hint("Compressions per preview cycle (stands in for the ~2-minute switch interval)") @widget(new SliderWidget(1, 30, 1)) cycleLength: number = 10
  @input @hint("0 = only Stop ends the session") @widget(new SliderWidget(0, 10, 1)) maxCycles: number = 3
  @input @widget(new SliderWidget(2, 10, 1)) rateWindow: number = 5
  @input @widget(new SliderWidget(1, 6, 0.5)) reminderSec: number = 3

  @input placement!: CprCoachPlacementController
  @input chestVisuals!: CprCoachChestVisuals
  @input beat!: CprCoachBeatController
  @input audio!: CprCoachAudioController
  @input setupUI!: CprCoachSetupUI
  @input hudUI!: CprCoachHudUI
  @input scoreCardUI!: CprCoachScoreCardUI
  @input chestAnchor!: SceneObject
  @input cameraObject!: SceneObject

  private state!: CprCoachState
  private started = false
  private cprStartTime = -1
  private targetShownTime = -1
  private reminderUntil = -1
  private lastElapsedShown = -1

  onAwake(): void {
    const missing = [
      "placement", "chestVisuals", "beat", "audio", "setupUI", "hudUI", "scoreCardUI", "chestAnchor", "cameraObject",
    ].filter((k) => !(this as any)[k])
    if (missing.length > 0) {
      print("CprCoachMain: required @input not wired: " + missing.join(", ") + ". Check bootstrap wiring.")
      return
    }
    this.state = new CprCoachState(this.cycleLength, this.maxCycles, this.rateWindow)
    ;(global as any).cprCoach = this
    this.createEvent("OnStartEvent").bind(() => this.onStart())
    this.createEvent("UpdateEvent").bind(() => this.onUpdate())
    if (this.debugColliders) this.setColliderDebugAll(this.getSceneObject(), true)
  }

  private onStart(): void {
    this.placement.onPlaced.add((p: vec3) => this.placeChestAt(p))
    this.chestVisuals.onTargetPinched.add(() => this.compress())
    this.setupUI.onStartPressed.add(() => this.start())
    this.hudUI.onStopPressed.add(() => this.stop())
    this.scoreCardUI.onPracticeAgainPressed.add(() => this.practiceAgain())
    this.beat.onBeat.add(() => this.audio.playBeat())

    // IDLE presentation: placement panel + PlacementPlane only.
    this.beat.stop()
    this.chestVisuals.setMarkerVisible(false)
    this.chestVisuals.setTargetVisible(false)
    this.hudUI.setHudVisible(false)
    this.hudUI.setSwitchRescuerVisible(false)
    this.hudUI.setArrow(false, vec3.zero(), 0)
    this.scoreCardUI.hideScoreCard()
    this.setupUI.setPlaced(false)
    this.setupUI.setStartVisible(false)
    this.setupUI.setPlacementVisible(true)
    this.placement.setPlacementEnabled(true)
    this.state.setPhase("IDLE")
    if (this.debugColliders) this.setColliderDebugAll(this.getSceneObject(), true)
    this.started = true
    if (this.demoAutoPlay) this.beginDemoPlayback()
  }

  // ---- Demo auto-play (video capture only; not used by scored LEAF tests) ----

  private demoRunning = false

  beginDemoPlayback(): void {
    if (this.demoRunning || !this.started) return
    this.demoRunning = true
    print("[CprCoach] DEMO AUTO-PLAY — video capture only, not a scored test")
    this.after(2.0, () => {
      const plane = this.placement.placementPlane
      const p = plane ? plane.getTransform().getWorldPosition() : new vec3(-7, -22, -85)
      this.placeChestAt(p)
      this.after(2.5, () => {
        this.start()
        this.after(2.5, () => this.demoCompressions())
      })
    })
  }

  private demoCompressions(): void {
    const slowSec = 0.8
    const beatSec = 60 / Math.max(1, this.bpm)
    let i = 0
    const step = () => {
      if (this.state.getPhase() !== "CPR") return
      this.compress()
      print("[CprCoach] DEMO compress " + (i + 1) + " rate=" + Math.round(this.state.getRateBpm()) + " reminder=" + this.isSwitchReminderVisible())
      i++
      if (i < 2) this.after(slowSec, step)
      else if (i < 10) this.after(beatSec, step)
      else {
        this.reminderUntil = getTime() + 5
        this.after(4.0, () => {
          if (this.state.getPhase() === "CPR") this.stop()
          print("[CprCoach] DEMO AUTO-PLAY complete")
          this.demoRunning = false
        })
      }
    }
    step()
  }

  private after(sec: number, fn: () => void): void {
    const ev = this.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent
    ev.bind(fn)
    ev.reset(sec)
  }

  // ---- Actions (same paths the pinch handlers use; LEAF calls these directly) ----

  placeChestAt(worldPos: vec3): void {
    const phase = this.state ? this.state.getPhase() : "IDLE"
    if (!this.started || (phase !== "IDLE" && phase !== "PLACED")) return
    this.chestAnchor.getTransform().setWorldPosition(worldPos)
    this.chestVisuals.setMarkerVisible(true)
    this.setupUI.setPlaced(true)
    this.setupUI.placeStart(worldPos.add(START_OFFSET_CM), this.cameraPos())
    this.setupUI.setStartVisible(true)
    this.state.setPhase("PLACED")
  }

  start(): void {
    if (!this.started || this.state.getPhase() !== "PLACED") return
    const now = getTime()
    this.audio.playClick()
    this.state.setPhase("CPR")
    this.state.beginSession(now)
    this.cprStartTime = now
    this.reminderUntil = -1
    this.lastElapsedShown = -1

    this.setupUI.setStartVisible(false)
    this.setupUI.setPlacementVisible(false)
    this.placement.setPlacementEnabled(false)

    this.chestVisuals.setTargetVisible(true)
    this.targetShownTime = now
    this.hudUI.placeAroundTarget(this.chestAnchor.getTransform().getWorldPosition(), this.cameraPos())
    this.hudUI.setRate(0)
    this.hudUI.setCount(0)
    this.hudUI.setElapsed(0)
    this.hudUI.setSwitchRescuerVisible(false)
    this.hudUI.setHudVisible(true)
    this.beat.start(this.bpm)
  }

  compress(): void {
    if (!this.started || this.state.getPhase() !== "CPR") return
    const now = getTime()
    this.audio.playTap()
    const r = this.state.recordCompression(now)
    this.hudUI.setCount(this.state.getCount())
    this.hudUI.setRate(Math.round(this.state.getRateBpm()))
    if (r.sessionEnded) {
      this.stop()
    } else if (r.cycleCompleted) {
      this.hudUI.setSwitchRescuerVisible(true)
      this.audio.playChime()
      this.reminderUntil = now + this.reminderSec
    }
  }

  stop(): void {
    if (!this.started || this.state.getPhase() !== "CPR") return
    const now = getTime()
    this.audio.playClick()
    this.state.endSession(now)
    this.state.setPhase("SCORE")
    this.beat.stop()
    this.reminderUntil = -1
    this.chestVisuals.setTargetVisible(false)
    // The score card sits right over the chest marker; its cyan outline otherwise pokes out at the card's edges.
    this.chestVisuals.setMarkerVisible(false)
    this.hudUI.setSwitchRescuerVisible(false)
    this.hudUI.setArrow(false, vec3.zero(), 0)
    this.hudUI.setHudVisible(false)

    const camT = this.cameraObject.getTransform()
    const camPos = camT.getWorldPosition()
    const fwd = this.flatForward(camT)
    const cardPos = camPos.add(fwd.uniformScale(SCORE_AHEAD_CM)).add(vec3.up().uniformScale(-SCORE_BELOW_CM))
    this.scoreCardUI.showScoreCard(
      {
        avgRateBpm: Math.round(this.state.getAverageRateBpm()),
        count: this.state.getCount(),
        elapsedSec: this.state.getElapsedSec(now),
        longestPauseSec: this.state.getLongestPauseSec(),
      },
      cardPos,
      camPos
    )
    this.audio.playComplete()
  }

  // Score card -> back to PLACED: same chest spot, fresh count/time/rate, Start shown again.
  practiceAgain(): void {
    if (!this.started || this.state.getPhase() !== "SCORE") return
    this.audio.playClick()
    this.scoreCardUI.hideScoreCard()
    this.state.reset()
    this.cprStartTime = -1
    this.targetShownTime = -1
    this.chestVisuals.setMarkerVisible(true)
    this.setupUI.setPlaced(true)
    this.setupUI.setPlacementVisible(true)
    this.setupUI.setStartVisible(true)
    this.placement.setPlacementEnabled(true)
    this.state.setPhase("PLACED")
  }

  // ---- Per-frame: elapsed clock, reminder timeout, off-view arrow ----

  private onUpdate(): void {
    if (!this.started || this.state.getPhase() !== "CPR") return
    const now = getTime()
    const elapsed = Math.floor(this.state.getElapsedSec(now))
    if (elapsed !== this.lastElapsedShown) {
      this.lastElapsedShown = elapsed
      this.hudUI.setElapsed(elapsed)
    }
    if (this.reminderUntil >= 0 && now >= this.reminderUntil) {
      this.reminderUntil = -1
      this.hudUI.setSwitchRescuerVisible(false)
    }
    this.updateArrow()
  }

  private updateArrow(): void {
    const camT = this.cameraObject.getTransform()
    const camPos = camT.getWorldPosition()
    const look = camT.back // camera looks down its local -Z
    const toTarget = this.chestVisuals.getTargetWorldPosition().sub(camPos)
    if (toTarget.length < 1e-3) return
    const angle = (look.angleTo(toTarget) * 180) / Math.PI
    if (angle <= VIEW_HALF_ANGLE_DEG) {
      this.hudUI.setArrow(false, vec3.zero(), 0)
      return
    }
    // Screen-plane direction to the target; arrow icon points down at 0 deg, +deg = CCW.
    const dx = toTarget.dot(camT.right)
    const dy = toTarget.dot(camT.up)
    const angleDeg = (Math.atan2(dx, -dy) * 180) / Math.PI
    const pos = camPos.add(look.uniformScale(ARROW_AHEAD_CM)).add(camT.up.uniformScale(-ARROW_BELOW_CM))
    this.hudUI.setArrow(true, pos, angleDeg)
  }

  private cameraPos(): vec3 {
    return this.cameraObject.getTransform().getWorldPosition()
  }

  private flatForward(camT: Transform): vec3 {
    const b = camT.back
    const flat = new vec3(b.x, 0, b.z)
    return flat.length > 1e-3 ? flat.normalize() : new vec3(0, 0, -1)
  }

  // ---- LEAF surface ----
  getState(): CprPhase { return this.state ? this.state.getPhase() : "IDLE" }
  getRateBpm(): number { return this.state ? this.state.getRateBpm() : 0 }
  getAverageRateBpm(): number { return this.state ? this.state.getAverageRateBpm() : 0 }
  getCount(): number { return this.state ? this.state.getCount() : 0 }
  getElapsedSec(): number { return this.state ? this.state.getElapsedSec(getTime()) : 0 }
  getBeatCount(): number { return this.started ? this.beat.getBeatCount() : 0 }
  getCprStartTime(): number { return this.cprStartTime }
  getTargetShownTime(): number { return this.targetShownTime }
  isTargetVisible(): boolean { return this.started && this.chestVisuals.isTargetVisible() }
  isBeatActive(): boolean { return this.started && this.beat.isRunning() }
  isScoreCardVisible(): boolean { return this.started && this.scoreCardUI.isScoreCardVisible() }
  isSwitchReminderVisible(): boolean { return this.started && this.hudUI.isSwitchRescuerVisible() }
  isStartVisible(): boolean { return this.started && this.setupUI.isStartVisible() }
  isPlacementVisible(): boolean { return this.started && this.setupUI.isPlacementVisible() }

  // Wireframes every collider under `obj` (debugColliders toggle).
  private setColliderDebugAll(obj: SceneObject, enable: boolean): void {
    const c = obj.getComponent("Physics.ColliderComponent") as ColliderComponent | null
    if (c) c.debugDrawEnabled = enable
    const b = obj.getComponent("Physics.BodyComponent") as ColliderComponent | null
    if (b) b.debugDrawEnabled = enable
    for (let i = 0; i < obj.getChildrenCount(); i++) this.setColliderDebugAll(obj.getChild(i), enable)
  }
}
