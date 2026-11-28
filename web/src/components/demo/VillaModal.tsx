"use client";

import { useEffect, useRef, useState } from "react";
import { ar } from "@/content/ar";
import { StatusChip } from "./StatusChip";

/**
 * Popup viewer for Track 5's Asset 02 villa: an interactive three.js scene
 * (orbit + zoom) in a modal, independent of the map. The GLB is the same
 * public asset the map layer uses. Everything shown is an architectural DEMO.
 *
 * three.js is imported dynamically inside the effect so the modal chrome
 * stays testable in jsdom (where WebGL is unavailable, the viewer shows an
 * Arabic fallback instead of crashing).
 */
export function VillaModal({ onClose }: { onClose: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;
    let cleanup: (() => void) | null = null;

    (async () => {
      try {
        const [three, { GLTFLoader }, { OrbitControls }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/loaders/GLTFLoader.js"),
          import("three/examples/jsm/controls/OrbitControls.js"),
        ]);
        if (disposed) return;

        const renderer = new three.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(container.clientWidth, container.clientHeight);
        container.appendChild(renderer.domElement);

        const scene = new three.Scene();
        scene.background = new three.Color("#eef2f0");
        const sun = new three.DirectionalLight(0xffffff, 2.4);
        sun.position.set(30, 50, 25);
        scene.add(sun, new three.AmbientLight(0xffffff, 0.9));
        scene.add(new three.GridHelper(44, 22, 0xb9d4c5, 0xdedbd2));

        const camera = new three.PerspectiveCamera(
          45,
          container.clientWidth / container.clientHeight,
          0.1,
          500,
        );
        camera.position.set(19, 13, 21);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.set(0, 4, 0);
        controls.enableDamping = true;
        controls.minDistance = 8;
        controls.maxDistance = 90;
        controls.maxPolarAngle = Math.PI / 2 - 0.04;

        new GLTFLoader().load(
          "/assets/asset-02/urban_compass_asset_02_residential_villa.glb",
          (gltf) => {
            if (!disposed) scene.add(gltf.scene);
          },
          undefined,
          () => setError(ar.demo.villaModalLoadError),
        );

        renderer.setAnimationLoop(() => {
          controls.update();
          renderer.render(scene, camera);
        });

        const resize = () => {
          renderer.setSize(container.clientWidth, container.clientHeight);
          camera.aspect = container.clientWidth / container.clientHeight;
          camera.updateProjectionMatrix();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(container);

        cleanup = () => {
          observer.disconnect();
          renderer.setAnimationLoop(null);
          controls.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch {
        // No WebGL (or three failed to initialise): keep the modal, show text.
        if (!disposed) setError(ar.demo.villaModalWebglError);
      }
    })();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="villa-modal-title"
        className="flex max-h-full w-full max-w-2xl flex-col gap-3 rounded-xl bg-surface p-4 shadow-xl ring-1 ring-line"
      >
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 id="villa-modal-title" className="text-base font-bold text-ink">
              {ar.demo.villaModalTitle}
            </h2>
            <StatusChip status="demo" />
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-ink ring-1 ring-line hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
          >
            {ar.demo.villaModalClose}
          </button>
        </header>

        <div
          ref={containerRef}
          data-testid="villa-canvas"
          className="relative h-[52dvh] min-h-64 w-full overflow-hidden rounded-lg bg-[#eef2f0] ring-1 ring-line"
        >
          {error && (
            <p role="alert" className="absolute inset-0 grid place-items-center p-6 text-center text-sm leading-6 text-ink-muted">
              {error}
            </p>
          )}
        </div>

        <p className="text-xs leading-5 text-ink-muted">{ar.demo.villaModalHint}</p>
        <p role="note" className="rounded-lg bg-violet-50 p-2 text-xs font-medium leading-5 text-violet-900 ring-1 ring-violet-200">
          {ar.demo.villaNote}
        </p>
      </div>
    </div>
  );
}
