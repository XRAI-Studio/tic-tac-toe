// Cube3 game-state orchestrator hook.
// Composes lifecycle (board/history/turn/result/AI) with persistence side-effects.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { checkWinner, emptyBoard, generateLines, isDraw } from "./logic";
import { pickAIMove } from "./ai";
import api from "../api";
import { rebuildBoard, useAutoSave, useGameRecorder, useResume, usePresetOpening, useShareReplay } from "./persistenceHooks";

const HUMAN_ID = 0;
const AI_ID    = 1;
const AI_THINK_DELAY_MS = 400;

function deriveResult(board, lines, numPlayers) {
  const win = checkWinner(board, lines);
  if (win.winner !== null) return { winner: win.winner, line: win.line };
  if (isDraw(board, lines, numPlayers)) return { winner: null, line: null, draw: true };
  return null;
}

/** How many moves are left after an undo, or null when there is nothing to take back. Against
 *  the computer that is your own last move and its reply, so it is your turn again. */
export function movesAfterUndo(history, isAI, opening = 0) {
  let keep = history.length - 1;
  if (isAI) while (keep >= 0 && history[keep].player !== HUMAN_ID) keep -= 1;
  return keep >= opening ? keep : null;
}

function useSoundRefs(sound) {
  const click = useRef(sound?.playClick);
  const win   = useRef(sound?.playWin);
  const draw  = useRef(sound?.playDraw);
  useEffect(() => { click.current = sound?.playClick; }, [sound?.playClick]);
  useEffect(() => { win.current   = sound?.playWin;   }, [sound?.playWin]);
  useEffect(() => { draw.current  = sound?.playDraw;  }, [sound?.playDraw]);
  return { click, win, draw };
}

export function useGameState({ N, mode, isAI, difficulty, numPlayers, user, resume, sound, presetMoves, allowUndo = true }) {
  const lines = useMemo(() => generateLines(N), [N]);
  const [board, setBoard]           = useState(() => emptyBoard(N));
  const [history, setHistory]       = useState([]);
  const [result, setResult]         = useState(null);
  const [aiThinking, setAiThinking] = useState(false);

  const startedAtRef = useRef(Date.now());
  const sounds = useSoundRefs(sound);
  const turn = history.length % numPlayers;

  // `live` is brought up to date the moment a move is made or taken back, so two presses that
  // arrive before the screen redraws (a tap reported twice, or both hands in AR) cannot count
  // as two moves, and a computer reply that was on its way can tell that it is too late.
  const live = useRef(null);
  live.current = { board, history };
  const commit = useCallback((moves) => {
    const next = rebuildBoard(N, moves);
    live.current = { board: next, history: moves };
    setBoard(next);
    setHistory(moves);
  }, [N]);

  // 1) Resume saved game on mount.
  useResume({ enabled: !!resume && !!user, N, mode, setBoard, setHistory });

  // 1b) Apply preset opening (Daily Cube) on mount.
  usePresetOpening({ presetMoves, N, setBoard, setHistory });

  // 2) End-of-game detection.
  useEffect(() => {
    const r = deriveResult(board, lines, numPlayers);
    if (!r) return;
    setResult(r);
    if (r.draw) sounds.draw.current?.();
    else        sounds.win.current?.();
  }, [board, lines, numPlayers, sounds.draw, sounds.win]);

  // 3) AI turn.
  useEffect(() => {
    if (!isAI || result || turn !== AI_ID) return;
    setAiThinking(true);
    const t = setTimeout(() => {
      const now = live.current.history;
      if (now !== history) return; // the match moved on while it was thinking
      const move = pickAIMove(difficulty, board, lines, AI_ID, HUMAN_ID, N);
      if (move !== undefined && move !== null) {
        commit([...now, { player: AI_ID, flat: move }]);
        sounds.click.current?.();
      }
      setAiThinking(false);
    }, AI_THINK_DELAY_MS);
    return () => { clearTimeout(t); setAiThinking(false); };
  }, [turn, isAI, result, board, history, lines, difficulty, N, commit, sounds.click]);

  // 4) Persistence side-effects (autosave + record on finish + share replay).
  useAutoSave({ user, isAI, result, N, mode, history });
  const { recordedRef, unrecord } = useGameRecorder({ user, isAI, result, N, mode, history, startedAtRef });
  const share = useShareReplay({ N, mode, isAI, history, result, user });

  // 5) Player actions.
  const play = useCallback((flat) => {
    const now = live.current;
    const current = now.history.length % numPlayers;
    if (result || now.board[flat] !== null || (isAI && current === AI_ID)) return;
    commit([...now.history, { player: current, flat }]);
    sounds.click.current?.();
  }, [isAI, numPlayers, result, commit, sounds.click]);

  // Works at any point, a finished game included: that game then no longer counts as finished,
  // so it leaves the records until it ends again.
  const opening = presetMoves?.length || 0;
  const undo = useCallback(() => {
    const now = live.current.history;
    const keep = allowUndo ? movesAfterUndo(now, isAI, opening) : null;
    if (keep === null) return;
    commit(now.slice(0, keep));
    setResult(null);
    unrecord();
    share.setShareUrl(null);
    sounds.click.current?.();
  }, [allowUndo, isAI, opening, commit, unrecord, share, sounds.click]);

  const reset = useCallback(() => {
    commit([]);
    setResult(null);
    share.setShareUrl(null);
    share.setCopied(false);
    recordedRef.current = false;
    startedAtRef.current = Date.now();
    if (user && !isAI) api.delete("/games/saved").catch(() => {});
  }, [commit, user, isAI, share, recordedRef]);

  return {
    board, history, turn, result, aiThinking,
    shareUrl: share.shareUrl,
    copied:   share.copied,
    setCopied: share.setCopied,
    setShareUrl: share.setShareUrl,
    shared:   share.shared,
    play, undo, reset,
    canUndo: allowUndo && movesAfterUndo(history, isAI, opening) !== null,
    shareReplay: share.shareReplay,
  };
}
