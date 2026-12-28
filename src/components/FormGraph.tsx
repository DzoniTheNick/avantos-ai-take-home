import { useMemo } from "react";
import { Background, ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { BlueprintGraph } from "../api/types";
import { FormNode } from "./FormNode";
import { GraphToolbar } from "./GraphToolbar";
import { toFlowEdges, toFlowNodes } from "./flowElements";

// Defined once, outside the component: React Flow expects stable objects.
const nodeTypes = { form: FormNode };
// Hides the "React Flow" link in the corner of the canvas. The library asks
// that this is only done with a Pro subscription and logs a reminder in
// development: https://reactflow.dev/remove-attribution
const proOptions = { hideAttribution: true };

interface FormGraphProps {
  graph: BlueprintGraph;
  selectedNodeId?: string;
  onSelect: (nodeId: string) => void;
  /** Called when the graph asks for the current selection to be cleared. */
  onDeselect: () => void;
}

/**
 * The blueprint drawn as a node graph. It is read-only: forms can be selected,
 * and the canvas panned and zoomed, but nothing can be moved or connected.
 * Selection is owned by the parent, so React Flow's own selection is off.
 */
export function FormGraph({
  graph,
  selectedNodeId,
  onSelect,
  onDeselect,
}: FormGraphProps) {
  const nodes = useMemo(
    () => toFlowNodes(graph, selectedNodeId),
    [graph, selectedNodeId],
  );
  const edges = useMemo(() => toFlowEdges(graph), [graph]);

  return (
    <section className="form-graph" aria-label="Forms">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        proOptions={proOptions}
        onNodeClick={(_event, node) => onSelect(node.id)}
        fitView
        minZoom={0.25}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        elementsSelectable={false}
      >
        <Background />
        <GraphToolbar nodes={nodes} onSelect={onSelect} onDeselect={onDeselect} />
      </ReactFlow>
    </section>
  );
}
