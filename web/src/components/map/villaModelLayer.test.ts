import { describe, expect, it } from "vitest";
import { computeModelTransform, createVillaLayer, modelMatrix, VILLA_LAYER_ID, VILLA_MODEL_URL } from "./villaModelLayer";

const PARCEL_CENTRE: [number, number] = [46.61505, 24.635];

describe("villa model layer", () => {
  it("computes a mercator transform at the parcel centre", () => {
    const transform = computeModelTransform(PARCEL_CENTRE);
    expect(transform.translateX).toBeGreaterThan(0.6); // 46.6°E is east of Greenwich
    expect(transform.translateX).toBeLessThan(0.64);
    expect(transform.translateY).toBeGreaterThan(0.4); // northern hemisphere, above the equator line at 0.5
    expect(transform.translateY).toBeLessThan(0.5);
    expect(transform.translateZ).toBe(0);
    expect(transform.scale).toBeGreaterThan(0);
    expect(transform.scale).toBeLessThan(1e-6); // metres are tiny in mercator units
  });

  it("builds a model matrix that scales metres and keeps the translation", () => {
    const transform = computeModelTransform(PARCEL_CENTRE);
    const matrix = modelMatrix(transform).elements;
    // Column-major: translation lives in elements 12..14.
    expect(matrix[12]).toBeCloseTo(transform.translateX, 12);
    expect(matrix[13]).toBeCloseTo(transform.translateY, 12);
    // A point 1 m up in the model (glTF +Y) must move by `scale` in mercator Z.
    expect(Math.abs(matrix[6])).toBeCloseTo(transform.scale, 18);
  });

  it("exposes a 3d custom layer bound to the public villa asset", () => {
    const layer = createVillaLayer(PARCEL_CENTRE, () => true);
    expect(layer.id).toBe(VILLA_LAYER_ID);
    expect(layer.type).toBe("custom");
    expect(layer.renderingMode).toBe("3d");
    expect(VILLA_MODEL_URL).toBe("/assets/asset-02/urban_compass_asset_02_residential_villa.glb");
  });
});
