# Asset 02 — Modern Minimalist Detached Residential Villa

**Architectural DEMO. All dimensions are illustrative; this is not a compliance-certified building.**

Related: [Track 5, issue #18](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/18). Reviewed [Track 2, PR #28](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/28) and Asset 01's manifest, GLB and Blender conventions before modeling. The parcel evidence supports the recorded residential/T3.1 classification, but does not establish the controlling regulation edition or project-specific conditions. No regulatory dimensions are encoded here.

## Files

All paths below are relative to this directory, `assets/asset-02/`.

| File | Purpose | Bytes |
| --- | --- | ---: |
| `urban_compass_asset_02_residential_villa.blend` | Editable source, export collection and separate render stage | 2,095,888 |
| `urban_compass_asset_02_residential_villa.glb` | Self-contained runtime asset, no external textures | 225,008 |
| `urban_compass_asset_02_manifest.json` | Measured component bounds, origins, materials and runtime contract | 13,876 |
| `urban_compass_asset_02_preview.png` | Two floors, annex and courtyard enabled | 1,640,587 |
| `verification_no_annex.png` | Two floors and courtyard, annex disabled | 1,614,146 |
| `verification_no_courtyard.png` | Two floors, courtyard and annex disabled | 1,602,434 |
| `validation.json` | Machine-generated Blender verification results | 2,280 |

The GLB is committed beside its source for future integration. No application code or public asset copy is added in this PR. A future viewer can copy this file into its public asset directory or import it through its asset pipeline.

![DEMO villa: two floors, annex and courtyard](urban_compass_asset_02_preview.png)

## Dimensions and hierarchy

Metres; Blender X = width, Y = depth, Z = up; front faces -Y. The structural footprint is 12 × 14 m, centered at the origin. Two 3.2 m storeys put the roof underside at Z = 6.4 m; the roof plate is 0.22 m thick. Annex base is (-3, 3, 6.62), footprint 4 × 4 m and height 2.88 m. The courtyard is a real 3 × 4 m void at X = [0, 3], Y = [0, 4]. Facade details, coping and entrance step project beyond the structural footprint; the manifest reports their actual bounds.

All required components are independent Empty assembly parents with mesh children and unit scale. Assembly origins are placement datums; leaf meshes have centered geometry. Child detail bounds may extend below or beyond their datum. Do not treat group dimensions as scaling instructions.

```text
ASSET_02_ROOT
├── GROUND_SLAB
├── GROUND_FLOOR_ENVELOPE
│   ├── ENTRANCE_MODULE
│   ├── WINDOW_MODULE (+ other named window assemblies)
│   └── GARAGE_MODULE
├── UPPER_FLOOR_MODULE (local Z = 3.2)
│   ├── FACADE_PANEL
│   ├── PRIVACY_SCREEN
│   └── other named window assemblies
├── ROOF_MODULE (local Z = 6.4)
├── ANNEX_MODULE (local Z = 6.62)
└── COURTYARD_MODULE (paving and planters only)
```

The glTF exporter converts coordinates to Y-up: `(x, y, z)` in Blender becomes `(x, z, -y)` in glTF. The manifest's positions and dimensions are in **Blender coordinates**. Three.js must map these values once; do not rotate the already converted loaded scene again.

## Runtime contract and limitations

- **Generate procedurally:** variable footprint plates, floor envelopes, wall apertures, courtyard holes and inner walls, roof perimeter/upstands, and resized annex envelopes. Each floor and the roof must use the same courtyard polygon. Whole-GLB scaling is unsuitable.
- **Reuse GLB details:** fixed-size windows, entrance, garage door, facade panel and privacy screen. Place a complete subtree at a compatible aperture, retaining shared geometry and material resources. Window size or layout changes require corresponding wall apertures to be rebuilt.
- **Unchanged floor plan:** duplicate the complete `UPPER_FLOOR_MODULE` subtree at `floorIndex * 3.2`. Move the roof to `floorCount * 3.2` and the annex to roof elevation + 0.22. Keep courtyard openings aligned. Arbitrary independent offsets are technically supported but can intentionally create gaps.
- **Annex:** toggle its complete subtree. It has no separate floor and rests on the main roof plate. Validate placement against the courtyard and perimeter. Resizing requires rebuilding its walls, roof and glazing.
- **Courtyard:** `COURTYARD_MODULE` contains only paving/planting. Hiding it does **not** close the hole. The Blender builder implements courtyard on/off by rebuilding all affected geometry. Runtime arbitrary width, depth, courtyard dimensions/position and floor-count logic are future work.
- **Orientation:** rotate `ASSET_02_ROOT` about Blender Z / glTF Y. For extracting a nested detail, preserve its parent transform or convert to its own assembly-local frame before placement.
- Exterior visualization shell only: no room layout, stairs, structure, services or construction detailing. Glazing intentionally uses opaque reflective PBR materials for stable rendering, without interior transparency.
- There are 434 mesh objects but only 137 shared geometry datablocks. Geometry and download size are small; draw calls still need batching/instancing in the future viewer. No browser performance result is claimed.

## Verification report — 2026-11-20

Executed through connected Blender MCP in Blender 5.2.2, on actual scene objects and the exported GLB. `validation.json` is generated by `verify_asset02.py`.

| Check | Result |
| --- | --- |
| Default two-floor villa, courtyard and annex | Passed; roof underside 6.4 m |
| Annex disabled | Passed; 401 visible asset mesh objects; rendered and inspected |
| Open courtyard | Nine downward rays reached paving/planters at 0.08–0.40 m, without hitting an upper floor or roof |
| Courtyard disabled | Procedurally rebuilt; all nine rays hit the solid roof at 6.62 m; rendered and inspected |
| Independent upper floor movement | +0.6 m test: every descendant followed, all other assemblies unchanged; restored |
| Independent roof movement | +1.1 m test: every descendant followed, all other assemblies unchanged; restored |
| Core wall/slab intersections | 181 objects checked; no positive-volume overlaps above 1e-5 m per-axis tolerance |
| Ring plates | Ground, upper and roof each have four pieces totaling `(12*14 - 3*4)*0.22` m³ |
| Coincident duplicate geometry | None, comparing vertex coordinates and world transforms rounded to 1e-5 |
| Origins, scales and normals | Unit object scales; all unique leaf meshes closed/manifold with positive signed volume |
| GLB structure | Version 2, valid header length, one scene, all 11 required assembly names, no legacy test cube |
| Actual export/re-import | 470 nodes retained with matching parents, local/world transforms, world bounds, types and material slot counts |
| Re-import precision | Maximum world matrix error 2.384185791015625e-7; assertion tolerance 1e-4 |
| Render review | Front/three-quarter/top scene inspections; all three saved PNGs inspected for roof alignment, voids and missing materials |

**Export totals:** 470 objects = 434 mesh objects + 36 assembly nodes; 137 unique meshes, 5,208 evaluated triangles, 7 materials, 225,008 bytes. The `.blend` additionally contains 5 presentation objects (ground, camera, lights) excluded from export. Core intersection checks do not claim to detect every decorative contact or certify construction geometry.

GLB SHA-256: `0b854a70bcdeb6426ccf13eca586de171cd423de4ef1074eb99b1c37ae92eb00`.

No Next.js viewer or browser validation was performed: this PR only delivers the asset. Asset 01 and other tracks are unchanged. Human review remains required before merging.

## Reproduce

Open the delivered `.blend` in Blender. Run this in Blender's Python Console (or through MCP `execute_blender_code`):

```python
from pathlib import Path
import bpy
asset_dir = Path(bpy.data.filepath).parent
exec(compile((asset_dir / 'verify_asset02.py').read_text(), 'verify_asset02.py', 'exec'), {'ASSET_DIR': str(asset_dir)})
```

This exports the selection from `UrbanCompass_Asset02_EXPORT`, rebuilds a temporary solid variant, imports the GLB into a temporary scene, asserts actual geometry/hierarchy and writes the manifest/report. Only temporary test objects are removed. To regenerate the three PNGs, run `render_evidence.py` in the same way. The render script restores annex visibility and the original scene.

For a fresh build, run `build_asset02.py` in a separate Blender project without conflicting module names. It refuses an existing `UrbanCompass_Asset02` scene and creates its own export and presentation collections. For boolean variants, import its functions and call `build(courtyard=False, annex=False, scene_name='MyVariant')`. Arbitrary dimensional parameters are deliberately not exposed yet. Blender adds suffixes if names collide with another loaded asset; use the isolated delivered source for the canonical export.

Manual reviewer checklist:

- Inspect the three PNGs and open the `.blend`; confirm recessed entrance, window frames, privacy screen and genuine open courtyard.
- Select and translate the upper-floor or roof assembly; verify descendants move together; undo.
- Hide the complete annex subtree; verify the roof remains intact.
- Import the GLB into an empty Blender scene; check the named assemblies and material appearance.
- Read the manifest before designing runtime cloning or procedural geometry changes.

![DEMO villa without annex](verification_no_annex.png)

![DEMO villa without courtyard or annex](verification_no_courtyard.png)
