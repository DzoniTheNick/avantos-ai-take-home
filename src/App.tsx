import { useBlueprintGraph } from "./api/useBlueprintGraph";
import { BlueprintWorkspace } from "./BlueprintWorkspace";

/**
 * Loads the blueprint and shows the right screen for each state of that
 * request: loading, failed, or the workspace once the graph has arrived.
 */
export default function App() {
  const state = useBlueprintGraph();

  if (state.status === "loading") {
    return <main className="app app--message">Loading blueprint…</main>;
  }

  if (state.status === "error") {
    return (
      <main className="app app--message">
        <h1>Could not load blueprint</h1>
        <p>{state.error.message}</p>
      </main>
    );
  }

  return <BlueprintWorkspace graph={state.graph} />;
}
