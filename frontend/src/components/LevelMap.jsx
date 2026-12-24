import { PLAYER_COLORS } from "../game/logic";

/** One level drawn flat, seen from above with row 1 at the back: a sure answer to "which
 *  square is that piece in?" whichever way the 3D board is turned. */
export default function LevelMap({ N, level, board, hovered, lastMove, winningLine, cell = 12 }) {
  const start = level * N * N;
  return (
    <span
      className="grid flex-shrink-0"
      style={{ gridTemplateColumns: `repeat(${N}, ${cell}px)`, gap: 2 }}
      data-testid={`level-map-${level}`}
      aria-hidden="true"
    >
      {Array.from({ length: N * N }, (_, i) => {
        const flat = start + i;
        const v = board[flat];
        const pointed = hovered === flat;
        const won = winningLine?.includes(flat);
        const last = lastMove === flat;
        return (
          <span
            key={flat}
            style={{
              width: cell,
              height: cell,
              borderRadius: 2,
              background: v === null ? "rgba(148,163,184,0.18)" : PLAYER_COLORS[v],
              outline: pointed || won || last ? `1.5px solid ${pointed || won ? "currentColor" : "rgba(148,163,184,0.9)"}` : "none",
            }}
          />
        );
      })}
    </span>
  );
}
