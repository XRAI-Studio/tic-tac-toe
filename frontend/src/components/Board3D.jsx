import { useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { TrackballControls, PerspectiveCamera } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { ZOOM_LIMIT, cameraFraming } from "../game/boardLayout";
import { lookById } from "../game/boardLooks";
import BoardScene, { BoardLights } from "./board/BoardScene";

const NOTHING_COVERED = { top: 0, bottom: 0 };

/** Frames the whole spread-out board for the current window shape, on start, when the window
 *  changes shape, and again whenever `resetToken` changes (the Reset View button). */
function FramedCamera({ N, resetToken, covered, room }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  useEffect(() => {
    const { dist, fov, shift } = cameraFraming(N, width, height, covered, room);
    controls?.reset?.();
    // Looking down at about 30 degrees keeps every level's floor in view, and standing only a
    // little to the side keeps the long spikes of a star looking like an X.
    camera.position.set(0.32, 0.52, 0.79).normalize().multiplyScalar(dist);
    camera.up.set(0, 1, 0);
    camera.fov = fov;
    camera.lookAt(0, 0, 0);
    if (shift) camera.setViewOffset(width, height, 0, shift, width, height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }, [N, width, height, resetToken, covered, room, camera, controls]);
  return null;
}

export default function Board3D({ N, resetToken, covered = NOTHING_COVERED, paused = false, ...scene }) {
  return (
    <Canvas
      frameloop={paused ? "never" : "always"}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      style={{ width: "100%", height: "100%", background: "transparent", touchAction: "none" }}
      className="no-select"
      data-testid="board-canvas"
    >
      <PerspectiveCamera makeDefault position={[6, 5, 7]} fov={42} />
      <FramedCamera N={N} resetToken={resetToken} covered={covered} room={lookById(scene.look).room} />
      <BoardLights />
      <BoardScene N={N} {...scene} />
      {/* TrackballControls: full 3-axis rotation including roll (z-axis). Pinch + scroll zoom. */}
      <TrackballControls
        makeDefault
        rotateSpeed={3.5}
        zoomSpeed={1.2}
        panSpeed={0.4}
        noPan={false}
        minDistance={4}
        maxDistance={ZOOM_LIMIT}
        dynamicDampingFactor={0.15}
        staticMoving={false}
      />
      {/* A light touch of glow. Strong glow smears edges together and hides depth. */}
      <EffectComposer>
        <Bloom intensity={0.35} luminanceThreshold={0.6} luminanceSmoothing={0.25} mipmapBlur />
      </EffectComposer>
    </Canvas>
  );
}
