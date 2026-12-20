"use client";

/* ============================================================================
   The 3D half of the intro: the crest, suspended in vacuum.

   The globe used to live here too. It has been removed — a stylised sphere
   ran out of texture detail long before the dive reached a city, so the
   descent now runs on real satellite imagery in the DOM (SatelliteDive),
   where a 900px JPEG beats anything a 110m coastline map can do.

   three + @react-three/fiber only; drei was not worth the weight for a
   texture hook.
   ========================================================================== */

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import CrestDiamond from "./CrestDiamond";
import { type Stage, easeInOutCubic } from "./stages";

type SceneProps = {
  stage: Stage;
  progress: number;
  pointer: { x: number; y: number };
  light: boolean;
  touch?: boolean;
  /** Set while the crest is coasting after a thrown release. */
  gliding?: boolean;
};

type RootProps = SceneProps & { onReady?: () => void };

/* Fires once the crest texture has resolved and a frame is actually up. The
   idle affordance keys off this rather than mount: three.js is a large
   dynamic import, and timing from mount showed the hint before the crest. */
function ReadySignal({ onReady }: { onReady?: () => void }) {
  const fired = useRef(false);
  useFrame(() => {
    if (fired.current) return;
    fired.current = true;
    onReady?.();
  });
  return null;
}

/* Round, soft-edged stars. The default PointsMaterial dot is a hard square,
   which at any size reads as pixel dirt rather than as a star — the single
   biggest thing separating "dots on black" from photographic space. */
function useStarSprite() {
  return useMemo(() => {
    const S = 64;
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.85)");
    g.addColorStop(0.55, "rgba(190,215,255,0.28)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

function Starfield({ stage, progress, light }: SceneProps) {
  const count = light ? 1100 : 3200;
  const ref = useRef<THREE.Points>(null);
  const sprite = useStarSprite();

  const { positions, speeds, colors } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 2] = -Math.random() * 120;
      speeds[i] = 0.4 + Math.random() * 1.6;

      /* Real fields are mostly faint with a few bright ones. A uniform
         brightness is what makes a starfield look generated. */
      const bright = Math.pow(Math.random(), 3);
      const warm = Math.random() < 0.12;
      const r = warm ? 1 : 0.78 + Math.random() * 0.22;
      const g = warm ? 0.86 : 0.85 + Math.random() * 0.15;
      const b = warm ? 0.72 : 1;
      /* Floor raised 0.28 → 0.38 on request ("izrazi zvijezde, ali ne mnogo"):
         the faint majority show, the bright few are unchanged. */
      const lum = 0.38 + bright * 0.62;
      colors[i * 3] = r * lum;
      colors[i * 3 + 1] = g * lum;
      colors[i * 3 + 2] = b * lum;
    }
    return { positions, speeds, colors };
  }, [count]);

  useFrame((_, delta) => {
    const pts = ref.current;
    if (!pts) return;

    const warp =
      stage === "descent" ? 30 * easeInOutCubic(progress) + 8 :
      stage === "bang" ? 14 * progress :
      stage === "charging" ? 1.2 + 4 * progress :
      0.25;

    const arr = pts.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 2] += speeds[i] * warp * delta * 12;
      if (arr[i * 3 + 2] > 6) {
        arr[i * 3 + 2] = -120;
        arr[i * 3] = (Math.random() - 0.5) * 60;
        arr[i * 3 + 1] = (Math.random() - 0.5) * 60;
      }
    }
    pts.geometry.attributes.position.needsUpdate = true;

    const mat = pts.material as THREE.PointsMaterial;
    mat.size = stage === "descent" ? 0.19 + 0.2 * progress : 0.19;
    // Fades out as the satellite imagery takes over.
    mat.opacity =
      stage === "descent" ? Math.max(0, 1 - progress * 1.5) :
      stage === "arrival" ? 0 :
      1;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={count}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
          count={count}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        vertexColors
        size={0.19}
        sizeAttenuation
        transparent
        opacity={1}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* Camera parallax. Widened and quickened together with the crest's own
   pointer response — the two have to move as one, or the object answers the
   cursor while the viewpoint stays nailed down, which is what made the whole
   thing feel constrained. The lookAt target drifts with the pointer too, so
   the crest is framed slightly off-axis rather than always dead centre. */
function Rig({ stage, pointer }: SceneProps) {
  const { camera } = useThree();
  useFrame((_, delta) => {
    const live = stage === "crest";
    const tx = live ? pointer.x * 0.38 : 0;
    /* Vertical parallax cut 0.28 → 0.12 (~0.7 cm of screen at 900px): the
       crest's up/down travel is budgeted at 2 cm all in, and this was the
       larger half of it. */
    const ty = live ? pointer.y * 0.12 : 0;
    const k = Math.min(1, delta * 3);
    camera.position.x += (tx - camera.position.x) * k;
    camera.position.y += (ty - camera.position.y) * k;
    camera.lookAt(live ? pointer.x * 0.06 : 0, live ? pointer.y * 0.02 : 0, 0);
  });
  return null;
}

export default function IntroScene({ onReady, ...props }: RootProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 4.2], fov: 52 }}
      /* DPR ceilings raised for sharpness: 2 → 2.5 on desktop, 1.5 → 2 on
         the light tier. Phones are routinely 3x, and rendering the crest at
         1.5 on a 3x screen is what made it look soft there. Antialias stays
         on for light too — its cost is small next to the canvas size, and
         the bevel edges are where the crest earns its depth. */
      dpr={props.light ? [1, 2] : [1, 2.5]}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: true }}
      /* From the descent on, the opaque dive canvas (SatelliteDive) covers
         this one completely. Rendering the crest at DPR 2.5 underneath it
         only stole GPU time from the dive — on a phone, most of it. */
      frameloop={
        props.stage === "descent" || props.stage === "arrival" || props.stage === "done"
          ? "never"
          : "always"
      }
    >
      {/* No opaque background: the nebula and planet-halo behind this canvas
          are CSS layers. Gradients that large are far cheaper and smoother
          painted by the compositor than rendered as geometry. */}

      {/* Three-point rig: the bevels only read as facets if light arrives from
          more than one direction. */}
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 3, 5]} intensity={2.4} color="#eaf1ff" />
      <directionalLight position={[-5, -1, 2]} intensity={1.1} color="#c87f4a" />
      <pointLight position={[0, 2, 3]} intensity={2.2} color="#9fe0c8" distance={12} />

      {/* Starfield stays outside the boundary: useLoader suspends, and a
          shared boundary blanked the stars too while the texture loaded. */}
      <Starfield {...props} />
      <Rig {...props} />

      <Suspense fallback={null}>
        <CrestDiamond {...props} />
        <ReadySignal onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
