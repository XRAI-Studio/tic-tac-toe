import { useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import BoardScene, { BoardLights } from "../components/board/BoardScene";
import { emptyBoard, idx } from "../game/logic";

// Draws the real board on a see-through background, so that the store pictures show the actual
// game. Only in builds made with REACT_APP_STUDIO=1; the published site does not contain it.
// Open #/studio?s={...} with: N, moves [[player, level, row, col], …] counted from 1,
// win (cells in the same form), cam, look (the point looked at), dress (a board look: bamboo,
// jail or space), scenery (false keeps the background see-through), fov, spread, hover, and clean to leave the
// level names off, for artwork that may carry no words but the title; bare draws the pieces alone.

function Shot({ cam, look, fov, clean, bare }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.position.set(...cam);
    camera.fov = fov;
    camera.near = 0.1;
    camera.far = 200;
    camera.lookAt(...look);
    camera.updateProjectionMatrix();
  }, [camera, cam, look, fov]);
  // Labels are drawn with a web font and levels glide into place, so let both settle.
  useFrame(({ clock, scene }) => {
    scene.traverse((o) => {
      if ((clean || bare) && o.isSprite) o.visible = false;
      if (bare && o.material?.isMeshBasicMaterial) o.visible = false;
    });
    if (clock.elapsedTime > 1.5) window.__shotReady = true;
  });
  return null;
}

export default function Studio() {
  const shot = useMemo(() => {
    const raw = new URLSearchParams(window.location.hash.split("?")[1]).get("s");
    return { N: 3, moves: [], cam: [3.2, 5.2, 7.9], look: [0, 0, 0], fov: 42, spread: true, ...JSON.parse(raw || "{}") };
  }, []);
  const flat = ([l, r, c]) => idx(shot.N, l - 1, r - 1, c - 1);
  const board = emptyBoard(shot.N);
  shot.moves.forEach(([player, ...cell]) => { board[flat(cell)] = player; });
  useEffect(() => { document.documentElement.style.background = document.body.style.background = "transparent"; }, []);
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 100 }}>
      <Canvas dpr={1} gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}>
        <Shot {...shot} />
        <BoardLights />
        <BoardScene
          N={shot.N} board={board} currentPlayer={shot.player ?? 0} onPlay={() => {}} exploded={shot.spread} theme="dark"
          look={shot.dress} scenery={shot.scenery !== false}
          winningLine={shot.win ? shot.win.map(flat) : null} disabled={!shot.hover}
          hovered={shot.hover ? flat(shot.hover) : null} onHover={() => {}}
        />
      </Canvas>
    </div>
  );
}
