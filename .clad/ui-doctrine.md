# CPR Coach UI doctrine (shared by all 3 UI module agents) — read fully before writing

## Versions (verified via ListInstalledPackagesTool + Cache)
- UIKit 4.0.0, InteractionKit 4.0.0, Motion 4.0.0, Icons 4.0.0. Lens Studio 5.25.1.26112106.
- Contract: /Users/ezrasun/.claude/plugins/cache/ls-extensions/ls-clad/1.1.0/skills/specs-build-ui/references/uikit-4.0.md (READ IT).
- Spatial guide: same dir, spectacles-spatial-design.md.

## Helper
- `Assets/Scripts/UIKitHelpers.ts` is ALREADY COPIED (header stamps UIKit 4.0.0 / IK 4.0.0 / LS 5.25 — matches).
  Import from `"./UIKitHelpers"`. READ IT before writing: it owns theme const (UI_THEME), Z lifts
  (PANEL_CONTENT_Z_LIFT, CONTENT_Z_OFFSET, DYNAMIC_TEXT_Z_OFFSET), type scale (roleSize/applyTextRole,
  pass distanceCm ~85 for HUD/setup, 80 for score card), flexColumn/flexRow/flexChild, addRowText/
  addColumnText, dynamicText (use for LIVE values that change: rate/count/time/placement status),
  addIcon, makeFixedFrame, addButton (Button + leading icon + label + thin collider), re-exports.
- Do NOT edit UIKitHelpers.ts. Do NOT create new shared files. Only write your one module file.
- Do not create a ThemeManager / call applyTheme(): ThemeService falls back to System3.

## Cross-module rules (from uikit-4.0.md + helper)
1. Flex layout only; localPosition only for +Z lifts. Every FlexLayout: `autoDiscoverItemsOnStart=false`
   before addItems (helpers do this); register children via parent flex addItems (helpers do this).
2. Depth: every panel root gets a Canvas/Z-lift by construction: Frame backing, then content host via
   `contentHost()` (+Z lift), dynamic text via DYNAMIC_TEXT_Z_OFFSET. One +Z per stacked layer.
3. Init order: setVariant before initialize/size; wire button events right after creation
   (`button.onTriggerUp.add`), never in an UpdateEvent retry. Frame: set `innerSize` and build
   content inside `frame.onInitialized` (Frame is async). Keep root scale 1.
4. Text size via roleSize/applyTextRole only. Live text >= ~2 cm tall at 85 cm => use a Headline/Title role.
5. Hide a surface by toggling ONE root SceneObject's `enabled` (backing + content together).
6. Children via helper `obj()` / `createChildSceneObjectWithParentLayer` under the root.
7. Theme "System3" only. Button styles: Primary | Secondary | Ghost | Prism | PrismGhost; shapes Rectangle|Capsule|Round.
8. Additive display: no dark-only content; text white / light cyan (vec4(0.6,0.95,1,1)), soft red
   accent (vec4(1,0.45,0.45,1)) for rate/heart, light green (vec4(0.55,1,0.6,1)) for success. Default Frame backing ok.
9. Icons: requireAsset ONLY inside onAwake (never module top level), ONLY these exact verified paths
   (relative to Assets/, as requireAsset expects e.g. `requireAsset("../Icons/play_arrow.png") as Texture`
   from Assets/Scripts — use the relative form `"../Icons/<name>.png"`):
   play_arrow, stop_circle, touch_app, favorite, tag, timer, straighten, swap_horiz, trophy, arrow_downward
   (all at Assets/Icons/<name>.png, verified on disk). Wrap each requireAsset in try/catch; on miss
   fall back to text-only and print a warning (never throw).
10. Images depthTest ON, depthWrite OFF (helper addIcon does this).

## Scene contract (roots are AUTHORED by bootstrap-ui at scene root; module must not create them)
- Each module declares one `@input @allowUndefined` SceneObject per root, field name = lowerCamel of the
  root name (e.g. `setupPlacementPanel: SceneObject`). If unset, resolve by EXACT name with a recursive
  search over `global.scene.getRootObjectsCount()/getRootObject(i)` and children
  (SceneObject has no findChild; walk getChild(i)). If still missing: `print("[<Class>] root <Name> not found")`
  and skip that surface (fail closed: no create fallback). Public methods must be null-safe.
- Build all UIKit content in `onAwake()` under the resolved roots (roots are enabled at author time).
  At the end of onAwake set initial visibility: (Setup) placement panel ON, Start OFF;
  (HUD) all 4 roots OFF; (ScoreCard) OFF. Frame init simply completes on first enable.
- `is*Visible()` return the root's `enabled` state (false if root missing).
- Facing: to pose a root at `pos` facing `faceToward` (usually camera world pos):
  ```ts
  const t = root.getTransform(); t.setWorldPosition(pos)
  let d = faceToward.sub(pos); d = new vec3(d.x, d.y, d.z)
  if (d.length > 1e-4) t.setWorldRotation(quat.lookAt(d.normalize(), vec3.up()))
  ```
  (panel front is +Z; identity faces a camera at +Z). Never reposition in onAwake — keep the authored pose
  until a place*/show* call arrives.
- Events: `import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"`; private
  `Event<void>` field, public getter-free readonly field typed `PublicApi<void>` = `evt.publicApi()`.
  Fire it from the Button's onTriggerUp. Buttons must be UIKit `Button` (IK Interactable inside) so
  mouse pinch in Interactive Preview and LEAF both trigger it; hover highlight comes from the theme.
- Expose `@input` for tunables (offsets, sizes) with sensible defaults; guard numeric/size inputs
  against serialized 0 (fall back to the default if 0).
- Use `@component export class <Class> extends BaseScriptComponent`. Add a `print("[<Class>] ready")` at end of onAwake.
- Format time as m:ss (`Math.floor(s/60) + ":" + pad2(Math.floor(s%60))`), rate as `${Math.round(bpm)} bpm`
  (show "-- bpm" when bpm <= 0).

## Verification each agent must do
- No live recompile tool is available to you; the parent recompiles. Self-review imports against the
  installed declarations under /Users/ezrasun/Projects/cpr-coach-specs/Cache/TypeScript/Src/Packages/
  (read-only) and against UIKitHelpers.ts exports. Do not use any symbol you have not seen declared.
- Return: file path, class name, public methods (exact signatures), events, any added methods,
  @inputs, icons used, text-only fallbacks, deviations.
