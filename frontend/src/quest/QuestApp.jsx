import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useSound } from "../contexts/SoundContext";
import { PLAYER_COLORS } from "../game/logic";
import { useGameState } from "../game/useGameState";
import ARGate from "../components/ar/ARGate";
import "../components/ar/ARBoard"; // in the same download as this page, so AR can start at once
import { LOOKS } from "../game/boardLooks";
import { useBoardLook } from "../hooks/useBoardLook";
import { MODES, loadSetup, saveSetup, statusFor } from "./setup";

/** Runs one match and reports it upwards. It is given a new key for each new set-up, while the
 *  AR session above it carries on, so changing the board never throws the player out of AR. */
const Match = memo(function Match({ setup, onChange }) {
  const { user } = useAuth();
  const sound = useSound();
  const mode = MODES[setup.mode];
  const game = useGameState({ N: setup.N, mode: setup.mode, ...mode, user, resume: false, sound });
  useLayoutEffect(() => { onChange({ ...game, ...mode, N: setup.N }); });
  return null;
});

/** What the headset app shows: the game in the room, with all its choices on the panel in
 *  front of the board. The flat page behind it is only seen if AR has not started. */
export default function QuestApp() {
  const { muted, toggleMute } = useSound();
  const [setup, setSetup] = useState(loadSetup);
  const [draft, setDraft] = useState(null); // the choices being made while the menu is open
  const [round, setRound] = useState(0);
  const [match, setMatch] = useState(null);
  const [exploded, setExploded] = useState(true);
  const [look, setLook] = useBoardLook();
  const [hovered, setHovered] = useState(null);
  const [support, setSupport] = useState("checking"); // "checking" | "yes" | "no"
  const [enterAR, setEnterAR] = useState(null);
  const [inAR, setInAR] = useState(false);
  const [problem, setProblem] = useState(false);
  const [licenses, setLicenses] = useState(null); // the open-source list, once asked for

  useEffect(() => {
    const check = navigator.xr?.isSessionSupported?.("immersive-ar") ?? Promise.resolve(false);
    check.then((ok) => setSupport(ok ? "yes" : "no")).catch(() => setSupport("no"));
  }, []);

  // Opening the app counts as the press that AR needs, so go straight in, once.
  const tried = useRef(false);
  const start = useCallback((enter) => {
    setProblem(false);
    enter().catch((err) => {
      console.error("[quest] AR did not start:", err);
      setProblem(true);
    });
  }, []);
  useEffect(() => {
    if (!enterAR || tried.current) return;
    tried.current = true;
    start(enterAR);
  }, [enterAR, start]);

  const onReady = useCallback((enter) => setEnterAR(() => enter), []);
  const onFail = useCallback(() => { setSupport("no"); setEnterAR(null); setInAR(false); }, []);

  const showLicenses = useCallback(() => {
    fetch(`${process.env.PUBLIC_URL}/licenses.txt`)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
      .then(setLicenses)
      .catch(() => setLicenses("The list didn't load. Check that the headset is online, then try again."));
  }, []);

  const menu = useMemo(() => {
    if (!draft) return null;
    const pick = (change) => () => setDraft((d) => ({ ...d, ...change }));
    return {
      title: "Set up a match",
      rows: [
        [3, 4].map((N) => ({ label: `${N} levels`, selected: draft.N === N, onPress: pick({ N }) })),
        Object.entries(MODES).map(([mode, m]) => ({ label: m.label, selected: draft.mode === mode, onPress: pick({ mode }) })),
        // A look is only how the board is dressed, so it changes at once, mid-game too.
        LOOKS.map(({ id, label }) => ({ label, selected: look === id, onPress: () => setLook(id) })),
        [
          {
            label: "Start",
            onPress: () => { saveSetup(draft); setSetup(draft); setRound((r) => r + 1); setHovered(null); setDraft(null); },
          },
          { label: muted ? "Sound off" : "Sound on", onPress: toggleMute },
          { label: "Back", onPress: () => setDraft(null) },
          { label: "Licenses", quits: true, onPress: () => { setDraft(null); showLicenses(); } }, // too long to read in AR
          { label: "Quit", quits: true, onPress: () => window.close() },
        ],
      ],
    };
  }, [draft, muted, toggleMute, showLicenses, look, setLook]);

  return (
    <main className="min-h-screen bg-[#05050A] text-white flex flex-col items-center justify-center gap-6 p-8 text-center" data-testid="quest-app">
      <Match key={round} setup={setup} onChange={setMatch} />
      {support === "yes" && match && (
        <ARGate
          scene={{
            N: match.N, board: match.board, currentPlayer: match.result ? 0 : match.turn, onPlay: match.play,
            winningLine: match.result?.line || null,
            disabled: !!draft || !!match.result || (match.isAI && match.turn === 1),
            exploded, look, hovered, onHover: setHovered, activeLevel: null,
            lastMove: match.history.length ? match.history[match.history.length - 1].flat : null,
          }}
          panel={{
            status: statusFor(match, PLAYER_COLORS),
            moves: match.history.length, players: match.numPlayers,
            canUndo: match.canUndo,
            exploded, menu,
            onUndo: match.undo,
            onToggleExplode: () => setExploded((x) => !x),
            onNewGame: match.reset,
            onMenu: () => setDraft(setup),
          }}
          onReady={onReady}
          onPresenting={setInAR}
          onFail={onFail}
        />
      )}

      <h1 className="font-heading font-black uppercase tracking-tighter text-5xl">Cube3</h1>
      {support === "no" && <p role="alert">This headset can't show the board in your room. Update it in Settings, then open Cube3 again.</p>}
      {support !== "no" && !inAR && (
        <>
          <p>{problem ? "The board didn't appear. Press the button to try again." : "Your board will appear in front of you."}</p>
          <button className="btn-primary text-xl" disabled={!enterAR} onClick={() => start(enterAR)} data-testid="quest-start">
            Show the board
          </button>
          {licenses
            ? <pre className="max-w-3xl max-h-[50vh] overflow-y-auto whitespace-pre-wrap text-left text-sm p-4 glass rounded" data-testid="licenses">{licenses}</pre>
            : <button className="btn-ghost" onClick={showLicenses}>Open-source licenses</button>}
        </>
      )}
    </main>
  );
}
