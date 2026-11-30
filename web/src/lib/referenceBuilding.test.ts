// @vitest-environment node
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { Box3, Mesh, Object3D, PerspectiveCamera, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createReferenceBuilding, frameReferenceBuilding, referenceManifest } from "./referenceBuilding";

let source: Object3D;
beforeAll(async () => {
  const data = readFileSync(new URL("../../public/assets/reference-building/reference_building.glb", import.meta.url));
  const bytes = new Uint8Array(data).buffer;
  source = (await new GLTFLoader().parseAsync(bytes, "")).scene;
  source.updateMatrixWorld(true);
});
const meshes = (root: Object3D) => {
  const result: Mesh[] = [];
  root.traverse(n => { if (n instanceof Mesh) result.push(n); });
  return result;
};

describe("reference building reconstructed from the shipped GLB", () => {
  it.each([2, 3, 4, 5, 8, 10])("stacks %i floors without gaps, duplicate roofs or copied buffers", count => {
    const before = meshes(source).map(n => n.matrixWorld.clone());
    const model = createReferenceBuilding(source, count);
    const upper = model.children.filter(n => n.userData.template === "FLOOR_MODULE");
    expect(upper).toHaveLength(count - 1);
    const { ground_height_m: g, floor_height_m: h } = referenceManifest;
    const templateMeshes = meshes(source.getObjectByName("FLOOR_MODULE")!);
    upper.forEach((floor, i) => {
      const bounds = new Box3().setFromObject(floor);
      expect(bounds.min.y).toBeCloseTo(g + i * h, 4);
      expect(bounds.max.y).toBeCloseTo(g + (i + 1) * h, 4);
      meshes(floor).forEach((mesh, j) => {
        expect(mesh.geometry).toBe(templateMeshes[j].geometry);
        expect(mesh.material).toBe(templateMeshes[j].material);
        expect(mesh.matrix.equals(templateMeshes[j].matrix)).toBe(true);
      });
    });
    const ground = new Box3().setFromObject(model.getObjectByName("GROUND_FLOOR")!);
    expect(ground.min.y).toBeCloseTo(0, 4);
    expect(ground.max.y).toBeCloseTo(g, 4);
    const roofs = model.children.filter(n => n.name === "ROOF_MODULE");
    expect(roofs).toHaveLength(1);
    expect(roofs[0].position.y).toBeCloseTo(g + (count - 1) * h, 4);
    expect(new Box3().setFromObject(roofs[0]).min.y).toBeCloseTo(roofs[0].position.y, 4);
    const seen = new Set<string>();
    meshes(model).forEach(mesh => {
      expect(mesh.scale.toArray()).toEqual([1, 1, 1]);
      const key = `${mesh.geometry.uuid}:${mesh.matrixWorld.elements.map(v => v.toFixed(5)).join()}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    });
    expect(model.children.filter(n => n.userData.template === "ACCENT_MODULE")).toHaveLength(Math.max(0, count - 3));
    source.updateMatrixWorld(true);
    meshes(source).forEach((n, i) => expect(n.matrixWorld.equals(before[i])).toBe(true));
  });
  it.each([0, 1, 11, 2.5, NaN])("rejects invalid floor count %s", count => {
    expect(() => createReferenceBuilding(source, count)).toThrow(RangeError);
  });
  it("fails explicitly if a required module is missing", () => {
    const incomplete = source.clone(true);
    incomplete.getObjectByName("ROOF_MODULE")!.removeFromParent();
    expect(() => createReferenceBuilding(incomplete, 5)).toThrow("ROOF_MODULE");
  });
  it("retains orbit and zoom on a smaller building, expanding only when needed", () => {
    const camera = new PerspectiveCamera(36, 1.5, .1, 250);
    const target = new Vector3(0, 8, 0);
    camera.position.set(-30, 26, 40);
    frameReferenceBuilding(camera, target, createReferenceBuilding(source, 5), true);
    const offset = camera.position.clone().sub(target);
    frameReferenceBuilding(camera, target, createReferenceBuilding(source, 2));
    expect(camera.position.clone().sub(target).distanceTo(offset)).toBeLessThan(1e-8);
    frameReferenceBuilding(camera, target, createReferenceBuilding(source, 10));
    const bigger = camera.position.clone().sub(target);
    expect(bigger.length()).toBeGreaterThanOrEqual(offset.length());
    expect(bigger.normalize().distanceTo(offset.normalize())).toBeLessThan(1e-8);
  });
});
