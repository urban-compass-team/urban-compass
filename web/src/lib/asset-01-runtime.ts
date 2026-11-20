import * as THREE from "three";
import manifestData from "../../public/urban_compass_asset_01_manifest.json";

export const ASSET_01_GLB_PATH = "/urban_compass_asset_01_modular_commercial.glb";
export const MIN_FLOORS = 2;
export const MAX_FLOORS = 4;

export const REQUIRED_ASSET_01_NODES = [
  "GROUND_FLOOR",
  "FLOOR_MODULE",
  "ROOF_MODULE",
  "FACADE_PANEL",
  "WINDOW_MODULE",
  "ENTRANCE_MODULE",
] as const;

// This node is a Blender test object that was exported alongside Asset 01. It is
// deliberately omitted at runtime; the component allowlist below remains intact.
export const EXCLUDED_ASSET_01_NODES = new Set(["UrbanCompass_Test"]);

type AssetManifest = {
  illustrative_building: {
    floor_height_m: number;
  };
  components: Array<{
    name: string;
    dimensions_m: [number, number, number];
  }>;
};

const manifest = manifestData as unknown as AssetManifest;

export const FLOOR_HEIGHT_METERS = manifest.illustrative_building.floor_height_m;

export type FloorConfiguration = {
  floorCount: number;
  upperFloorElevations: number[];
  roofBottom: number;
  roofCenter: number;
};

function componentDimensions(name: string) {
  const component = manifest.components.find((entry) => entry.name === name);
  if (!component) throw new Error(`Asset 01 manifest is missing ${name}.`);
  return component.dimensions_m;
}

/** Deterministic floor and roof positions, in metres, using Three.js's Y-up axis. */
export function getFloorConfiguration(floorCount: number): FloorConfiguration {
  if (!Number.isInteger(floorCount) || floorCount < MIN_FLOORS || floorCount > MAX_FLOORS) {
    throw new RangeError(`Floor count must be an integer from ${MIN_FLOORS} to ${MAX_FLOORS}.`);
  }

  const roofBottom = floorCount * FLOOR_HEIGHT_METERS;
  const roofHeight = componentDimensions("ROOF_MODULE")[2];

  return {
    floorCount,
    upperFloorElevations: Array.from(
      { length: floorCount - 1 },
      (_, index) => Number(((index + 1) * FLOOR_HEIGHT_METERS).toFixed(6)),
    ),
    roofBottom,
    roofCenter: roofBottom + roofHeight / 2,
  };
}

function meshNodes(scene: THREE.Object3D) {
  const nodes: THREE.Mesh[] = [];
  scene.traverse((node) => {
    if (node instanceof THREE.Mesh && !EXCLUDED_ASSET_01_NODES.has(node.name)) nodes.push(node);
  });
  return nodes;
}

/** Verifies the authored node contract before any floor modules are instanced. */
export function assertAsset01NodeContract(scene: THREE.Object3D) {
  const names = new Set(meshNodes(scene).map((node) => node.name));
  const missing = REQUIRED_ASSET_01_NODES.filter((name) => !names.has(name));
  if (missing.length > 0) {
    throw new Error(`Asset 01 is missing required node(s): ${missing.join(", ")}.`);
  }
}

function cloneForRuntime(source: THREE.Mesh, instanceName: string, yOffset = 0) {
  // Object3D.clone() retains references to the source geometry and material: floors
  // are independently positioned without needlessly duplicating GPU geometry.
  const clone = source.clone(false);
  clone.name = `${source.name}__${instanceName}`;
  clone.position.y += yOffset;
  clone.userData.sourceNode = source.name;
  return clone;
}

/**
 * Builds a new scene graph from the authored GLB without globally scaling it.
 * The file's glTF conversion is Y-up, so Blender's Z elevation becomes Y here.
 */
export function createAsset01RuntimeBuilding(sourceScene: THREE.Object3D, floorCount: number) {
  assertAsset01NodeContract(sourceScene);

  const configuration = getFloorConfiguration(floorCount);
  const nodes = meshNodes(sourceScene);
  const floorHeight = FLOOR_HEIGHT_METERS;
  const building = new THREE.Group();
  building.name = `URBAN_COMPASS_ASSET_01_${floorCount}F`;

  const roof = nodes.find((node) => node.name === "ROOF_MODULE");
  if (!roof) throw new Error("Asset 01 is missing ROOF_MODULE.");

  // Keep the authored ground-floor facade, windows, and entrance as-is.
  const groundNodes = nodes.filter(
    (node) => node.name !== "ROOF_MODULE" && node.position.y < floorHeight,
  );
  groundNodes.forEach((node) => building.add(cloneForRuntime(node, "ground")));

  // The authored second-floor slice is the reusable floor module template.
  const floorTemplate = nodes.filter(
    (node) => node.position.y >= floorHeight && node.position.y < floorHeight * 2,
  );
  if (!floorTemplate.some((node) => node.name === "FLOOR_MODULE")) {
    throw new Error("Asset 01 has no reusable FLOOR_MODULE slice.");
  }

  configuration.upperFloorElevations.forEach((elevation, index) => {
    const offset = elevation - floorHeight;
    floorTemplate.forEach((node) => building.add(cloneForRuntime(node, `floor-${index + 2}`, offset)));
  });

  const roofClone = cloneForRuntime(roof, "roof", configuration.roofCenter - roof.position.y);
  building.add(roofClone);

  return building;
}
