import { Maximize, Power } from "lucide-react";

const buttonCls = "tap-target w-9 h-9 rounded border border-[#2B4FFF]/20 text-slate-300 hover:text-[#2B4FFF] hover:border-[#2B4FFF]/60 transition flex items-center justify-center";

/** Full screen and quit, for the Windows version. Its window provides `cube3Desktop`
 *  (desktop/src/preload.js). In a browser there is none, and nothing shows. */
export default function DesktopButtons() {
  const desktop = window.cube3Desktop;
  if (!desktop) return null;
  return (
    <>
      <button onClick={desktop.toggleFullscreen} className={buttonCls} data-testid="desktop-fullscreen" aria-label="Full screen" title="Full screen (F11)">
        <Maximize className="w-4 h-4" />
      </button>
      <button onClick={desktop.quit} className={buttonCls} data-testid="desktop-quit" aria-label="Quit game" title="Quit game">
        <Power className="w-4 h-4" />
      </button>
    </>
  );
}
