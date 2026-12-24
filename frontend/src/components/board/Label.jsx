import { useEffect, useMemo } from "react";
import { makeLabelTexture } from "./labelTexture";

const noRaycast = () => null;

function useLabel(text, background, color, border) {
  const label = useMemo(
    () => makeLabelTexture(text, { background, color, border }),
    [text, background, color, border]
  );
  useEffect(() => () => label?.texture.dispose(), [label]);
  return label;
}

/** A label that always turns to face the viewer. `onTop` draws it over the board. */
export function LabelSprite({ text, position, height = 0.3, background, color, border, opacity = 1, onTop = false }) {
  const label = useLabel(text, background, color, border);
  if (!label) return null;
  return (
    <sprite position={position} scale={[height * label.aspect, height, 1]} renderOrder={onTop ? 20 : 5} raycast={noRaycast}>
      <spriteMaterial map={label.texture} transparent opacity={opacity} depthTest={!onTop} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}

/** A label painted on a flat plate, for panels and buttons in AR. */
export function LabelPlate({ text, position, height, background, color, border }) {
  const label = useLabel(text, background, color, border);
  if (!label) return null;
  return (
    <mesh position={position} raycast={noRaycast}>
      <planeGeometry args={[height * label.aspect, height]} />
      <meshBasicMaterial map={label.texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
