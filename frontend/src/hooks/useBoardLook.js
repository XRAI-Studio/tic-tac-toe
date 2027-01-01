import { useCallback, useState } from "react";
import { loadLook, nextLook, saveLook } from "../game/boardLooks";

/** The player's chosen board look, remembered on this device: [look, choose, stepToNext]. */
export function useBoardLook() {
  const [look, setLook] = useState(loadLook);
  const choose = useCallback((id) => { saveLook(id); setLook(id); }, []);
  const step = useCallback(() => setLook((now) => { const id = nextLook(now); saveLook(id); return id; }), []);
  return [look, choose, step];
}
