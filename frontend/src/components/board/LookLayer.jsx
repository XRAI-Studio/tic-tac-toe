import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PLAIN } from "../../game/boardLooks";

/** Fetches the art the first time a look is chosen. Until it arrives, or if it can't be had,
 *  this is null and the board stays plain, so a game never waits for its scenery. */
export function useLookArt(id) {
  const [art, setArt] = useState(null);
  useEffect(() => {
    if (!id || id === PLAIN.id) return undefined;
    let wanted = true;
    import("../../looks")
      .then((m) => { if (wanted) setArt({ id, create: m.createLook }); })
      .catch((err) => console.error("[looks] staying with the plain board:", err));
    return () => { wanted = false; };
  }, [id]);
  return art && art.id === id ? art : null;
}

const calm = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

/**
 * A board look: its frame, its life and its pieces. It stands on level 1 and never takes part
 * in pointing. `heights(spread)` says where level 1 is, `spread` is a ref running from 0
 * (stacked) to 1, and `scenery` paints the surroundings too, which AR leaves to the room.
 */
export default function LookLayer({ art, N, tints, pieces, spread, footY, scenery }) {
  const look = useMemo(() => art.create(art.id, { N, tints, room: !scenery }), [art, N, tints, scenery]);
  useEffect(() => () => look.dispose(), [look]);
  useEffect(() => { look.setPieces(pieces); }, [look, pieces]);

  const group = useRef(null);
  const time = useRef(3);
  const eye = useMemo(() => new THREE.Vector3(), []);
  const world = useThree((s) => s.scene);
  useEffect(() => {
    if (!look.surround) return undefined;
    world.add(look.surround); // not in the board's group: it belongs to the view, not the board
    return () => { world.remove(look.surround); };
  }, [look, world]);

  useFrame(({ camera, gl }, dt) => {
    const g = group.current;
    if (!g) return;
    const still = calm();
    if (!still) time.current += Math.min(dt, 0.1);
    g.position.y = footY(spread.current);
    g.updateWorldMatrix(true, false);
    camera.getWorldPosition(eye);
    if (look.surround) look.surround.position.copy(eye); // always as far off as ever
    g.worldToLocal(eye);
    const view = gl.xr?.isPresenting ? gl.xr.getCamera().cameras?.[0]?.viewport : null;
    look.update(time.current, dt, eye, spread.current, view?.w || gl.domElement?.height || 600, still);
  });

  return <group ref={group}><primitive object={look.root} /></group>;
}
