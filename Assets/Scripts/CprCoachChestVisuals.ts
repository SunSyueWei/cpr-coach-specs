// CprCoachChestVisuals — owns the chest-marker outline and the pinchable chest target
// (procedural meshes + collider + IK Interactable). Must not touch UI, audio or state.
// Training stand-in only: there is no force or compression-depth sensing.

import Event, { PublicApi } from "InteractionKit.lspkg/Utils/Event";
import { Interactable } from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";

const LINE_WIDTH_CM = 0.8;
const CROSS_LEN_CM = 6;
const CROSS_WIDTH_CM = 0.5;
const DISC_SEGMENTS = 40;

@component
export class CprCoachChestVisuals extends BaseScriptComponent {
  @input
  markerSizeCm: vec2 = new vec2(35, 50);

  @input
  @widget(new SliderWidget(8, 10, 0.5))
  targetDiameterCm: number = 9;

  @input
  @widget(new ColorWidget())
  outlineColor: vec4 = new vec4(0.6, 0.95, 1.0, 1.0);

  @input
  @widget(new ColorWidget())
  targetColor: vec4 = new vec4(1.0, 0.55, 0.55, 1.0);

  @input
  baseMaterial: Material;

  @input
  chestMarker: SceneObject;

  @input
  chestTarget: SceneObject;

  private onTargetPinchedEvent = new Event<void>();
  public readonly onTargetPinched: PublicApi<void> = this.onTargetPinchedEvent.publicApi();

  private interactable: Interactable | null = null;
  private built = false;

  onAwake(): void {
    const missing: string[] = [];
    if (!this.baseMaterial) missing.push("baseMaterial");
    if (!this.chestMarker) missing.push("chestMarker");
    if (!this.chestTarget) missing.push("chestTarget");
    if (missing.length > 0) {
      print("[CprCoachChestVisuals] ERROR: missing @input(s): " + missing.join(", "));
      return;
    }

    const outlineMat = this.makeMaterial(this.outlineColor);
    const targetMat = this.makeMaterial(this.targetColor);

    // 1. Marker outline + centre cross on ChestMarker.
    const outlineObj = global.scene.createSceneObject("MarkerOutline");
    outlineObj.setParent(this.chestMarker);
    const outlineVisual = outlineObj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    outlineVisual.mesh = this.buildOutlineMesh();
    outlineVisual.mainMaterial = outlineMat;

    // 2. Filled disc on ChestTarget, plus collider + Interactable on ChestTarget itself.
    const discObj = global.scene.createSceneObject("TargetDisc");
    discObj.setParent(this.chestTarget);
    const discVisual = discObj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    discVisual.mesh = this.buildDiscMesh(this.targetDiameterCm / 2);
    discVisual.mainMaterial = targetMat;

    const collider = this.chestTarget.createComponent("Physics.ColliderComponent") as ColliderComponent;
    const box = Shape.createBoxShape();
    box.size = new vec3(this.targetDiameterCm, 2, this.targetDiameterCm);
    collider.shape = box;
    collider.fitVisual = false;

    this.interactable = this.chestTarget.createComponent(Interactable.getTypeName()) as Interactable;

    // 3. Initial visibility (both hidden) is set by CprCoachMain in its OnStart.
    this.built = true;

    this.createEvent("OnStartEvent").bind(() => this.onStart());
  }

  private onStart(): void {
    if (!this.interactable) return;
    // Trigger START (not end) so compression timing tracks the moment of the pinch.
    this.interactable.onTriggerStart.add(() => this.onTargetPinchedEvent.invoke());
  }

  setMarkerVisible(visible: boolean): void {
    if (this.chestMarker) this.chestMarker.enabled = visible;
  }

  setTargetVisible(visible: boolean): void {
    if (this.chestTarget) this.chestTarget.enabled = visible;
  }

  isTargetVisible(): boolean {
    return this.built && this.chestTarget.enabled;
  }

  getTargetWorldPosition(): vec3 {
    return this.chestTarget ? this.chestTarget.getTransform().getWorldPosition() : vec3.zero();
  }

  private makeMaterial(color: vec4): Material {
    const mat = this.baseMaterial.clone();
    mat.mainPass.baseColor = color;
    return mat;
  }

  private newBuilder(): MeshBuilder {
    const b = new MeshBuilder([
      { name: "position", components: 3 },
      { name: "normal", components: 3 },
    ]);
    b.topology = MeshTopology.Triangles;
    b.indexType = MeshIndexType.UInt16;
    return b;
  }

  // Axis-aligned quad in the XZ plane at y=0, emitted with both windings (double-sided).
  private appendQuad(b: MeshBuilder, x0: number, z0: number, x1: number, z1: number): void {
    const base = b.getVerticesCount();
    b.appendVerticesInterleaved([
      x0, 0, z0, 0, 1, 0,
      x1, 0, z0, 0, 1, 0,
      x1, 0, z1, 0, 1, 0,
      x0, 0, z1, 0, 1, 0,
    ]);
    b.appendIndices([
      base, base + 2, base + 1, base, base + 3, base + 2,
      base, base + 1, base + 2, base, base + 2, base + 3,
    ]);
  }

  private buildOutlineMesh(): RenderMesh {
    const b = this.newBuilder();
    const hx = this.markerSizeCm.x / 2;
    const hz = this.markerSizeCm.y / 2;
    const w = LINE_WIDTH_CM;
    this.appendQuad(b, -hx, -hz, hx, -hz + w); // near edge
    this.appendQuad(b, -hx, hz - w, hx, hz); // far edge
    this.appendQuad(b, -hx, -hz + w, -hx + w, hz - w); // left edge
    this.appendQuad(b, hx - w, -hz + w, hx, hz - w); // right edge
    const c = CROSS_LEN_CM / 2;
    const cw = CROSS_WIDTH_CM / 2;
    this.appendQuad(b, -c, -cw, c, cw); // cross along X
    this.appendQuad(b, -cw, -c, cw, c); // cross along Z
    b.updateMesh();
    return b.getMesh();
  }

  private buildDiscMesh(radius: number): RenderMesh {
    const b = this.newBuilder();
    const verts: number[] = [0, 0, 0, 0, 1, 0];
    for (let i = 0; i < DISC_SEGMENTS; i++) {
      const a = (i / DISC_SEGMENTS) * Math.PI * 2;
      verts.push(Math.cos(a) * radius, 0, Math.sin(a) * radius, 0, 1, 0);
    }
    b.appendVerticesInterleaved(verts);
    const idx: number[] = [];
    for (let i = 0; i < DISC_SEGMENTS; i++) {
      const p = 1 + i;
      const q = 1 + ((i + 1) % DISC_SEGMENTS);
      idx.push(0, p, q, 0, q, p); // both windings
    }
    b.appendIndices(idx);
    b.updateMesh();
    return b.getMesh();
  }
}
