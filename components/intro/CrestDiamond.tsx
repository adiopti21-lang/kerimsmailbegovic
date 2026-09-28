"use client";

/* The crest as a real solid, with a different coat of arms on each face.

   Front: Općina Stari Grad. Back: Kanton Sarajevo. One object, one animation —
   the reverse is simply what you see when it turns far enough.

   Edges are modelled, not keyed: the earlier version was a PNG on a plane and
   alphaTest cut its silhouette on a hard threshold, which is why it looked
   ragged. An extruded solid has no alpha at the edge at all.
*/

import { useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { easeInCubic, easeInOutCubic, type Stage } from "./stages";
import { DAMPER_TRACK } from "@/lib/motion";

/* Coast rate after a throw. Deliberately below DAMPER_TRACK (~9.9): the
   release already projected the target forward, so this is the glide, and a
   glide that arrives in 0.4s is not a glide. ~1.2s to settle. */
const GLIDE_RATE = 2.4;

const HALF_W = 0.75;
const TOP_Y = 0.99;
const BOT_Y = -0.99;

/* Resting size and height of the crest while it waits for a click.

   0.78 — stepped down twice on request (1 → 0.88 → 0.78). Sits at exactly
   y=0 now: the name is above it and the two-tier caption below, so the crest
   is the middle of a three-part stack and reads centred only if it IS
   centred. The earlier +0.26 lift compensated for text that hung below it
   alone; with text on both sides that lift just made it look high. */
const SIZE = 0.72;
const REST_Y = 0;

function shieldShape() {
  const s = new THREE.Shape();
  s.moveTo(-HALF_W, TOP_Y);
  s.lineTo(HALF_W, TOP_Y);
  s.lineTo(HALF_W, TOP_Y - 0.78);
  s.bezierCurveTo(HALF_W, -0.16, HALF_W * 0.62, -0.62, 0, BOT_Y);
  s.bezierCurveTo(-HALF_W * 0.62, -0.62, -HALF_W, -0.16, -HALF_W, TOP_Y - 0.78);
  s.closePath();
  return s;
}

/* ExtrudeGeometry's default UVs map to world space, which smears the artwork.
   This pins each face to the shape's bounding box so the crest lands square. */
const uvGenerator = {
  generateTopUV(
    _g: THREE.ExtrudeGeometry,
    vertices: number[],
    a: number,
    b: number,
    c: number
  ) {
    const map = (i: number) =>
      new THREE.Vector2(
        (vertices[i * 3] + HALF_W) / (HALF_W * 2),
        (vertices[i * 3 + 1] - BOT_Y) / (TOP_Y - BOT_Y)
      );
    return [map(a), map(b), map(c)];
  },
  generateSideWallUV() {
    return [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1, 0),
      new THREE.Vector2(1, 1),
      new THREE.Vector2(0, 1),
    ];
  },
};

/* ExtrudeGeometry puts BOTH caps in one group, so front and back would share a
   material and therefore a texture. This walks the cap group's triangles and
   splits them by facing direction, giving three groups: front, walls, back. */
function splitCaps(geo: THREE.ExtrudeGeometry) {
  const normal = geo.getAttribute("normal");
  const capGroups = geo.groups.filter((g) => g.materialIndex === 0);
  const wallGroups = geo.groups.filter((g) => g.materialIndex === 1);

  const next: THREE.BufferGeometry["groups"] = [];

  for (const g of capGroups) {
    let runStart = g.start;
    let runFacing = normal.getZ(g.start) >= 0;

    for (let i = g.start; i < g.start + g.count; i += 3) {
      const facing = normal.getZ(i) >= 0;
      if (facing !== runFacing) {
        next.push({ start: runStart, count: i - runStart, materialIndex: runFacing ? 0 : 2 });
        runStart = i;
        runFacing = facing;
      }
    }
    next.push({
      start: runStart,
      count: g.start + g.count - runStart,
      materialIndex: runFacing ? 0 : 2,
    });
  }

  geo.clearGroups();
  for (const g of [...next, ...wallGroups]) {
    geo.addGroup(g.start, g.count, g.materialIndex);
  }
}

export default function CrestDiamond({
  stage,
  progress,
  pointer,
  light,
  gliding = false,
}: {
  stage: Stage;
  progress: number;
  pointer: { x: number; y: number };
  light: boolean;
  /** Still passed by IntroScene's prop spread, no longer read here: the
      follow rate is now derived from a target response (lib/motion.ts) rather
      than hand-tuned per input, and 0.4s is right for both a cursor and a
      finger. IntroExperience still needs the flag — it is what switches the
      drag from absolute to relative mapping. */
  touch?: boolean;
  /** Set from release until the next touch: coast instead of track. */
  gliding?: boolean;
}) {
  const group = useRef<THREE.Group>(null);

  /* Portrait fit. SIZE is tuned for a landscape screen, where the limiting
     dimension is height. On a phone the limiting dimension is WIDTH: the
     camera's horizontal field narrows with the aspect ratio, and at SIZE the
     crest came out ~70% of the screen wide with the name line landing on top
     of it. So the crest is capped at 52% of the visible width — a no-op on
     desktop (the cap there is ~3x SIZE) and ~0.75x on a 412px phone.
     `viewport` is the visible world-unit box at z=0, which is where the
     crest sits; 1.65 is the modelled width including the bevel. */
  const { viewport, size: canvas } = useThree();
  const size = SIZE * Math.min(1, (viewport.width * 0.46) / (1.65 * SIZE));

  /* One centimetre in world units at z=0 — the float budget is given in cm
     ("ne više od 2 cm gore ni dole"), so the amplitude is fixed in screen
     distance, not in scene units that mean different things per screen.
     37.8 CSS px = 1 cm. */
  const cm = 37.8 / (canvas.height / viewport.height);

  const [front, back] = useLoader(THREE.TextureLoader, [
    "/images/grb-stari-grad.png",
    "/images/grb-kanton-sarajevo.png",
  ]);

  useMemo(() => {
    for (const t of [front, back]) {
      t.colorSpace = THREE.SRGBColorSpace;
      /* 16 is the ceiling every desktop GPU supports; three clamps to the
         device maximum anyway. Anisotropy is what keeps the artwork sharp
         when the shield is turned edge-on — at 8 the stars and the gold
         border smeared as the crest swung past 60°. Trilinear mipmaps do the
         same job for the face-on view. */
      t.anisotropy = 16;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true;
    }

    /* The two artworks do NOT sit the same way on their canvases, and the UVs
       pin the shape's bounding box to the whole texture — so one of them has
       to be zoomed or the solid shows bare canvas around it.

       Measured by scripts/measure-crest-fit.mjs: Stari Grad inks 100% of its
       canvas, Kanton Sarajevo only 90.0% wide × 87.4% tall, sitting on a white
       plate 53px at the sides and 67/109px top/bottom. That plate is exactly
       the white band that was ringing the canton arms, with its gold border
       stranded inside it instead of running along the crest's edge.

       So the back face is zoomed onto its own ink box. The numbers come from
       the measurement, not from taste — rerun that script if the artwork is
       ever replaced.

       The zoom has to be COMBINED with the mirror, not applied after it: the
       back is seen from behind, so without the U flip the canton arms read
       reversed. Flipping u -> 1-u across a zoomed window means negating the
       repeat and moving the offset to the window's far edge. */
    /* IDENTITY mapping now (mirrored in U only). The canton texture is
       BUILT for this geometry by scripts/build-grb-ks.mjs: its gold and
       white rings are drawn at a constant inset from the Stari Grad
       silhouette — the same silhouette the shield is extruded from — with
       the outer 49px reserved for the bevel cut. So, like the front face,
       it maps edge to edge with no zoom. The INK/EASE zoom that used to sit
       here compensated for artwork whose border followed a different
       outline; that artwork is gone. If the texture is ever regenerated,
       run measure-crest-fit.mjs: the ink box should read ~100% × 100%. */
    back.wrapS = THREE.RepeatWrapping;
    back.wrapT = THREE.ClampToEdgeWrapping;
    back.repeat.set(-1, 1);
    back.offset.set(1, 0);
  }, [front, back]);

  const geometry = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(shieldShape(), {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.07,
      bevelSegments: light ? 3 : 6,
      curveSegments: light ? 14 : 26,
      UVGenerator: uvGenerator,
    });
    g.center();
    splitCaps(g);
    return g;
  }, [light]);

  const materials = useMemo(
    () => [
      new THREE.MeshStandardMaterial({
        map: front,
        roughness: 0.28,
        metalness: 0.15,
        envMapIntensity: 1.2,
      }),
      new THREE.MeshStandardMaterial({
        color: "#1d6b5f",
        roughness: 0.22,
        metalness: 0.85,
        flatShading: true,
      }),
      new THREE.MeshStandardMaterial({
        map: back,
        roughness: 0.3,
        metalness: 0.12,
        envMapIntensity: 1.1,
      }),
    ],
    [front, back]
  );

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;

    if (stage === "crest") {
      /* Two harmonics per axis, not one. A single sine is a visible loop; a
         second, slower one at an unrelated period keeps the drift from ever
         repeating in the time anyone watches it. */
      /* Vertical bob capped at ±0.5 cm of screen (the two harmonics sum to
         exactly 0.5 cm at their peaks). Together with the camera's vertical
         parallax (Rig, ≤ ~0.7 cm) the crest never leaves a 2 cm band. */
      g.position.y = REST_Y + (Math.sin(t * 0.6) * 0.72 + Math.sin(t * 0.23) * 0.28) * 0.5 * cm;
      g.position.x = Math.sin(t * 0.4) * 0.1 + Math.sin(t * 0.17) * 0.045;

      /* Pointer x runs the crest across MORE than a half-turn now — 1.3π,
         so the far left and far right of the screen show the back of each
         face, with Stari Grad and Kanton Sarajevo both square-on to the
         viewer at ~±0.4. That is what lets the crest be seen "from all sides"
         while still having a place where each coat of arms is readable.

         Slower on desktop than before (3.4 → 2.2): a heavy object that snaps
         to the cursor reads as a cursor, one that eases after it reads as
         mass. Touch keeps the quicker follow — a finger drag wants to feel
         like it is actually moving the thing. */
      /* 1.5π of travel. Two follow rates, because holding and throwing are
         different acts.

         While the pointer is down the crest should feel *held*: DAMPER_TRACK
         is the first-order rate equivalent to a 0.4s critically damped
         response (k ≈ 10), derived in lib/motion.ts rather than guessed. The
         old 3.0/5.0 pair settled in about 1.3s and 0.8s, which is why the
         shield always seemed to arrive slightly after the hand.

         Once thrown, the target has already been moved out ahead by the
         release velocity (IntroExperience projects it), so a fast rate here
         would teleport the crest to the end of the throw. GLIDE is slow on
         purpose: it is the coast, and it is the part that reads as mass. */
      const follow = gliding ? GLIDE_RATE : DAMPER_TRACK;
      const targetY =
        (pointer.x * 0.5 + 0.5) * Math.PI * 1.5 - Math.PI * 0.25 + Math.sin(t * 0.26) * 0.08;
      g.rotation.y += (targetY - g.rotation.y) * Math.min(1, delta * follow);

      /* NO tilt and NO lean on request ("neka se ne naginje uopće"): the
         shield only turns about its vertical axis. Damped to zero rather
         than set, so a crest mid-tilt when this shipped settles smoothly. */
      g.rotation.x += (0 - g.rotation.x) * Math.min(1, delta * 4);
      g.rotation.z += (0 - g.rotation.z) * Math.min(1, delta * 4);

      // Breathing, barely: under 2% so it never reads as a pulse.
      g.scale.setScalar(size * (1 + 0.018 * Math.sin(t * 0.75)));
    } else if (stage === "charging") {
      const p = easeInOutCubic(progress);
      /* Damped toward centre rather than scaled by (1 - p). Multiplying the
         live position by (1 - p) every frame compounds, so it snapped to zero
         early in the stage instead of settling across it. */
      const k = Math.min(1, delta * (2 + 8 * p));
      g.position.y += (0 - g.position.y) * k;
      g.position.x += (0 - g.position.x) * k;
      g.rotation.x += (0 - g.rotation.x) * Math.min(1, delta * 4);
      g.rotation.z += (0 - g.rotation.z) * Math.min(1, delta * 4);
      g.rotation.y += delta * (1.4 + 10 * p);
      g.scale.setScalar(size * (1 + 0.16 * Math.sin(p * Math.PI)));
    } else if (stage === "bang") {
      const p = easeInCubic(progress);
      g.rotation.y += delta * 16;
      g.scale.setScalar(Math.max(0.001, size * (1 - p)));
    } else {
      g.scale.setScalar(0.001);
    }
  });

  const visible = stage === "crest" || stage === "charging" || stage === "bang";

  return (
    <group ref={group} visible={visible}>
      <mesh geometry={geometry} material={materials} />
      {!light && (
        <mesh position={[0, 0, -0.6]}>
          <circleGeometry args={[2, 48]} />
          <meshBasicMaterial color="#2f6bff" transparent opacity={0.06} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
