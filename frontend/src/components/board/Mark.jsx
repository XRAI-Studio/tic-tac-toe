import { PLAYER_COLORS } from "../../game/logic";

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
      roughness={0.35}
      metalness={0.05}
      transparent={opacity < 1}
      opacity={opacity}
      depthWrite={opacity >= 1}
    />
  );
}

/** A player's piece, lying flat on its tile. `size` is half its width. */
export default function Mark({ playerId, size, opacity = 1, glow = 0.55 }) {
  const color = PLAYER_COLORS[playerId];
  const thick = size * 0.5;
  if (playerId === 0) {
    return [Math.PI / 4, -Math.PI / 4].map((turn) => (
      <mesh key={turn} rotation={[0, turn, 0]}>
        <boxGeometry args={[size * 2.3, thick, size * 0.48]} />
        <MarkMaterial color={color} opacity={opacity} glow={glow} />
      </mesh>
    ));
  }
  if (playerId === 1) {
    return (
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[size * 0.78, size * 0.26, 14, 36]} />
        <MarkMaterial color={color} opacity={opacity} glow={glow} />
      </mesh>
    );
  }
  return (
    <mesh position={[0, size * 0.35, 0]}>
      <coneGeometry args={[size * 1.05, size * 1.3, 3]} />
      <MarkMaterial color={color} opacity={opacity} glow={glow} />
    </mesh>
  );
}
