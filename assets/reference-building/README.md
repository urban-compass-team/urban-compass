# Reference apartment integration

Related: Track 5 #18. A simple five-floor apartment building interpreted from the owner's reference image, integrated into the existing home-page residential-parcel flow. Select a residential DEMO parcel, then choose **«عمارة تفاعلية — تغيير عدد الأدوار»**. The existing villa preview remains available.

The popup offers 2–10 total floors including ground, orbit/zoom, and a fit button. These controls affect this architectural illustration only; they do not modify the proposal form, determine permitted use, or run regulatory calculations. Arabic UI copy states this explicitly.

## Asset and runtime contract

- Editable source: `reference_building.blend` (186,556 bytes).
- Default builder: `build_model.py`, executed only in a dedicated Blender background process with `--factory-startup`.
- Runtime GLB: `web/public/assets/reference-building/reference_building.glb` (285,228 bytes).
- Manifest: `web/public/assets/reference-building/manifest.json`, the canonical component/dimension reference.
- Blender X = width, Y = depth, Z = up. Exported glTF and Three.js use Y-up; no extra root rotation is needed.
- Illustrative footprint 16 × 12 m; ground height 3.6 m; upper floors 3.2 m. Roof datum = `3.6 + (totalFloors - 1) * 3.2` m. Parapet/pergola extend above that datum.
- Required assembly parents: `GROUND_FLOOR`, `FLOOR_MODULE`, `ROOF_MODULE`, `ACCENT_MODULE`, `ACCENT_FRAME_BOTTOM`, `ACCENT_FRAME_TOP`.
- Runtime reconstructs a new Group from these templates and does not also render the original composed GLB. Clones share geometry/materials and retain all child transforms. The middle-floor accent expands with the count and is omitted below four total floors. No whole-model stretching.
- The GLB and Three.js viewer load only when the popup opens. Floor changes reuse the loaded source. Closing aborts pending downloads and releases rendering resources; late asynchronous results are disposed.
- Camera retains orbit direction and zoom distance when possible, recenters vertically, and moves out only if needed. It does not snap back to its initial view on a floor change.

At five floors: 400 asset nodes, 310 mesh objects, 79 unique meshes, 19,008 triangles, seven materials. The standalone asset was exported and re-imported in Blender 5.2.2; maximum world-matrix difference was 1.1920928955078125e-7. GLB SHA-256: `91c236e1f47adf6294a1f847258c86e94bd85984a471a2ffad93e6de99a6bb32`.

## Verification

`web/src/lib/referenceBuilding.test.ts` parses the shipped binary GLB and reconstructs 2/3/4/5/8/10 floors. It checks ground/floor bounds, contiguous floor datums, roof elevation, a single roof, buffer/material identity, local transforms, unit scales, coincident duplicate instances, unchanged source transforms, missing-node failure, invalid counts and camera behavior.

`ReferenceBuildingModal.test.tsx` covers controls without renderer reloads, invalid values, fit, cleanup/abort, late asynchronous completion, Arabic failure/retry, focus containment and Escape. `DemoExplorer.test.tsx` verifies the new option appears alongside the villa for residential parcels and stays hidden for other land uses.

Manual check: select a residential synthetic parcel on `/`; open the apartment popup; change 5 → 2 → 4 → 10 → 5; orbit and zoom; close/reopen; check the floor/roof positions, rendering, focus and Arabic DEMO notice. Test the existing villa and non-residential selection remain unchanged.

Local verification on 30 November 2026: lint, typecheck, production build and 465 tests passed; two PostGIS-dependent tests skipped locally and left to CI. An overlapping typecheck/build run initially raced over generated `.next/types`; typecheck was rerun serially after the build and passed. No application code was changed to bypass a check.

The production build was exercised in a real browser through residential `DEMO-P009`: 2/4/5/10 floors, orbit/zoom, keyboard focus containment, Escape, reopen and the original villa popup. Desktop and 390 px mobile screenshots are in `docs/screenshots/reference-building/`. No browser errors occurred; two existing basemap sprite warnings (`bicycle_parking`, `atm`) appeared before opening the model. This verification is local, not a claim that production deployment is live.

![Integrated Arabic preview](../../docs/screenshots/reference-building/five-floors.jpg)

## Limits

Illustrative exterior only, with inferred hidden elevations and opaque stylized glazing. No interior, stairs, structure, compliance determination or parcel-fit validation. Width/depth and window spacing are fixed; future changes require procedural envelope rebuilding. More floors increase draw calls despite shared geometry; no cross-device performance benchmark is claimed.

The viewer is intentionally separate from proposal-check inputs. Linking those inputs or placing this apartment model geographically requires a separately defined geometry/evidence contract.
