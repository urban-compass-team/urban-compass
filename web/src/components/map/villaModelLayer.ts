/**
 * MapLibre custom layer that renders Track 5's Asset 02 residential villa
 * (web/public/assets/asset-02/…, copied from PR #38) on the demo parcel with
 * three.js.
 *
 * The villa is an architectural DEMO: illustrative 12 × 14 m footprint, two
 * 3.2 m storeys. Placing it inside the drawn envelope shows "a building inside
 * the allowed volume" — it is NOT a compliance result, and no regulatory
 * dimensions are encoded in the model (see the asset's manifest).
 *
 * Mercator alignment follows MapLibre's official three.js example: the glTF
 * is Y-up with the villa's front on +Z; after the standard X-rotation the
 * front faces south, which matches the parcel's southern front edge.
 */
import { MercatorCoordinate, type CustomLayerInterface, type Map as MapLibreMap } from "maplibre-gl";
import { AmbientLight, Camera, DirectionalLight, Matrix4, Scene, Vector3, WebGLRenderer } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export const VILLA_LAYER_ID = "demo-villa-model";
export const VILLA_MODEL_URL = "/assets/asset-02/urban_compass_asset_02_residential_villa.glb";

export type ModelTransform = {
  translateX: number;
  translateY: number;
  translateZ: number;
  /** Mercator units per metre at the model's latitude. */
  scale: number;
};

/** Pure placement maths, unit-tested separately from WebGL. */
export function computeModelTransform([lng, lat]: [number, number]): ModelTransform {
  const mercator = MercatorCoordinate.fromLngLat({ lng, lat }, 0);
  return {
    translateX: mercator.x,
    translateY: mercator.y,
    translateZ: mercator.z ?? 0,
    scale: mercator.meterInMercatorCoordinateUnits(),
  };
}

/**
 * The matrix that takes the glTF model into the mercator frame
 * (translation + metre scale + Y-up → Z-up rotation, Y mirrored as in the
 * MapLibre example).
 */
export function modelMatrix({ translateX, translateY, translateZ, scale }: ModelTransform): Matrix4 {
  return new Matrix4()
    .makeTranslation(translateX, translateY, translateZ)
    .scale(new Vector3(scale, -scale, scale))
    .multiply(new Matrix4().makeRotationX(Math.PI / 2));
}

/**
 * Creates the custom layer. `isVisible` is read every frame so the UI can
 * toggle the villa without re-adding the layer; the GLB (0.22 MB) loads once.
 */
export function createVillaLayer(
  centre: [number, number],
  isVisible: () => boolean,
): CustomLayerInterface {
  const transform = computeModelTransform(centre);
  let camera: Camera | null = null;
  let scene: Scene | null = null;
  let renderer: WebGLRenderer | null = null;

  return {
    id: VILLA_LAYER_ID,
    type: "custom",
    renderingMode: "3d",
    onAdd(map: MapLibreMap, gl: WebGL2RenderingContext) {
      camera = new Camera();
      scene = new Scene();
      const sun = new DirectionalLight(0xffffff, 2.2);
      sun.position.set(60, 120, -40);
      scene.add(sun, new AmbientLight(0xffffff, 0.9));
      new GLTFLoader().load(
        VILLA_MODEL_URL,
        (gltf) => {
          scene?.add(gltf.scene);
          map.triggerRepaint();
        },
        undefined,
        // Surface load/parse failures instead of silently showing nothing.
        (error) => console.error("villa model failed to load", error),
      );
      renderer = new WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
      renderer.autoClear = false;
    },
    onRemove() {
      renderer?.dispose();
      camera = null;
      scene = null;
      renderer = null;
    },
    render(gl, options) {
      if (!camera || !scene || !renderer || !isVisible()) return;
      const projection = new Matrix4().fromArray(options.defaultProjectionData.mainMatrix as unknown as number[]);
      camera.projectionMatrix = projection.multiply(modelMatrix(transform));
      renderer.resetState();
      renderer.render(scene, camera);
    },
  };
}
