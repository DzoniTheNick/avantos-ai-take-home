import { describe, expect, it } from "vitest";
import { sampleGraph, NODE_IDS } from "../mocks/sampleGraph";
import type { BlueprintGraph } from "../api/types";
import {
  getAncestorIds,
  getDirectDependencyIds,
  getTransitiveDependencyIds,
} from "./traversal";

describe("graph traversal", () => {
  it("returns direct dependencies of Form D (just Form B)", () => {
    expect(getDirectDependencyIds(sampleGraph, NODE_IDS.FORM_D)).toEqual([
      NODE_IDS.FORM_B,
    ]);
  });

  it("returns ancestors of Form D nearest-first (B then A)", () => {
    expect(getAncestorIds(sampleGraph, NODE_IDS.FORM_D)).toEqual([
      NODE_IDS.FORM_B,
      NODE_IDS.FORM_A,
    ]);
  });

  it("returns no ancestors for a root form (Form A)", () => {
    expect(getAncestorIds(sampleGraph, NODE_IDS.FORM_A)).toEqual([]);
  });

  it("collects all ancestors of Form F without duplicating shared root A", () => {
    const ancestors = getAncestorIds(sampleGraph, NODE_IDS.FORM_F);
    expect(new Set(ancestors)).toEqual(
      new Set([
        NODE_IDS.FORM_D,
        NODE_IDS.FORM_E,
        NODE_IDS.FORM_B,
        NODE_IDS.FORM_C,
        NODE_IDS.FORM_A,
      ]),
    );
    // Form A is reachable via two paths but must appear once.
    expect(ancestors.filter((id) => id === NODE_IDS.FORM_A)).toHaveLength(1);
  });

  it("returns only the forms reached through other forms as transitive (Form A for Form D)", () => {
    expect(getTransitiveDependencyIds(sampleGraph, NODE_IDS.FORM_D)).toEqual([
      NODE_IDS.FORM_A,
    ]);
  });

  it("returns no transitive dependencies when every upstream form is direct", () => {
    expect(getTransitiveDependencyIds(sampleGraph, NODE_IDS.FORM_B)).toEqual(
      [],
    );
    expect(getTransitiveDependencyIds(sampleGraph, NODE_IDS.FORM_A)).toEqual(
      [],
    );
  });

  it("counts a form that is both direct and reachable through another form as direct", () => {
    // Form D now lists Form A as a prerequisite as well as reaching it through Form B.
    const graph: BlueprintGraph = {
      ...sampleGraph,
      nodes: sampleGraph.nodes.map((node) =>
        node.id === NODE_IDS.FORM_D
          ? {
              ...node,
              data: {
                ...node.data,
                prerequisites: [NODE_IDS.FORM_B, NODE_IDS.FORM_A],
              },
            }
          : node,
      ),
    };

    expect(getDirectDependencyIds(graph, NODE_IDS.FORM_D)).toEqual([
      NODE_IDS.FORM_B,
      NODE_IDS.FORM_A,
    ]);
    expect(getTransitiveDependencyIds(graph, NODE_IDS.FORM_D)).toEqual([]);
  });
});
