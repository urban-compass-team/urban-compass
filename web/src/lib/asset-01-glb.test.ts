import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FORBIDDEN_ASSET_01_NODES, REQUIRED_ASSET_01_NODES } from "./asset-01-runtime";

type GltfNode = {
  children?: number[];
  name?: string;
  scale?: [number, number, number];
  translation?: [number, number, number];
};
type GltfDocument = {
  nodes: GltfNode[];
  materials: unknown[];
  meshes: unknown[];
  scenes: Array<{ nodes?: number[] }>;
};

function readGlbJson() {
  const file = resolve(process.cwd(), "public/urban_compass_asset_01_modular_commercial.glb");
  const glb = readFileSync(file);
  const jsonLength = glb.readUInt32LE(12);
  return JSON.parse(glb.subarray(20, 20 + jsonLength).toString("utf8")) as GltfDocument;
}

describe("Asset 01 GLB contract", () => {
  it("contains a clean, flat Asset 01 hierarchy with unit local transforms", () => {
    const gltf = readGlbJson();
    const names = new Set(gltf.nodes.map((node) => node.name));

    expect([...REQUIRED_ASSET_01_NODES].every((name) => names.has(name))).toBe(true);
    expect(FORBIDDEN_ASSET_01_NODES.some((name) => names.has(name))).toBe(false);
    expect(gltf.meshes).toHaveLength(14);
    expect(gltf.materials).toHaveLength(5);
    expect(gltf.nodes).toHaveLength(105);
    expect(gltf.scenes).toHaveLength(1);
    expect(gltf.scenes[0].nodes).toHaveLength(105);
    expect(gltf.nodes.every((node) => node.children === undefined)).toBe(true);

    const byName = (name: string) => gltf.nodes.find((node) => node.name === name)!;
    // glTF is Y-up: these are the Blender Z elevations exported from Asset 01.
    expect(byName("GROUND_FLOOR").translation?.[1]).toBeCloseTo(0.11);
    expect(byName("FLOOR_MODULE").translation?.[1]).toBeCloseTo(3.2);
    expect(byName("ROOF_MODULE").translation?.[1]).toBeCloseTo(9.74);
    expect(gltf.nodes.every((node) => node.scale === undefined || node.scale.every((value) => value === 1))).toBe(
      true,
    );
  });
});
