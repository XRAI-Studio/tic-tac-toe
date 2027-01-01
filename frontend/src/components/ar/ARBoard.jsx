import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { IfInSessionMode, XR, createXRStore, useXR, useXRStore } from "@react-three/xr";
import { Handle, HandleTarget } from "@react-three/handle";
import * as THREE from "three";
import { arMetrics, placeInFront, surfaceUnder } from "../../game/arLayout";
import BoardScene, { BoardLights } from "../board/BoardScene";
import { LabelPlate } from "../board/Label";
import { isQuestApp } from "../../quest/isQuestApp";

// One gesture does everything: pinch. Pinching inside a square and pointing at it from
// further away both work, and with controllers the trigger does the same job. Finger-poke is
// off because a hand passing through the board would drop pieces by accident. No hand or
// controller models are drawn, because the player sees their real ones.
const RAY = { minDistance: 0 };
const store = createXRStore({
  hand: { model: false, touchPointer: false, grabPointer: { radius: 0.04 }, rayPointer: RAY },
  controller: { model: false, grabPointer: false, rayPointer: RAY },
  handTracking: true,
  // The store app does not ask for the room map, so there the board floats where it is put.
  planeDetection: !isQuestApp(),
  meshDetection: false,
  anchors: false,
  hitTest: false,
  layers: false,
  domOverlay: false,
  frameRate: false,
  emulate: false,
  offerSession: false,
  enterGrantedSession: false,
});

const BAR_LIFT = 0.05;
const SIZE_LIMITS = [0.6, 2];

/** Real flat surfaces the headset knows about, in room coordinates. Empty unless the player
 *  has set up their room and allowed the page to use it; the board then simply floats. */
function readSurfaces(planes, frame, room) {
  const point = new THREE.Vector3();
  const toRoom = new THREE.Matrix4();
  return planes
    .filter((p) => p.orientation === "horizontal")
    .map((p) => {
      const pose = frame.getPose(p.planeSpace, room);
      if (!pose) return null;
      toRoom.fromArray(pose.transform.matrix);
      const outline = p.polygon.map(({ x, y, z }) => {
        point.set(x, y, z).applyMatrix4(toRoom);
        return { x: point.x, z: point.z };
      });
      return { y: pose.transform.position.y, outline };
    })
    .filter(Boolean);
}

function PanelButton({ label, x, y, width = 0.084, height = 0.036, color = "#121822", onPress, disabled, selected }) {
  const [over, setOver] = useState(false);
  return (
    <group position={[x, y, 0]}>
      <mesh
        onPointerDown={disabled ? undefined : (e) => { e.stopPropagation(); onPress(); }}
        onPointerOver={() => setOver(true)}
        onPointerOut={() => setOver(false)}
      >
        <boxGeometry args={[width, height, 0.008]} />
        <meshBasicMaterial color={(over || selected) && !disabled ? "#4A68FF" : color} transparent opacity={disabled ? 0.35 : 0.92} />
      </mesh>
      <LabelPlate
        text={label}
        position={[0, 0, 0.006]}
        height={height * 0.67}
        background="rgba(0,0,0,0)"
        color={disabled ? "#64748B" : "#FFFFFF"}
      />
    </group>
  );
}

const MENU_STEP = { x: 0.092, y: 0.044 };

/** The headset app's choices, in rows of buttons. There is no flat page to go back to in the
 *  app, so everything a player can choose has to be reachable here. */
function Menu({ position, title, rows, onQuit }) {
  const middle = (rows.length - 1) / 2;
  return (
    <group position={position} rotation={[-Math.PI / 4, 0, 0]}>
      <LabelPlate text={title} position={[0, (middle + 1) * MENU_STEP.y, 0]} height={0.034} background="rgba(5,5,10,0.9)" color="#FFFFFF" />
      {rows.map((row, r) => row.map(({ label, selected, quits, onPress }, i) => (
        <PanelButton
          key={label}
          label={label}
          selected={selected}
          x={(i - (row.length - 1) / 2) * MENU_STEP.x}
          y={(middle - r) * MENU_STEP.y}
          onPress={quits ? () => { onQuit(); onPress(); } : onPress}
        />
      )))}
    </group>
  );
}

/** Whose turn it is, and the buttons, on a small panel tilted up at the player. */
function Panel({ position, status, hint, canUndo, exploded, menu, onUndo, onToggleExplode, onNewGame, onMenu }) {
  const xr = useXRStore();
  const leave = () => xr.getState().session?.end();
  if (menu) return <Menu position={position} {...menu} onQuit={leave} />;
  return (
    <group position={position} rotation={[-Math.PI / 4, 0, 0]}>
      <LabelPlate text={status.text} position={[0, 0.03, 0]} height={0.04} background="rgba(5,5,10,0.9)" color="#FFFFFF" border={status.color} />
      {hint && (
        <LabelPlate text={hint} position={[0, -0.005, 0]} height={0.022} background="rgba(5,5,10,0.75)" color="#CBD5E1" />
      )}
      {/* Undo is the big one: a pinch in the wrong square has to be easy to take back. */}
      <PanelButton
        label="Undo" x={0} y={-0.055} width={0.268} height={0.052}
        color={canUndo ? "#2B4FFF" : undefined} disabled={!canUndo} onPress={onUndo}
      />
      <PanelButton label={exploded ? "Stack" : "Spread"} x={-0.092} y={-0.106} onPress={onToggleExplode} />
      <PanelButton label="New game" x={0} y={-0.106} onPress={onNewGame} />
      <PanelButton label={onMenu ? "Menu" : "Exit AR"} x={0.092} y={-0.106} onPress={onMenu || leave} />
    </group>
  );
}

/** The board, its grab bar and its panel, standing somewhere in the player's room. */
export function Tabletop({ scene, panel }) {
  const rig = useRef(null);
  const handle = useRef(null);
  const todo = useRef({ place: true, settle: false });
  const [barHot, setBarHot] = useState(false);
  const xr = useXRStore();
  const visibility = useXR((s) => s.visibilityState);
  const room = useXR((s) => s.originReferenceSpace);
  const { scale, width } = arMetrics(scene.N);

  // Unseen until it has a place to stand, rather than flashing up at the player's feet.
  useLayoutEffect(() => { if (rig.current) rig.current.visible = false; }, []);

  // Opening the Quest menu mid-drag never reports the pinch ending, so let go here.
  useEffect(() => {
    if (visibility !== "visible") handle.current?.cancel();
  }, [visibility]);

  // Re-centring the headset (holding the Meta button) brings the board back in front.
  useEffect(() => {
    if (!room) return undefined;
    const again = () => { todo.current.place = true; };
    room.addEventListener("reset", again);
    return () => room.removeEventListener("reset", again);
  }, [room]);

  useFrame(({ gl }, _dt, frame) => {
    const group = rig.current;
    const space = gl.xr.getReferenceSpace();
    if (!group || !frame || !space) return;

    if (todo.current.place) {
      const pose = frame.getViewerPose(space);
      if (!pose) return; // tracking has not started yet; try again next frame
      const { position, orientation: o } = pose.transform;
      const look = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(o.x, o.y, o.z, o.w));
      const spot = placeInFront(position, look);
      group.position.set(spot.x, spot.y, spot.z);
      group.rotation.set(0, spot.turn, 0, "YXZ");
      group.visible = true;
      todo.current.place = false;
    }

    if (todo.current.settle) {
      todo.current.settle = false;
      const y = surfaceUnder(group.position, readSurfaces(xr.getState().detectedPlanes, frame, space));
      if (y !== null) group.position.y = y + 0.01;
    }
  });

  return (
    <HandleTarget ref={rig}>
      <group position={[0, BAR_LIFT, 0]} scale={scale}>
        <BoardScene {...scene} anchor="bottom" theme="dark" pickOn="press" />
      </group>
      <Handle
        ref={handle}
        targetRef="from-context"
        rotate={{ x: false, y: true, z: false }}
        scale={{ uniform: true, x: SIZE_LIMITS, y: SIZE_LIMITS, z: SIZE_LIMITS }}
        apply={(state, target) => {
          target.position.copy(state.current.position);
          target.rotation.order = state.current.rotation.order;
          target.quaternion.copy(state.current.quaternion);
          target.scale.copy(state.current.scale);
          if (state.last) todo.current.settle = true;
        }}
      >
        <mesh
          position={[0, 0.015, width / 2 + 0.075]}
          onPointerOver={() => setBarHot(true)}
          onPointerOut={() => setBarHot(false)}
        >
          <boxGeometry args={[0.2, 0.022, 0.03]} />
          <meshStandardMaterial color={barHot ? "#FFFFFF" : "#94A3B8"} roughness={0.4} />
        </mesh>
      </Handle>
      <Panel position={[0, 0.03, width / 2 + 0.17]} {...panel} />
    </HandleTarget>
  );
}

/** Tells the page that AR can be entered. It must be ready before the button is pressed,
 *  because browsers only allow AR to start directly from a press. */
function Ready({ onReady }) {
  useEffect(() => {
    onReady(() => store.enterAR());
    return () => onReady(null);
  }, [onReady]);
  return null;
}

/**
 * The AR version of the board. It has its own unseen canvas, so the flat page is untouched,
 * and it draws the very same game: both views are handed the same board and the same moves.
 */
export default function ARBoard({ scene, panel, onReady, onPresenting }) {
  useEffect(() => {
    const stop = store.subscribe((now, before) => {
      if (now.session !== before.session) onPresenting(!!now.session);
    });
    return () => {
      stop();
      store.getState().session?.end().catch(() => {});
    };
  }, [onPresenting]);

  return (
    <div aria-hidden="true" style={{ position: "fixed", left: 0, bottom: 0, width: 2, height: 2, opacity: 0, pointerEvents: "none" }}>
      <Canvas frameloop="demand" dpr={1} gl={{ alpha: true, antialias: true }}
        // Lets the player lean right in without the board being cut off close to their eyes.
        onCreated={({ gl }) => { gl.xr.getCamera().near = 0.02; }}
      >
        <XR store={store}>
          <Ready onReady={onReady} />
          <IfInSessionMode allow="immersive-ar">
            <BoardLights />
            <Tabletop scene={scene} panel={panel} />
          </IfInSessionMode>
        </XR>
      </Canvas>
    </div>
  );
}
