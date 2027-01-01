import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PLAYER_COLORS } from "../../game/logic";
import {
  LEVEL_INK, LEVEL_TINTS, TILE_THICKNESS, boardSpec, cellName, guideFor, levelY, markCenterY, tileCenter, traySize,
} from "../../game/boardLayout";
import { LabelSprite } from "./Label";
import LookLayer, { useLookArt } from "./LookLayer";
import Mark from "./Mark";

const noRaycast = () => null;
// Which headset pointers meet a shape. A hand inside the board is a "grab" pointer, and the
// beam from a hand or controller is not. The flat page has neither and ignores this.
const BEAMS = { deny: "grab" };
const REACHING_IN = { allow: "grab" };

/** The lines of one level's grid, merged into a single shape so a level costs one draw. */
function buildGridGeometry(N) {
  const { step } = boardSpec(N);
  const size = traySize(N);
  const parts = [];
  for (let i = 0; i <= N; i++) {
    const at = -size / 2 + i * step;
    const w = i === 0 || i === N ? 0.055 : 0.022;
    parts.push(new THREE.BoxGeometry(size + 0.055, w, w).translate(0, 0, at));
    parts.push(new THREE.BoxGeometry(w, w, size + 0.055).translate(at, 0, 0));
  }
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

function tileLook({ value, guide, isWinning, tint }) {
  if (isWinning) return { color: PLAYER_COLORS[value], opacity: 0.6 };
  if (guide === "target") return { color: tint, opacity: 0.55 };
  if (guide === "stack") return { color: tint, opacity: 0.3 };
  if (guide === "cross") return { color: tint, opacity: 0.16 };
  if (value !== null) return { color: PLAYER_COLORS[value], opacity: 0.26 };
  return null;
}

const Cell = memo(function Cell({
  N, flat, value, currentPlayer, guide, isWinning, isLast, dim, faded, disabled, tint, pickOn, dressed, onPick, onTouch, onEnter, onLeave,
}) {
  const { step, tile, mark } = boardSpec(N);
  const { x, z } = tileCenter(N, Math.floor(flat / N) % N, flat % N);
  const look = tileLook({ value, guide, isWinning, tint });
  const ghost = value === null && guide === "target" && !disabled;
  const byClick = pickOn === "click";
  const pointing = {
    onPointerOver: (e) => { e.stopPropagation(); onEnter(flat, e.pointerId); },
    onPointerOut: (e) => onLeave(flat, e.pointerId),
    onClick: byClick ? (e) => { e.stopPropagation(); onPick(flat, e); } : undefined,
    onPointerDown: byClick ? (e) => onTouch(flat, e) : (e) => { e.stopPropagation(); onPick(flat, e); },
    onPointerUp: byClick ? (e) => onTouch(flat, e) : undefined,
  };

  return (
    <group position={[x, 0, z]}>
      {/* The parts you point at, unseen. Pointing, by mouse, finger or a headset's beam, meets
          the square itself: anything taller stands in front of the square behind it and takes
          its clicks. Only a piece gets a shape of its own, just its size. */}
      {!dim && (
        <>
          <mesh name="square" visible={false} pointerEventsType={BEAMS} {...pointing}>
            <boxGeometry args={[step * 0.98, TILE_THICKNESS, step * 0.98]} />
          </mesh>
          {value !== null && (
            <mesh name="piece" visible={false} position={[0, markCenterY(N), 0]} pointerEventsType={BEAMS} {...pointing}>
              <sphereGeometry args={[mark, 12, 8]} />
            </mesh>
          )}
          {/* In a headset, pinching anywhere in the space above the square counts too. */}
          {pickOn === "press" && (
            <mesh name="reach" visible={false} position={[0, step * 0.25, 0]} pointerEventsType={REACHING_IN} {...pointing}>
              <boxGeometry args={[step * 0.98, step * 0.5, step * 0.98]} />
            </mesh>
          )}
        </>
      )}
      {look && (
        <mesh raycast={noRaycast}>
          <boxGeometry args={[tile, TILE_THICKNESS, tile]} />
          <meshBasicMaterial color={look.color} transparent opacity={dim ? look.opacity * 0.35 : look.opacity} depthWrite={false} />
        </mesh>
      )}
      {isLast && !isWinning && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, TILE_THICKNESS, 0]} raycast={noRaycast}>
          <ringGeometry args={[tile * 0.68, tile * 0.74, 4, 1, Math.PI / 4]} />
          <meshBasicMaterial color={tint} transparent opacity={dim ? 0.3 : 0.95} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}
      {/* A board look draws its own pieces, all the stars in one go. */}
      {!dressed && (value !== null || ghost) && (
        <group position={[0, markCenterY(N), 0]}>
          <Mark
            playerId={value !== null ? value : currentPlayer}
            size={mark}
            opacity={ghost ? 0.5 : dim || faded ? 0.28 : 1}
            glow={isWinning ? 1.1 : 0.3}
          />
        </group>
      )}
    </group>
  );
});

function LevelTray({ N, level, tint, ink, dim, grid, target, dressed }) {
  const size = traySize(N);
  const edge = size / 2 + 0.34;
  const isTargetLevel = target !== null && Math.floor(target / (N * N)) === level;
  const fade = dim ? 0.3 : 1;
  const rowCol = useMemo(() => Array.from({ length: N }, (_, i) => i), [N]);
  return (
    <group>
      <mesh position={[0, -TILE_THICKNESS, 0]} raycast={noRaycast}>
        <boxGeometry args={[size, TILE_THICKNESS, size]} />
        <meshBasicMaterial color={tint} transparent opacity={0.07 * fade} depthWrite={false} />
      </mesh>
      <mesh geometry={grid} raycast={noRaycast}>
        <meshBasicMaterial color={tint} transparent opacity={0.8 * fade} toneMapped={false} />
      </mesh>
      {/* The level's name on two opposite corners, so one is in view from any side. */}
      {[1, -1].map((side) => (
        <LabelSprite
          key={side}
          text={`L${level + 1}`}
          position={[-side * edge, 0.05, side * edge]}
          height={0.42}
          background={tint}
          color={ink}
          opacity={fade}
          onTop={dressed} // never behind a frame
        />
      ))}
      {isTargetLevel && rowCol.map((i) => (
        <group key={i}>
          <LabelSprite text={`C${i + 1}`} position={[tileCenter(N, 0, i).x, 0.05, edge]} height={0.24} background="rgba(5,5,10,0.75)" color="#FFFFFF" />
          <LabelSprite text={`R${i + 1}`} position={[edge, 0.05, tileCenter(N, i, 0).z]} height={0.24} background="rgba(5,5,10,0.75)" color="#FFFFFF" />
        </group>
      ))}
    </group>
  );
}

function WinLine({ N, cells, color, spread, anchor }) {
  const curve = useMemo(() => {
    const at = (flat) => {
      const l = Math.floor(flat / (N * N));
      const { x, z } = tileCenter(N, Math.floor(flat / N) % N, flat % N);
      return new THREE.Vector3(x, levelY(N, l, spread, anchor) + markCenterY(N), z);
    };
    return new THREE.LineCurve3(at(cells[0]), at(cells[cells.length - 1]));
  }, [N, cells, spread, anchor]);
  return (
    <mesh raycast={noRaycast}>
      <tubeGeometry args={[curve, 1, 0.06, 12, false]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.8} toneMapped={false} />
    </mesh>
  );
}

/**
 * The board itself: one see-through tray per level, pieces standing on their tiles, and a guide
 * that names the tile being pointed at. Needs lights and a camera from whoever draws it.
 *
 * hovered / onHover are optional: pass a state value and its setter to share the pointed-at
 * cell with other views. pickOn "press" places a piece the moment a pinch starts, for headsets,
 * where a hand drifts too much for a press and release to land on the same tile.
 *
 * look dresses the board (see game/boardLooks.js); scenery also paints what is behind it, which
 * is left out in AR, where that is the player's room.
 */
export default function BoardScene({
  N, board, currentPlayer, onPlay, winningLine, disabled, exploded, activeLevel = null, lastMove = null,
  theme = "dark", anchor = "center", pickOn = "click", hovered: hoveredProp, onHover: onHoverProp,
  look = null, scenery = pickOn === "click",
}) {
  const [ownHover, setOwnHover] = useState(null);
  const setHovered = onHoverProp || setOwnHover;
  const hovered = onHoverProp ? hoveredProp ?? null : ownHover;
  const tints = LEVEL_TINTS[theme] || LEVEL_TINTS.dark;

  const grid = useMemo(() => buildGridGeometry(N), [N]);
  useEffect(() => () => grid.dispose(), [grid]);

  const winSet = useMemo(() => new Set(winningLine || []), [winningLine]);
  const levels = useMemo(() => Array.from({ length: N }, (_, l) => l), [N]);

  // Levels glide between stacked and spread out.
  const spreadNow = useRef(exploded ? 1 : 0);
  const levelRefs = useRef([]);
  useFrame((_, dt) => {
    const goal = exploded ? 1 : 0;
    spreadNow.current += (goal - spreadNow.current) * Math.min(1, dt * 6);
    levels.forEach((l) => {
      const g = levelRefs.current[l];
      if (g) g.position.y = levelY(N, l, spreadNow.current, anchor);
    });
  });

  const art = useLookArt(look);
  const footY = useCallback((spread) => levelY(N, 0, spread, anchor), [N, anchor]);
  const pieces = useMemo(() => {
    if (!art) return [];
    const list = [];
    board.forEach((player, flat) => {
      if (player === null) return;
      const won = winSet.has(flat), dim = activeLevel !== null && activeLevel !== Math.floor(flat / (N * N));
      list.push({ flat, player, won, faded: dim || (!!winningLine && !won) });
    });
    if (hovered !== null && board[hovered] === null && !disabled) list.push({ flat: hovered, player: currentPlayer, faded: true });
    return list;
  }, [art, board, winSet, winningLine, activeLevel, N, hovered, disabled, currentPlayer]);

  // Leaving a tile only clears the guide if the same pointer is still on that tile: the next
  // tile can be entered before this one is left, and a headset has a pointer for each hand.
  const pointingAt = useRef({ flat: null, pointer: null });
  const onEnter = useCallback((flat, pointer) => {
    pointingAt.current = { flat, pointer };
    setHovered(flat);
  }, [setHovered]);
  const onLeave = useCallback((flat, pointer) => {
    const now = pointingAt.current;
    if (now.flat !== flat || now.pointer !== pointer) return;
    pointingAt.current = { flat: null, pointer: null };
    setHovered(null);
  }, [setHovered]);

  // Focusing another level takes away the tile that would have reported the pointer leaving.
  useEffect(() => { setHovered(null); }, [activeLevel, setHovered]);

  // A drag that ends on a tile is someone turning the board, not placing a piece.
  const onPick = useCallback((flat, event) => {
    if (disabled || board[flat] !== null) return;
    if (event?.nativeEvent instanceof MouseEvent && event.delta > 6) return;
    onPlay(flat);
  }, [disabled, board, onPlay]);

  // On phones the turning controls swallow the browser's click, so a tap is read here from
  // the finger going down and up on the same tile without sliding.
  const touch = useRef(null);
  const onTouch = useCallback((flat, event) => {
    const n = event.nativeEvent;
    if (n?.pointerType !== "touch") return;
    if (n.type === "pointerdown") {
      touch.current = n.isPrimary ? { flat, x: n.clientX, y: n.clientY } : null;
      return;
    }
    const from = touch.current;
    touch.current = null;
    if (!from || from.flat !== flat || Math.hypot(n.clientX - from.x, n.clientY - from.y) > 10) return;
    event.stopPropagation();
    onPick(flat);
  }, [onPick]);

  const target = hovered !== null && hovered < board.length ? hovered : null;
  const targetLevel = target === null ? null : Math.floor(target / (N * N));
  const targetAt = target === null ? null : tileCenter(N, Math.floor(target / N) % N, target % N);

  return (
    <group>
      {levels.map((l) => {
        const dim = activeLevel !== null && activeLevel !== l;
        return (
          <group
            key={l}
            ref={(el) => { levelRefs.current[l] = el; }}
            position={[0, levelY(N, l, exploded ? 1 : 0, anchor), 0]}
          >
            <LevelTray N={N} level={l} tint={tints[l]} ink={LEVEL_INK[theme] || LEVEL_INK.dark} dim={dim} grid={grid} target={target} dressed={!!art} />
            {Array.from({ length: N * N }, (_, i) => {
              const flat = l * N * N + i;
              return (
                <Cell
                  key={flat}
                  N={N}
                  flat={flat}
                  value={board[flat]}
                  currentPlayer={currentPlayer}
                  guide={guideFor(N, flat, target)}
                  isWinning={winSet.has(flat)}
                  isLast={lastMove === flat}
                  dim={dim}
                  faded={!!winningLine && !winSet.has(flat)}
                  disabled={disabled}
                  tint={tints[l]}
                  pickOn={pickOn}
                  dressed={!!art}
                  onPick={onPick}
                  onTouch={onTouch}
                  onEnter={onEnter}
                  onLeave={onLeave}
                />
              );
            })}
            {targetLevel === l && (
              <LabelSprite
                text={cellName(N, target)}
                position={[targetAt.x, boardSpec(N).step * 0.75, targetAt.z]}
                height={0.34}
                background="rgba(5,5,10,0.88)"
                color="#FFFFFF"
                border={tints[l]}
                onTop
              />
            )}
          </group>
        );
      })}
      {art && <LookLayer art={art} N={N} tints={tints} pieces={pieces} spread={spreadNow} footY={footY} scenery={scenery} />}
      {winningLine && (
        <WinLine N={N} cells={winningLine} color={PLAYER_COLORS[board[winningLine[0]]]} spread={exploded ? 1 : 0} anchor={anchor} />
      )}
    </group>
  );
}

/** Light from above and in front, so every piece has a bright top and darker sides. */
export function BoardLights() {
  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 10, 6]} intensity={2.2} />
      <directionalLight position={[-6, 3, -5]} intensity={0.6} />
    </>
  );
}
