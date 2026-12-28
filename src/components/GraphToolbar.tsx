import { useId, useRef, useState } from "react";
import type { FocusEvent, KeyboardEvent } from "react";
import { Panel, useReactFlow } from "@xyflow/react";
import type { FormFlowNode } from "./flowElements";

/** How long the canvas takes to glide to a new position, in milliseconds. */
const MOVE_DURATION_MS = 300;

interface GraphToolbarProps {
  nodes: FormFlowNode[];
}

/**
 * Navigation aids that float over the graph: a menu listing every form, which
 * centres the canvas on the one picked, and a button that fits the whole graph
 * back into view. Must be rendered inside `<ReactFlow>`.
 *
 * The menu opens on hover and on keyboard focus, and Escape closes it.
 */
export function GraphToolbar({ nodes }: GraphToolbarProps) {
  const { fitView, getInternalNode, getZoom, setCenter } = useReactFlow();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const forms = [...nodes].sort((a, b) =>
    a.data.name.localeCompare(b.data.name),
  );

  function centerOn(nodeId: string) {
    const node = getInternalNode(nodeId);
    if (!node) return;

    const { x, y } = node.internals.positionAbsolute;
    const width = node.measured.width ?? 0;
    const height = node.measured.height ?? 0;

    void setCenter(x + width / 2, y + height / 2, {
      zoom: getZoom(),
      duration: MOVE_DURATION_MS,
    });
  }

  // Focus moving between the menu's own elements must not open or close it.
  function movesWithinMenu(event: FocusEvent<HTMLDivElement>) {
    return event.currentTarget.contains(event.relatedTarget);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Escape") return;
    // Hand focus back to the menu button before the list disappears, so it is
    // not lost along with the focused list item.
    menuButtonRef.current?.focus();
    setMenuOpen(false);
  }

  return (
    <Panel position="top-left" className="graph-toolbar">
      <div
        className="graph-menu"
        onMouseEnter={() => setMenuOpen(true)}
        onMouseLeave={() => setMenuOpen(false)}
        onFocus={(event) => !movesWithinMenu(event) && setMenuOpen(true)}
        onBlur={(event) => !movesWithinMenu(event) && setMenuOpen(false)}
        onKeyDown={handleKeyDown}
      >
        <button
          ref={menuButtonRef}
          type="button"
          className="graph-toolbar__button"
          aria-label="Go to a form"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen(true)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>

        {menuOpen && (
          <div className="graph-menu__popup">
            <ul id={menuId} className="graph-menu__list" aria-label="Forms">
              {forms.map((node) => (
                <li key={node.id}>
                  <button
                    type="button"
                    className="graph-menu__item"
                    onClick={() => centerOn(node.id)}
                  >
                    {node.data.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <button
        type="button"
        className="graph-toolbar__button"
        aria-label="Show the whole graph"
        title="Show the whole graph"
        onClick={() => void fitView({ duration: MOVE_DURATION_MS })}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
      </button>
    </Panel>
  );
}
