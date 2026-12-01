// CprCoachBeatController — owns the 110 bpm metronome clock and the visible beat-ring pulse.
// Must not touch UI or audio: Main subscribes to onBeat and plays the click itself.
import Event, { PublicApi } from "InteractionKit.lspkg/Utils/Event"

const RING_RADIUS_CM = 4.5
const RING_HALF_WIDTH_CM = 0.35
const RING_SEGMENTS = 48
const BASE_DIAMETER_CM = 9
const MIN_ALPHA = 0.15

@component
export class CprCoachBeatController extends BaseScriptComponent {
  @input
  @widget(new SliderWidget(10, 30, 1))
  ringMaxDiameterCm: number = 20

  @input
  @widget(new ColorWidget())
  ringColor: vec4 = new vec4(1.0, 0.6, 0.6, 1.0)

  @input
  baseMaterial: Material

  private onBeatEvent = new Event<number>()
  public readonly onBeat: PublicApi<number> = this.onBeatEvent.publicApi()

  private mat: Material
  private ringObj: SceneObject
  private running = false
  private bpm = 110
  private beatCount = 0
  private nextBeatTime = 0
  private pulseStart = -1

  onAwake() {
    if (!this.baseMaterial) {
      print("[CprCoachBeatController] ERROR: baseMaterial input is not set; beat ring will not be built.")
    } else {
      this.mat = this.baseMaterial.clone()
      this.mat.mainPass.baseColor = this.ringColor
      this.ringObj = global.scene.createSceneObject("BeatRingVisual")
      this.ringObj.setParent(this.getSceneObject())
      const rmv = this.ringObj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual
      rmv.mesh = this.buildRingMesh()
      rmv.mainMaterial = this.mat
      this.ringObj.enabled = false
    }
    this.createEvent("UpdateEvent").bind(() => this.onUpdate())
  }

  start(bpm: number): void {
    this.bpm = bpm > 0 ? bpm : 110
    this.beatCount = 0
    this.nextBeatTime = getTime()
    this.pulseStart = -1
    this.running = true
    if (this.ringObj) this.ringObj.enabled = true
  }

  stop(): void {
    this.running = false
    this.pulseStart = -1
    if (this.ringObj) {
      this.ringObj.enabled = false
      this.applyPulse(0)
    }
  }

  isRunning(): boolean {
    return this.running
  }

  getBeatCount(): number {
    return this.beatCount
  }

  private onUpdate() {
    if (!this.running) return
    const now = getTime()
    const interval = 60 / this.bpm
    if (now >= this.nextBeatTime) {
      this.beatCount++
      this.nextBeatTime += interval
      // Fell more than one interval behind (hitch/pause): resync instead of burst-firing.
      if (this.nextBeatTime < now) this.nextBeatTime = now + interval
      this.pulseStart = now
      this.onBeatEvent.invoke(this.beatCount)
    }
    if (this.pulseStart >= 0 && this.ringObj) {
      const t = Math.min(1, (now - this.pulseStart) / (0.6 * interval))
      this.applyPulse(1 - (1 - t) * (1 - t))
    }
  }

  // e in [0,1] (already eased): 0 = rest ring, 1 = fully expanded and faded.
  private applyPulse(e: number) {
    const s = 1 + (this.ringMaxDiameterCm / BASE_DIAMETER_CM - 1) * e
    this.ringObj.getTransform().setLocalScale(new vec3(s, 1, s))
    const c = this.ringColor
    this.mat.mainPass.baseColor = new vec4(c.r, c.g, c.b, c.a + (MIN_ALPHA - c.a) * e)
  }

  // Flat annulus in local XZ (y=0); top and bottom faces emitted separately so it is double-sided.
  private buildRingMesh(): RenderMesh {
    const b = new MeshBuilder([
      { name: "position", components: 3 },
      { name: "normal", components: 3 },
    ])
    b.topology = MeshTopology.Triangles
    b.indexType = MeshIndexType.UInt16
    const rIn = RING_RADIUS_CM - RING_HALF_WIDTH_CM
    const rOut = RING_RADIUS_CM + RING_HALF_WIDTH_CM
    const verts: number[] = []
    const idx: number[] = []
    for (const ny of [1, -1]) {
      const base = verts.length / 6
      for (let i = 0; i <= RING_SEGMENTS; i++) {
        const a = (i / RING_SEGMENTS) * Math.PI * 2
        const ca = Math.cos(a)
        const sa = Math.sin(a)
        verts.push(rIn * ca, 0, rIn * sa, 0, ny, 0)
        verts.push(rOut * ca, 0, rOut * sa, 0, ny, 0)
      }
      for (let i = 0; i < RING_SEGMENTS; i++) {
        const i0 = base + i * 2
        const o0 = i0 + 1
        const i1 = i0 + 2
        const o1 = i0 + 3
        // Up-facing (+Y) is CCW seen from above: inner0 -> inner1 -> outer0; flip for the bottom set.
        if (ny > 0) idx.push(i0, i1, o0, o0, i1, o1)
        else idx.push(i0, o0, i1, o0, o1, i1)
      }
    }
    b.appendVerticesInterleaved(verts)
    b.appendIndices(idx)
    b.updateMesh()
    return b.getMesh()
  }
}
