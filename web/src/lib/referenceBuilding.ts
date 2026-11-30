import { Box3, Group, Object3D, PerspectiveCamera, Sphere, Vector3 } from "three";
import manifest from "../../public/assets/reference-building/manifest.json";

export const referenceManifest = manifest;
export const REFERENCE_BUILDING_URL = "/assets/reference-building/reference_building.glb";

/** Counts include ground. All dimensions are illustrative, independent of planning checks. */
export function createReferenceBuilding(source: Object3D, totalFloors: number): Group {
  if (!Number.isInteger(totalFloors) || totalFloors < manifest.min_total_floors || totalFloors > manifest.max_total_floors) {
    throw new RangeError("Floor count must be an integer from 2 to 10");
  }
  const templates = new Map<string, Object3D>();
  for (const name of Object.keys(manifest.components)) {
    const template = source.getObjectByName(name);
    if (!template) throw new Error(`Required GLB node missing: ${name}`);
    if (template.scale.distanceTo(new Vector3(1, 1, 1)) > 1e-5) throw new Error(`Non-unit template scale: ${name}`);
    templates.set(name, template);
  }
  const building = new Group();
  building.name = "REFERENCE_BUILDING_RUNTIME";
  function place(template: string, name: string, elevation: number) {
    // Object3D.clone shares mesh geometry and materials; the source stays immutable.
    const instance = templates.get(template)!.clone(true);
    instance.name = name;
    instance.position.set(0, elevation, 0);
    instance.userData = { template, elevation };
    building.add(instance);
  }
  const g = manifest.ground_height_m, h = manifest.floor_height_m;
  place("GROUND_FLOOR", "GROUND_FLOOR", 0);
  for (let i = 0; i < totalFloors - 1; i++) place("FLOOR_MODULE", `UPPER_FLOOR_${i + 1}`, g + i * h);
  const roofElevation = g + (totalFloors - 1) * h;
  place("ROOF_MODULE", "ROOF_MODULE", roofElevation);
  const accentCount = Math.max(0, totalFloors - 3);
  if (accentCount) {
    for (let i = 0; i < accentCount; i++) place("ACCENT_MODULE", `ACCENT_${i + 1}`, g + (i + 1) * h);
    place("ACCENT_FRAME_BOTTOM", "ACCENT_FRAME_BOTTOM", g + h);
    place("ACCENT_FRAME_TOP", "ACCENT_FRAME_TOP", g + (accentCount + 1) * h);
  }
  building.userData = { totalFloors, roofElevation, demo: true };
  building.updateMatrixWorld(true);
  return building;
}

/** Retain orbit direction and existing distance; expand framing only if necessary. */
export function frameReferenceBuilding(camera: PerspectiveCamera, target: Vector3, building: Object3D, force = false) {
  const sphere = new Box3().setFromObject(building).getBoundingSphere(new Sphere());
  const offset = camera.position.clone().sub(target);
  if (offset.lengthSq() === 0) offset.set(-1, .5, 1);
  const vertical = camera.fov * Math.PI / 360;
  const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
  const requiredDistance = sphere.radius / Math.sin(Math.min(vertical, horizontal)) * 1.08;
  if (force || offset.length() < requiredDistance) offset.setLength(requiredDistance);
  target.copy(sphere.center);
  camera.position.copy(target).add(offset);
}
