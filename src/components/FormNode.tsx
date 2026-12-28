import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { FormFlowNode } from "./flowElements";

/**
 * One form on the canvas. The card is a real button, so it can be reached and
 * activated from the keyboard; the click bubbles up to React Flow's
 * `onNodeClick`, which is where selection is handled.
 *
 * `nopan` tells React Flow not to start panning the canvas when the mouse goes
 * down on a node. Without it, a click with the slightest movement becomes a
 * pan and the selection is lost.
 */
export function FormNode({ data, selected }: NodeProps<FormFlowNode>) {
  return (
    <>
      {data.hasIncoming && (
        <Handle type="target" position={Position.Left} isConnectable={false} />
      )}

      <button
        type="button"
        className={"form-node nopan" + (selected ? " form-node--selected" : "")}
        aria-pressed={selected}
      >
        <span className="form-node__icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="26"
            height="26"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
            <path d="M3.5 10h17M3.5 14.5h17M9 10v9" />
          </svg>
        </span>
        <span className="form-node__text">
          <span className="form-node__kind" aria-hidden="true">
            Form
          </span>
          <span className="form-node__name">{data.name}</span>
        </span>
      </button>

      {data.hasOutgoing && (
        <Handle type="source" position={Position.Right} isConnectable={false} />
      )}
    </>
  );
}
