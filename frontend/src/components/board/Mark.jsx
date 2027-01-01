import * as THREE from "three";
import { PLAYER_COLORS } from "../../game/logic";
import { starTriangles } from "../../game/starShape";

// One star shape, shared by every star on the board.
const STAR = new THREE.BufferGeometry();
STAR.setAttribute("position", new THREE.Float32BufferAttribute(starTriangles(), 3));
STAR.computeVertexNormals(); // no shared corners, so every face stays flat and crisp

/** Lit from outside with only a little glow of their own: a fully glowing shape has no light
 *  and dark sides, which is what made near and far marks look the same. */
function MarkMaterial({ color, opacity, glow }) {
  // A new material when fading starts or stops: three fixes "solid or see-through" when it
  // first builds one, so changing it later would be ignored.
  return (
    <meshStandardMaterial
      key={opacity < 1 ? "faded" : "solid"}
      color={color}
      emissive={color}
      emissiveIntensity={glow}
      roughness={0.3}
      metalness={0.05}
      transparent={opacity < 1}
      opacity={opacity}
      depthWrite={opacity >= 1}
    />
  );
}

/** A player's piece, standing on its tile: a spiky star, an orb, or a pyramid. `size` is half
 *  its height, and its middle is at the origin. */
export default function Mark({ playerId, size, opacity = 1, glow = 0.3 }) {
  const color = PLAYER_COLORS[playerId];
  if (playerId === 0) {
    return (
      <mesh geometry={STAR} scale={size}>
        <MarkMaterial color={color} opacity={opacity} glow={glow} />
      </mesh>
    );
  }
  if (playerId === 1) {
    return (
      <mesh>
        <sphereGeometry args={[size, 32, 20]} />
        <MarkMaterial color={color} opacity={opacity} glow={glow} />
      </mesh>
    );
  }
  return (
    <mesh position={[0, size * -0.35, 0]}>
      <coneGeometry args={[size * 1.05, size * 1.3, 3]} />
      <MarkMaterial color={color} opacity={opacity} glow={glow} />
    </mesh>
  );
}
