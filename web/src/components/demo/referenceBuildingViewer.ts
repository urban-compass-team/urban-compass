import {
  AmbientLight, Color, DirectionalLight, GridHelper, Material, Mesh,
  Object3D, PerspectiveCamera, Scene, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createReferenceBuilding, frameReferenceBuilding, REFERENCE_BUILDING_URL, referenceManifest } from "@/lib/referenceBuilding";

export type ReferenceViewer = { setFloorCount: (count: number) => void; fit: () => void; dispose: () => void };

function disposeResources(root: Object3D) {
  const geometry = new Set<Mesh["geometry"]>();
  const materials = new Set<Material>();
  root.traverse(node => {
    if (!(node instanceof Mesh)) return;
    geometry.add(node.geometry);
    (Array.isArray(node.material) ? node.material : [node.material]).forEach(m => materials.add(m));
  });
  geometry.forEach(g => g.dispose());
  materials.forEach(m => m.dispose());
}

/** Loaded only when the modal opens. One GLB fetch per session, none per floor change. */
export async function createReferenceViewer(container: HTMLDivElement, signal: AbortSignal): Promise<ReferenceViewer> {
  let source: Object3D | undefined;
  let renderer: WebGLRenderer | undefined;
  let controls: OrbitControls | undefined;
  let observer: ResizeObserver | undefined;
  let grid: GridHelper | undefined;
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    renderer?.setAnimationLoop(null);
    controls?.dispose();
    if (source) disposeResources(source);
    grid?.geometry.dispose();
    if (grid) (Array.isArray(grid.material) ? grid.material : [grid.material]).forEach(m => m.dispose());
    renderer?.dispose();
    renderer?.domElement.remove();
  };
  try {
    const response = await fetch(REFERENCE_BUILDING_URL, { signal });
    if (!response.ok) throw new Error("Model download failed");
    source = (await new GLTFLoader().parseAsync(await response.arrayBuffer(), "")).scene;
    signal.throwIfAborted();
    renderer = new WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));
    container.appendChild(renderer.domElement);
    const scene = new Scene();
    scene.background = new Color("#eef2f0");
    const sun = new DirectionalLight(0xfff7ed, 2.5); sun.position.set(-25, 35, 30);
    scene.add(sun, new AmbientLight(0xe6f0ff, 1.8));
    grid = new GridHelper(50, 25, 0xb6c8bd, 0xd5dfd9);
    grid.position.y = -.02; scene.add(grid);
    const camera = new PerspectiveCamera(36, Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight), .1, 300);
    camera.position.set(-29, 24, 36);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.minDistance = 8; controls.maxDistance = 180;
    controls.maxPolarAngle = Math.PI * .48;
    let building = createReferenceBuilding(source, referenceManifest.default_total_floors);
    scene.add(building);
    const frame = (force = false) => {
      frameReferenceBuilding(camera, controls!.target, building, force);
      controls!.update();
    };
    frame(true);
    const resize = () => {
      if (disposed || !container.clientWidth || !container.clientHeight) return;
      renderer!.setSize(container.clientWidth, container.clientHeight);
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix(); frame();
    };
    observer = new ResizeObserver(resize); observer.observe(container);
    renderer.setAnimationLoop(() => { controls!.update(); renderer!.render(scene, camera); });
    return {
      setFloorCount(count) {
        if (disposed || building.userData.totalFloors === count) return;
        const next = createReferenceBuilding(source!, count);
        scene.remove(building); building = next; scene.add(building); frame();
      },
      fit: () => { if (!disposed) frame(true); },
      dispose,
    };
  } catch (error) { dispose(); throw error; }
}
