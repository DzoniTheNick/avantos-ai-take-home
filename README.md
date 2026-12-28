# Journey Builder — Prefill Configuration

A small React + TypeScript app for the Avantos take-home. It fetches a form DAG
from the `action-blueprint-graph-get` endpoint, draws it as a node graph, and
lets you view and edit the **prefill mapping** for each form's fields. Prefill sources
are pluggable: you can add, remove, or reorder them without touching consumer
code.

---

## Running locally

### 1. Start the mock server

The challenge's mock server lives in `mock-server/` and runs in Docker:

```bash
docker compose up -d   # mock API on http://localhost:3000
docker compose down    # stop it
```

Without Docker, `npm run mock-server` starts the same server with Node.

### 2. Start this app

```bash
npm install
npm run dev            # http://localhost:5173
```

The app calls `http://localhost:3000` by default, so no configuration is
needed. To point it at another backend, copy `.env.example` to `.env` and
change `VITE_API_BASE_URL`.

`npm run dev` runs Vite under nodemon. Vite hot-reloads edits under `src/`;
nodemon restarts the dev server when `vite.config.ts`, `tsconfig.json`,
`package.json` or `.env` change.

### About the mock server

`mock-server/` is an unmodified copy of `index.js`, `graph.json` and
`package.json` from
[mosaic-avantos/frontendchallengeserver](https://github.com/mosaic-avantos/frontendchallengeserver)
at commit `fdfbb9c`. It has no dependencies and needs no install. To try a
different graph, edit `mock-server/graph.json` and rebuild the image with
`docker compose up -d --build`.

The endpoint URL is built from environment variables (see `.env.example`).
The mock server returns the same `graph.json` regardless of the path params,
but `VITE_TENANT_ID` / `VITE_BLUEPRINT_ID` are kept configurable so the same
client works against a real backend.

### Scripts

| Command                | Description                                       |
| ---------------------- | ------------------------------------------------- |
| `npm run dev`          | Start the dev server (Vite under nodemon)         |
| `npm run mock-server`  | Start the mock API without Docker                 |
| `npm run build`        | Type-check and build for production               |
| `npm run preview`      | Preview the production build                      |
| `npm run typecheck`    | Type-check only                                   |
| `npm run lint`         | Lint with ESLint; warnings count as errors        |
| `npm run format`       | Format every file with Prettier                   |
| `npm run format:check` | Report files Prettier would change                |
| `npm run check`        | Format check, lint, typecheck and tests in one go |
| `npm test`             | Run tests in watch mode                           |
| `npm run test:run`     | Run tests once (CI)                               |

---

## How it works

The blueprint is drawn as a graph: one node per form, one edge per dependency,
laid out at the positions the API returns. The graph is read-only; it can be
panned and zoomed, and its nodes can be clicked or reached with the keyboard.

Controls float over the graph. In the top-left corner, hovering the burger
icon lists every form; picking one centres the graph on it at the current zoom
and opens its prefill editor. The button next to it returns to the overview:
it fits the whole graph back into view and closes the open form. In the
bottom-left corner, `+` and `-` zoom in and out.

No form is open to begin with. Clicking a form opens its **prefill editor**,
which lists the form's data fields; the `×` in the editor's top-right corner
closes it again. Each field is either:

- **configured** — shows the mapped source (e.g. `Form A.email`) with an `×`
  button to clear it, or
- **empty** — clicking it opens the **prefill modal**.

The modal aggregates options from every registered data source:

1. Fields of forms that the selected form **directly depends on** (e.g. Form B for Form D).
2. Fields of forms it **transitively depends on** (e.g. Form A for Form D).
3. **Global data** (Action Properties, Client Organization Properties — mocked).

Each of the three is a separate source, so any of them can be left out. The
first two are both produced by walking the DAG, and the modal tags each
upstream form with a `direct` / `transitive` badge.

The modal shows them as a collapsible tree. Every form and property group
starts closed and opens from its header to show its fields. Searching holds
every group with a match open, so a result is never hidden in a closed group.

---

## Architecture

The code is organised by responsibility, with the data layer, the graph logic,
the prefill domain, and the UI kept separate.

```
src/
  api/                     Talking to the mock server
    types.ts               Response types for the blueprint graph
    client.ts              fetchActionBlueprintGraph() + URL building
    useBlueprintGraph.ts   loading / error / ready state hook
  graph/                   DAG logic (no React, no UI)
    traversal.ts           getDirectDependencyIds, getAncestorIds (BFS, cycle-safe)
    formLookup.ts          resolve a node -> its form definition
  prefill/                 The prefill domain
    types.ts               PrefillProvider / PrefillOption(Group) / PrefillSource
    fieldUtils.ts          which fields of a form are configurable
    usePrefillMappings.ts  in-memory store: node -> field -> source
    providers/
      upstreamFormFields.ts  sources #1 and #2 (direct, transitive form fields)
      globalData.ts          source #3 (global properties)
      index.ts               THE REGISTRY — the single extension point
  components/              Presentational React components
    FormGraph.tsx          the blueprint as a node graph (React Flow)
    FormNode.tsx           one form node on the graph
    GraphToolbar.tsx       controls over the graph: form menu, fit view, zoom
    flowElements.ts        blueprint nodes/edges -> React Flow nodes/edges
    PrefillEditor.tsx      a form's fields + their mappings
    PrefillField.tsx       one field row (set / empty)
    PrefillModal.tsx       source picker, aggregates all providers
    PrefillOptionGroup.tsx one collapsible group in the picker
  App.tsx                  loads the blueprint; loading and error screens
  BlueprintWorkspace.tsx   wires state + UI together for a loaded blueprint
  mocks/                   Fixtures used by tests
    sampleGraph.ts           a trimmed copy of the mock server's graph
    customerRecordProvider.ts  a made-up data source
```

### Key design decision: pluggable data sources

Every prefill source implements one interface:

```ts
interface PrefillProvider {
  id: string;
  label: string;
  getOptionGroups(context: PrefillProviderContext): PrefillOptionGroup[];
}
```

A provider is handed a context (the graph, the target node, and a node→form
resolver) and returns groups of selectable options. The UI never knows what a
provider does internally — it just renders whatever groups come back. Selecting
an option stores a `PrefillSource` (`providerId` + opaque `optionKey` +
display label), which is enough to resolve the actual value later.

All active providers live in one array:

```ts
// src/prefill/providers/index.ts
export const prefillProviders: PrefillProvider[] = [
  directFormFieldsProvider, // fields of direct dependencies
  transitiveFormFieldsProvider, // fields of transitive dependencies
  globalDataProvider, // global properties
];
```

The modal iterates this array and knows nothing about the individual sources,
so any combination of them is a matter of which entries the list contains:
adding, removing or reordering a source is an edit to this one list and to no
other code.

---

## Adding a new data source

Suppose you want to add a "Tenant settings" source.

1. **Implement a provider** in `src/prefill/providers/tenantSettings.ts`:

   ```ts
   import type { PrefillProvider } from "../types";

   export const tenantSettingsProvider: PrefillProvider = {
     id: "tenant_settings",
     label: "Tenant settings",
     getOptionGroups: () => [
       {
         id: "tenant",
         label: "Tenant Settings",
         options: [
           { key: "tenant:locale", label: "locale" },
           { key: "tenant:timezone", label: "timezone" },
         ],
       },
     ],
   };
   ```

   A provider may use the `context` (graph / target node / form resolver) to
   compute options dynamically — that is exactly how the two form-field
   providers walk the DAG.

2. **Register it** by appending to the array in
   `src/prefill/providers/index.ts`:

   ```ts
   export const prefillProviders: PrefillProvider[] = [
     directFormFieldsProvider,
     transitiveFormFieldsProvider,
     globalDataProvider,
     tenantSettingsProvider, // <-- new source appears in the modal automatically
   ];
   ```

No components, hooks, or types need to change. The new source shows up in the
modal, is selectable, and its selection is stored and rendered like any other.

`src/App.newSource.test.tsx` checks this: it registers a made-up source and
maps a field to it, with no other code involved.

---

## Testing

```bash
npm run test:run
```

Tests cover each layer independently:

- `graph/traversal.test.ts` — direct vs transitive dependency resolution, BFS
  ordering, de-duplication of a shared root (Form A reached via two paths), and
  a form that is both direct and reachable through another form.
- `prefill/providers.test.ts` — the direct and transitive providers each offer
  only their own forms, with the right badges and option keys, and together
  cover every upstream form once; the registry aggregates groups from every
  provider.
- `prefill/usePrefillMappings.test.ts` — set/clear semantics and node isolation.
- `components/PrefillModal.test.tsx` — the modal lists the groups of all
  providers, shows only the sources it is given, and emits a correctly
  composed `PrefillSource` on selection. Groups start closed and open and
  close from their headers, and a search opens every group with a match. All
  of it also holds for a made-up source the modal has never seen.
- `App.newSource.test.tsx` — with a made-up source added to the provider list
  and nothing else changed, the source appears in the picker and can be mapped
  to a field and cleared.
- `components/flowElements.test.ts` — blueprint nodes and edges are mapped to
  React Flow's shape, with selection and connected sides flagged.
- `components/FormGraph.test.tsx` — the graph renders a node per form and an
  edge per dependency, and reports selection by mouse and keyboard.
- `components/GraphToolbar.test.tsx` — the form menu opens on hover, and
  picking a form selects it and centres the graph on it; the zoom buttons
  zoom, and the fit button brings every form back into view and clears the
  selection.
- `components/PrefillEditor.test.tsx` — the editor's close button asks the
  parent to close it.
- `App.test.tsx` — the graph appears once the blueprint loads with no form
  open; clicking a node opens that form's prefill editor, and closing it keeps
  its mappings.

React Flow measures the page with browser APIs that jsdom lacks, so
`src/test/setup.ts` provides small stand-ins that give the canvas and the nodes
realistic sizes.

---

## Checks

`npm run check` runs everything that has to pass: the Prettier format check,
ESLint, the TypeScript typecheck and the tests.

It also runs automatically before every commit, so a commit that fails any of
them is refused. The git hook that does this lives in `.husky/pre-commit` and
is set up by `npm install`.

On GitHub, `.github/workflows/ci.yml` runs the same command on every push,
followed by a production build.

---

## Notes & trade-offs

- **State is in memory.** `usePrefillMappings` is intentionally simple; its API
  would not change if backed by a persisted store or server.
- **`button` fields are excluded** from configurable fields (they are actions,
  not data). The filter lives in one place (`fieldUtils.ts`).
- **The graph uses [React Flow](https://reactflow.dev)** (`@xyflow/react`).
  The API already returns nodes with positions and edges with `source` /
  `target`, which is React Flow's own shape, so the mapping is a few lines.
- **Styling is minimal and hand-written** — the brief states the UI "doesn't
  need to be pretty," and the emphasis is on readable, ownable code rather than
  a design system.
