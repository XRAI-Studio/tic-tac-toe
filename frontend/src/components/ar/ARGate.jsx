import { Component, Suspense, lazy } from "react";

// Fetched only on devices that can show AR, so everyone else downloads nothing extra.
const ARBoard = lazy(() => import("./ARBoard"));

/** Keeps the ordinary game running if anything in the AR part fails to load or draw. */
class ARBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("[ar] switched off:", error);
    this.props.onFail();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function ARGate({ onFail, ...props }) {
  return (
    <ARBoundary onFail={onFail}>
      <Suspense fallback={null}>
        <ARBoard {...props} />
      </Suspense>
    </ARBoundary>
  );
}
