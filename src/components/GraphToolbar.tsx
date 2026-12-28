import { useState } from "react";
import { Panel, useReactFlow } from "@xyflow/react";
import type { FormFlowNode } from "./flowElements";

/** How long the canvas takes to glide to a new position, in milliseconds. */
const MOVE_DURATION_MS = 300;

interface GraphToolbarProps {
  nodes: FormFlowNode[];
  onSelect: (nodeId: string) => void;
  onDeselect: () => void;
}

/**
 * Controls that float over the graph. Must be rendered inside `<ReactFlow>`.
 *
 * Top-left: a menu listing every form, which selects the one picked and
 * centres the canvas on it, and a button that returns to the overview by
 * fitting the whole graph back into view and clearing the selection.
 *
 * Bottom-left: zoom in and zoom out.
 *
 * The menu is mouse-only: it is open while the pointer is over it.
 */
export function GraphToolbar({
  nodes,
  onSelect,
  onDeselect,
}: GraphToolbarProps) {
  const { fitView, getInternalNode, getZoom, setCenter, zoomIn, zoomOut } =
    useReactFlow();
  const [menuOpen, setMenuOpen] = useState(false);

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

  return (
    <>
      <Panel position="top-left" className="graph-toolbar">
        <div
          className="graph-menu"
          onMouseEnter={() => setMenuOpen(true)}
          onMouseLeave={() => setMenuOpen(false)}
        >
          <div className="graph-toolbar__button graph-menu__trigger">
            <svg
              role="img"
              aria-label="Go to a form"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </div>

          {menuOpen && (
            <div className="graph-menu__popup">
              <ul className="graph-menu__list" aria-label="Forms">
                {forms.map((node) => (
                  <li key={node.id}>
                    <button
                      type="button"
                      className="graph-menu__item"
                      onClick={() => {
                        centerOn(node.id);
                        onSelect(node.id);
                      }}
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
          onClick={() => {
            void fitView({ duration: MOVE_DURATION_MS });
            onDeselect();
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
        </button>
      </Panel>

      <Panel position="bottom-left" className="graph-zoom">
        <button
          type="button"
          className="graph-zoom__button"
          aria-label="Zoom in"
          title="Zoom in"
          onClick={() => void zoomIn({ duration: MOVE_DURATION_MS })}
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>

        <button
          type="button"
          className="graph-zoom__button"
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => void zoomOut({ duration: MOVE_DURATION_MS })}
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
          </svg>
        </button>
      </Panel>
    </>
  );
}
