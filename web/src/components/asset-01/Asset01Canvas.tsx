"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Box3, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  ASSET_01_GLB_PATH,
  createAsset01RuntimeBuilding,
  FLOOR_HEIGHT_METERS,
} from "@/lib/asset-01-runtime";
import { preserveOrbitOnFloorChange } from "@/lib/asset-01-camera";

type Asset01CanvasProps = {
  floorCount: number;
};

function CameraControls({ floorCount }: Asset01CanvasProps) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);
  const initialFloorCount = useRef(floorCount);
  const previousFloorCount = useRef(floorCount);

  useEffect(() => {
    const targetY = (initialFloorCount.current * FLOOR_HEIGHT_METERS) / 2;
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 8;
    controls.maxDistance = 28;
    controls.maxPolarAngle = Math.PI / 2.02;
    camera.position.set(13, targetY + 6.5, 15);
    controls.target.set(0, targetY, 0);
    controls.update();
    controlsRef.current = controls;
    return () => controls.dispose();
  }, [camera, gl]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || previousFloorCount.current === floorCount) return;

    // Shift the framing centre only; preserve the user's orbit and zoom vector.
    preserveOrbitOnFloorChange(camera, controls.target, previousFloorCount.current, floorCount);
    previousFloorCount.current = floorCount;
    controls.update();
  }, [camera, floorCount]);

  useFrame(() => controlsRef.current?.update());
  return null;
}

function Building({ floorCount }: Asset01CanvasProps) {
  const gltf = useLoader(GLTFLoader, ASSET_01_GLB_PATH);
  const sourceScene = gltf.scenes.find((scene) => scene.name === "UrbanCompass_Asset01") ?? gltf.scene;
  const building = useMemo(
    () => createAsset01RuntimeBuilding(sourceScene, floorCount),
    [sourceScene, floorCount],
  );

  // The bounds are calculated after the rebuilt module stack, not inferred from a scaled GLB.
  const bounds = useMemo(() => new Box3().setFromObject(building), [building]);
  const center = useMemo(() => bounds.getCenter(new Vector3()), [bounds]);

  return (
    <group position={[-center.x, 0, -center.z]}>
      <primitive object={building} dispose={null} />
    </group>
  );
}

export function Asset01Canvas({ floorCount }: Asset01CanvasProps) {
  return (
    <Canvas
      aria-label="Urban Compass Asset 01 interactive 3D viewer"
      camera={{ position: [13, 10, 15], fov: 42 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true }}
    >
      <color attach="background" args={["#e7e9e7"]} />
      <ambientLight intensity={1.4} />
      <directionalLight position={[8, 14, 10]} intensity={2.5} castShadow />
      <Suspense fallback={null}>
        <Building floorCount={floorCount} />
      </Suspense>
      <CameraControls floorCount={floorCount} />
      <gridHelper args={[32, 32, "#9aa49e", "#cfd5d1"]} position={[0, 0, 0]} />
    </Canvas>
  );
}
