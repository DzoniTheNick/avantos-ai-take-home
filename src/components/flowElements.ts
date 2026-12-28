import type { Edge, Node } from "@xyflow/react";
import type { BlueprintGraph } from "../api/types";

/** What a form node needs in order to draw itself on the canvas. */
export type FormNodeData = {
  name: string;
  /** Whether an edge ends at this node, i.e. whether to draw its left handle. */
  hasIncoming: boolean;
  /** Whether an edge starts at this node, i.e. whether to draw its right handle. */
  hasOutgoing: boolean;
};

export type FormFlowNode = Node<FormNodeData, "form">;

/** Blueprint nodes as React Flow nodes, placed where the API positioned them. */
export function toFlowNodes(
  graph: BlueprintGraph,
  selectedNodeId?: string,
): FormFlowNode[] {
  const targets = new Set(graph.edges.map((edge) => edge.target));
  const sources = new Set(graph.edges.map((edge) => edge.source));

  return graph.nodes.map((node) => ({
    id: node.id,
    type: "form",
    position: node.position,
    selected: node.id === selectedNodeId,
    data: {
      name: node.data.name,
      hasIncoming: targets.has(node.id),
      hasOutgoing: sources.has(node.id),
    },
  }));
}

/** Blueprint edges as React Flow edges. React Flow requires an id on each edge. */
export function toFlowEdges(graph: BlueprintGraph): Edge[] {
  return graph.edges.map(({ source, target }) => ({
    id: `${source}->${target}`,
    source,
    target,
  }));
}
