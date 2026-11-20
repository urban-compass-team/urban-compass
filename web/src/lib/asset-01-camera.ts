import type { Camera, Vector3 } from "three";
import { FLOOR_HEIGHT_METERS } from "./asset-01-runtime";

/** Keeps the camera's relative orbit vector and zoom intact when height changes. */
export function preserveOrbitOnFloorChange(
  camera: Camera,
  target: Vector3,
  previousFloorCount: number,
  nextFloorCount: number,
) {
  const verticalShift = ((nextFloorCount - previousFloorCount) * FLOOR_HEIGHT_METERS) / 2;
  camera.position.y += verticalShift;
  target.y += verticalShift;
  return verticalShift;
}
