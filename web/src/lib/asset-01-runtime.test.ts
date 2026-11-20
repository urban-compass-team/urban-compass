import { Box3, BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import {
  FLOOR_HEIGHT_METERS,
  MAX_FLOORS,
  MIN_FLOORS,
  createAsset01RuntimeBuilding,
  getFloorConfiguration,
} from "./asset-01-runtime";

function mesh(name: string, geometry: BoxGeometry, material: MeshStandardMaterial, y: number) {
  const node = new Mesh(geometry, material);
  node.name = name;
  node.position.y = y;
  return node;
}

function createNestedAssetFixture() {
  const source = new Group();
  source.position.set(4, 1, -2);
  source.rotation.y = Math.PI / 6;

  const concrete = new MeshStandardMaterial({ color: "#777777" });
  const glass = new MeshStandardMaterial({ color: "#336677" });
  const metal = new MeshStandardMaterial({ color: "#222222" });
  const slab = new BoxGeometry(8, 0.22, 10);
  const facade = new BoxGeometry(0.46, 2.72, 0.14);
  const window = new BoxGeometry(1.46, 2.48, 0.065);
  const entry = new BoxGeometry(0.94, 2.58, 0.07);
  const roof = new BoxGeometry(8.34, 0.28, 10.34);

  // Ground nodes establish the building datum. They are intentionally parented.
  const ground = new Group();
  ground.add(mesh("GROUND_FLOOR", slab, concrete, 0.11));
  ground.add(mesh("FACADE_PANEL", facade, concrete, 1.56));
  ground.add(mesh("WINDOW_MODULE", window, glass, 1.58));
  ground.add(mesh("ENTRANCE_MODULE", entry, metal, 1.51));
  source.add(ground);

  // The reusable module has a non-identity parent to exercise world-transform handling.
  const floorTemplate = new Group();
  floorTemplate.position.y = FLOOR_HEIGHT_METERS;
  floorTemplate.add(mesh("FLOOR_MODULE", slab, concrete, 0));
  floorTemplate.add(mesh("FACADE_PANEL_TEMPLATE", facade, concrete, 1.56));
  floorTemplate.add(mesh("WINDOW_MODULE_TEMPLATE", window, glass, 1.58));
  source.add(floorTemplate);

  // These authored third-floor meshes must not leak into runtime reconstruction.
  const authoredTopFloor = new Group();
  authoredTopFloor.position.y = FLOOR_HEIGHT_METERS * 2;
  authoredTopFloor.add(mesh("FLOOR_MODULE_F02", slab, concrete, 0));
  authoredTopFloor.add(mesh("FACADE_PANEL_F02", facade, concrete, 1.56));
  source.add(authoredTopFloor);
  source.add(mesh("ROOF_MODULE", roof, concrete, 9.74));

  source.updateWorldMatrix(true, true);
  return { source, slab, concrete, floorTemplate };
}

function runtimeMeshes(building: Group) {
  return building.children.filter((child): child is Mesh => child instanceof Mesh);
}

describe("Asset 01 runtime floor configuration", () => {
  it.each([
    [2, [3.2], 6.4, 6.54],
    [3, [3.2, 6.4], 9.6, 9.74],
    [4, [3.2, 6.4, 9.6], 12.8, 12.94],
  ])("stacks %i floors without moving the roof into a floor slab", (floorCount, levels, roofBottom, roofCenter) => {
    const configuration = getFloorConfiguration(floorCount);

    expect(FLOOR_HEIGHT_METERS).toBe(3.2);
    expect(configuration.upperFloorElevations).toEqual(levels);
    expect(configuration.roofBottom).toBeCloseTo(roofBottom);
    expect(configuration.roofCenter).toBeCloseTo(roofCenter);
    expect(configuration.roofBottom).toBeGreaterThan(configuration.upperFloorElevations.at(-1)!);
  });

  it.each([
    [2, 8, [4.2]],
    [3, 11, [4.2, 7.4]],
    [4, 14, [4.2, 7.4, 10.6]],
  ])("reconstructs a %i-floor scene using reusable module meshes", (floorCount, expectedMeshCount, floorHeights) => {
    const { source, slab, concrete, floorTemplate } = createNestedAssetFixture();
    const building = createAsset01RuntimeBuilding(source, floorCount);
    const meshes = runtimeMeshes(building);
    const runtimeFloorModules = meshes.filter((node) => node.userData.sourceNode === "FLOOR_MODULE");
    const roof = meshes.find((node) => node.userData.sourceNode === "ROOF_MODULE");

    expect(meshes).toHaveLength(expectedMeshCount);
    expect(runtimeFloorModules).toHaveLength(floorCount - 1);
    expect(runtimeFloorModules.map((node) => node.position.y)).toEqual(floorHeights);
    expect(runtimeFloorModules.every((node) => node.geometry === slab && node.material === concrete)).toBe(true);
    expect(meshes.filter((node) => node.userData.sourceNode === "FACADE_PANEL_TEMPLATE")).toHaveLength(
      floorCount - 1,
    );
    expect(meshes.filter((node) => node.userData.sourceNode === "WINDOW_MODULE_TEMPLATE")).toHaveLength(
      floorCount - 1,
    );
    expect(meshes.filter((node) => node.userData.sourceNode === "ENTRANCE_MODULE")).toHaveLength(1);
    expect(meshes.some((node) => node.userData.sourceNode === "FLOOR_MODULE_F02")).toBe(false);
    expect(meshes.some((node) => node.userData.sourceNode === "FACADE_PANEL_F02")).toBe(false);

    const roofBounds = new Box3().setFromObject(roof!);
    expect(roofBounds.min.y).toBeCloseTo(1 + floorCount * FLOOR_HEIGHT_METERS);
    expect(roofBounds.max.y).toBeCloseTo(1 + floorCount * FLOOR_HEIGHT_METERS + 0.28);

    const templateFacade = floorTemplate.children.find((node) => node.name === "FACADE_PANEL_TEMPLATE")!;
    const sourceFacadePosition = templateFacade.getWorldPosition(new Vector3());
    const runtimeFacade = meshes.find((node) => node.name === "FACADE_PANEL_TEMPLATE__floor-2")!;
    expect(runtimeFacade.position.distanceTo(sourceFacadePosition)).toBeLessThan(1e-6);
  });

  it("rejects a non-demo floor count", () => {
    expect(() => getFloorConfiguration(MIN_FLOORS - 1)).toThrow(RangeError);
    expect(() => getFloorConfiguration(MAX_FLOORS + 1)).toThrow(RangeError);
  });
});
