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

export const FORBIDDEN_ASSET_01_NODES = ["UrbanCompass_Test"] as const;

type AssetManifest = {
  illustrative_building: { floor_height_m: number };
  components: Array<{ name: string; dimensions_m: [number, number, number] }>;
};

type MeshNode = {
  source: THREE.Mesh;
  worldPosition: THREE.Vector3;
  worldQuaternion: THREE.Quaternion;
  worldScale: THREE.Vector3;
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

/**
 * Extracts mesh nodes with their world transforms. This lets a future authored GLB
 * safely use grouping nodes: runtime slicing never assumes mesh local positions.
 */
function meshNodes(scene: THREE.Object3D): MeshNode[] {
  scene.updateWorldMatrix(true, true);
  const nodes: MeshNode[] = [];
  scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const worldPosition = new THREE.Vector3();
    const worldQuaternion = new THREE.Quaternion();
    const worldScale = new THREE.Vector3();
    node.matrixWorld.decompose(worldPosition, worldQuaternion, worldScale);
    nodes.push({ source: node, worldPosition, worldQuaternion, worldScale });
  });
  return nodes;
}

/** Verifies the authored node contract before any floor modules are instanced. */
export function assertAsset01NodeContract(scene: THREE.Object3D) {
  const names = new Set(meshNodes(scene).map(({ source }) => source.name));
  const missing = REQUIRED_ASSET_01_NODES.filter((name) => !names.has(name));
  const forbidden = FORBIDDEN_ASSET_01_NODES.filter((name) => names.has(name));
  if (missing.length > 0) {
    throw new Error(`Asset 01 is missing required node(s): ${missing.join(", ")}.`);
  }
  if (forbidden.length > 0) {
    throw new Error(`Asset 01 contains forbidden node(s): ${forbidden.join(", ")}.`);
  }
}

function cloneForRuntime(node: MeshNode, instanceName: string, yOffset = 0) {
  // Object3D.clone() retains source geometry/material references: independently
  // positioned floors do not create duplicate GPU meshes or materials.
  const clone = node.source.clone(false);
  clone.name = `${node.source.name}__${instanceName}`;
  clone.position.copy(node.worldPosition);
  clone.position.y += yOffset;
  clone.quaternion.copy(node.worldQuaternion);
  clone.scale.copy(node.worldScale);
  clone.userData.sourceNode = node.source.name;
  return clone;
}

/**
 * Builds a new scene graph from the authored GLB without globally scaling it.
 * World transforms are flattened into the runtime nodes, making slice placement
 * robust to parent groups in the imported asset hierarchy.
 */
export function createAsset01RuntimeBuilding(sourceScene: THREE.Object3D, floorCount: number) {
  assertAsset01NodeContract(sourceScene);

  const configuration = getFloorConfiguration(floorCount);
  const nodes = meshNodes(sourceScene);
  const building = new THREE.Group();
  building.name = `URBAN_COMPASS_ASSET_01_${floorCount}F`;

  const groundFloor = nodes.find(({ source }) => source.name === "GROUND_FLOOR");
  const floorModule = nodes.find(({ source }) => source.name === "FLOOR_MODULE");
  const roof = nodes.find(({ source }) => source.name === "ROOF_MODULE");
  if (!groundFloor || !floorModule || !roof) {
    throw new Error("Asset 01 floor or roof component is missing.");
  }

  const groundBottom = groundFloor.worldPosition.y - componentDimensions("GROUND_FLOOR")[2] / 2;
  const templateStart = floorModule.worldPosition.y;
  const templateEnd = templateStart + FLOOR_HEIGHT_METERS;

  // Keep the authored ground-floor facade, windows, and entrance as-is.
  const groundNodes = nodes.filter(
    ({ source, worldPosition }) => source.name !== "ROOF_MODULE" && worldPosition.y < templateStart,
  );
  groundNodes.forEach((node) => building.add(cloneForRuntime(node, "ground")));

  // The authored second-floor slice is the reusable floor module template.
  const floorTemplate = nodes.filter(
    ({ worldPosition }) => worldPosition.y >= templateStart && worldPosition.y < templateEnd,
  );
  if (!floorTemplate.some(({ source }) => source.name === "FLOOR_MODULE")) {
    throw new Error("Asset 01 has no reusable FLOOR_MODULE slice.");
  }

  configuration.upperFloorElevations.forEach((elevation, index) => {
    const targetElevation = groundBottom + elevation;
    const offset = targetElevation - templateStart;
    floorTemplate.forEach((node) => building.add(cloneForRuntime(node, `floor-${index + 2}`, offset)));
  });

  const roofTargetCenter = groundBottom + configuration.roofCenter;
  building.add(cloneForRuntime(roof, "roof", roofTargetCenter - roof.worldPosition.y));

  return building;
}
