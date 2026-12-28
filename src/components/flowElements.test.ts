import { describe, expect, it } from "vitest";
import { sampleGraph, NODE_IDS } from "../mocks/sampleGraph";
import { toFlowEdges, toFlowNodes } from "./flowElements";

describe("toFlowNodes", () => {
  it("creates one form node per blueprint node, keeping id, position and name", () => {
    const nodes = toFlowNodes(sampleGraph);

    expect(nodes).toHaveLength(sampleGraph.nodes.length);
    expect(nodes.every((node) => node.type === "form")).toBe(true);

    const source = sampleGraph.nodes.find((n) => n.id === NODE_IDS.FORM_D)!;
    const formD = nodes.find((n) => n.id === NODE_IDS.FORM_D)!;
    expect(formD.position).toEqual(source.position);
    expect(formD.data.name).toBe("Form D");
  });

  it("marks only the selected node as selected", () => {
    const selected = toFlowNodes(sampleGraph, NODE_IDS.FORM_B)
      .filter((node) => node.selected)
      .map((node) => node.id);

    expect(selected).toEqual([NODE_IDS.FORM_B]);
  });

  it("selects nothing when no node id is given", () => {
    expect(toFlowNodes(sampleGraph).some((node) => node.selected)).toBe(false);
  });

  it("flags which sides of a node have edges", () => {
    const byId = new Map(toFlowNodes(sampleGraph).map((n) => [n.id, n.data]));

    // Form A is the root: edges leave it but none arrive.
    expect(byId.get(NODE_IDS.FORM_A)).toMatchObject({
      hasIncoming: false,
      hasOutgoing: true,
    });
    // Form D sits in the middle of the chain B -> D -> F.
    expect(byId.get(NODE_IDS.FORM_D)).toMatchObject({
      hasIncoming: true,
      hasOutgoing: true,
    });
    // Form F is the last form: edges arrive but none leave.
    expect(byId.get(NODE_IDS.FORM_F)).toMatchObject({
      hasIncoming: true,
      hasOutgoing: false,
    });
  });
});

describe("toFlowEdges", () => {
  it("keeps every edge's direction and gives each a unique id", () => {
    const edges = toFlowEdges(sampleGraph);

    expect(edges.map(({ source, target }) => ({ source, target }))).toEqual(
      sampleGraph.edges,
    );
    expect(new Set(edges.map((edge) => edge.id)).size).toBe(edges.length);
  });
});
