import { useEffect, useState } from "react";

/** True on browsers that can open an AR session, such as the one built into Meta Quest. */
export function useArSupport() {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    let cancelled = false;
    navigator.xr?.isSessionSupported?.("immersive-ar")
      .then((ok) => { if (!cancelled) setSupported(ok); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  return supported;
}
