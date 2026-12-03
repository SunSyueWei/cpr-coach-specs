// CprCoachPlacementController — owns surface placement for the CPR mannequin:
// a PlacementPlane (table stand-in) tapped via IK pinch, plus an optional World Query
// hit test on device. Emits onPlaced(worldPos). Must not touch UI, audio or state.

import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"
import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {InteractorEvent} from "InteractionKit.lspkg/Core/Interactor/InteractorEvent"
import {InteractionManager} from "InteractionKit.lspkg/Core/InteractionManager/InteractionManager"
import {Interactor, InteractorInputType, InteractorTriggerType} from "InteractionKit.lspkg/Core/Interactor/Interactor"

const GRID_W = 60 // cm along X
const GRID_D = 40 // cm along Z
const GRID_STEP = 10
const LINE_W = 0.3
const WQ_RAY_LEN = 500

@component
export class CprCoachPlacementController extends BaseScriptComponent {
  @input placementPlane: SceneObject
  @input useWorldQuery: boolean = true
  @input @widget(new ColorWidget()) gridColor: vec4 = new vec4(0.75, 0.85, 0.9, 0.35)
  @input baseMaterial: Material

  private onPlacedEvent = new Event<vec3>()
  public readonly onPlaced: PublicApi<vec3> = this.onPlacedEvent.publicApi()

  private enabledFlag = true
  private interactable: Interactable | null = null
  private hitSession: HitTestSession | null = null
  private worldQueryUnavailable = false
  private lastTrigger = new Map<Interactor, number>()

  onAwake(): void {
    if (!this.placementPlane || !this.baseMaterial) {
      print("[CprCoachPlacementController] Missing @input placementPlane or baseMaterial — placement disabled.")
      return
    }

    const collider = this.placementPlane.createComponent("Physics.ColliderComponent") as ColliderComponent
    const box = Shape.createBoxShape()
    box.size = new vec3(200, 1, 200)
    collider.shape = box
    collider.fitVisual = false

    this.interactable = this.placementPlane.createComponent(Interactable.getTypeName()) as Interactable

    this.buildGrid()

    this.createEvent("OnStartEvent").bind(() => this.onStart())
    this.createEvent("UpdateEvent").bind(() => this.onUpdate())
  }

  setPlacementEnabled(enabled: boolean): void {
    this.enabledFlag = enabled
    if (this.placementPlane) this.placementPlane.enabled = enabled
  }

  isPlacementEnabled(): boolean {
    return this.enabledFlag
  }

  private onStart(): void {
    this.interactable.onTriggerStart.add((e: InteractorEvent) => {
      if (!this.enabledFlag) return
      const p =
        e.interactor?.targetHitInfo?.hit?.position ??
        e.interactor?.planecastPoint ??
        this.placementPlane.getTransform().getWorldPosition()
      this.emit(p)
    })
  }

  private onUpdate(): void {
    if (!this.enabledFlag || !this.useWorldQuery || this.worldQueryUnavailable) return
    if (!this.hitSession) {
      try {
        const wq = require("LensStudio:WorldQueryModule") as WorldQueryModule
        const opts = HitTestSessionOptions.create()
        opts.filter = true
        this.hitSession = wq.createHitTestSessionWithOptions(opts)
      } catch (err) {
        // Editor preview has no World Query; the plane path covers placement there.
        this.worldQueryUnavailable = true
        print("[CprCoachPlacementController] World Query unavailable: " + err)
        return
      }
    }

    for (const it of InteractionManager.getInstance().getInteractorsByType(InteractorInputType.All)) {
      const prev = this.lastTrigger.get(it) ?? 0
      const now = it.currentTrigger
      this.lastTrigger.set(it, now)
      const pinchStart = (prev & InteractorTriggerType.Pinch) === 0 && (now & InteractorTriggerType.Pinch) !== 0
      if (!pinchStart || it.targetHitInfo) continue // targeting an Interactable: plane path / UI handles it
      const start = it.startPoint
      const dir = it.direction
      if (!start || !dir) continue
      this.hitSession.hitTest(start, start.add(dir.uniformScale(WQ_RAY_LEN)), (hit) => {
        // Keep the real surface height (floor or table); only the plane stand-in snaps to planeY.
        if (hit && hit.normal.y > 0.7 && this.enabledFlag) this.onPlacedEvent.invoke(hit.position)
      })
    }
  }

  private emit(p: vec3): void {
    const planeY = this.placementPlane.getTransform().getWorldPosition().y
    this.onPlacedEvent.invoke(new vec3(p.x, planeY, p.z))
  }

  private buildGrid(): void {
    const gridObj = global.scene.createSceneObject("PlacementGrid")
    gridObj.setParent(this.placementPlane)

    const mat = this.baseMaterial.clone()
    mat.mainPass.baseColor = this.gridColor
    mat.mainPass.twoSided = true

    const b = new MeshBuilder([
      {name: "position", components: 3},
      {name: "normal", components: 3},
    ])
    b.topology = MeshTopology.Triangles
    b.indexType = MeshIndexType.UInt16

    const verts: number[] = []
    const idx: number[] = []
    const quad = (x0: number, z0: number, x1: number, z1: number) => {
      const base = verts.length / 6
      verts.push(x0, 0, z0, 0, 1, 0, x1, 0, z0, 0, 1, 0, x1, 0, z1, 0, 1, 0, x0, 0, z1, 0, 1, 0)
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2)
    }
    const hw = GRID_W / 2
    const hd = GRID_D / 2
    const h = LINE_W / 2
    for (let x = -hw; x <= hw; x += GRID_STEP) quad(x - h, -hd, x + h, hd) // lines along Z
    for (let z = -hd; z <= hd; z += GRID_STEP) quad(-hw, z - h, hw, z + h) // lines along X

    b.appendVerticesInterleaved(verts)
    b.appendIndices(idx)
    b.updateMesh()

    const rmv = gridObj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual
    rmv.mesh = b.getMesh()
    rmv.mainMaterial = mat
  }
}
