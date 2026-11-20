import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { preserveOrbitOnFloorChange } from "./asset-01-camera";

describe("Asset 01 camera framing", () => {
  it("keeps the user's orbit vector and zoom while centering a taller building", () => {
    const camera = new PerspectiveCamera();
    camera.position.set(11, 9, 14);
    const target = new Vector3(1, 4.8, -2);
    const relativeBefore = camera.position.clone().sub(target);
    const distanceBefore = camera.position.distanceTo(target);

    expect(preserveOrbitOnFloorChange(camera, target, 3, 4)).toBe(1.6);
    expect(camera.position.clone().sub(target).distanceTo(relativeBefore)).toBeLessThan(1e-9);
    expect(camera.position.distanceTo(target)).toBeCloseTo(distanceBefore);
  });
});
