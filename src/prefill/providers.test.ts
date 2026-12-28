import { describe, expect, it } from "vitest";
import { sampleGraph, NODE_IDS } from "../mocks/sampleGraph";
import { createFormResolver } from "../graph/formLookup";
import { prefillProviders } from "./providers";
import {
  directFormFieldsProvider,
  transitiveFormFieldsProvider,
} from "./providers/upstreamFormFields";
import { globalDataProvider } from "./providers/globalData";
import type { PrefillProvider, PrefillProviderContext } from "./types";

function contextForNode(nodeId: string): PrefillProviderContext {
  const targetNode = sampleGraph.nodes.find((node) => node.id === nodeId)!;
  return {
    graph: sampleGraph,
    targetNode,
    getFormForNode: createFormResolver(sampleGraph),
  };
}

/** The names of the forms a provider offers for a target form. */
function formsOfferedFor(provider: PrefillProvider, nodeId: string) {
  return provider
    .getOptionGroups(contextForNode(nodeId))
    .map((group) => group.label);
}

describe("directFormFieldsProvider", () => {
  const groups = directFormFieldsProvider.getOptionGroups(
    contextForNode(NODE_IDS.FORM_D),
  );

  it("offers only the forms the target depends on directly", () => {
    expect(groups.map((group) => group.label)).toEqual(["Form B"]);
    expect(formsOfferedFor(directFormFieldsProvider, NODE_IDS.FORM_F)).toEqual([
      "Form D",
      "Form E",
    ]);
  });

  it("offers nothing for a form with no dependencies", () => {
    expect(formsOfferedFor(directFormFieldsProvider, NODE_IDS.FORM_A)).toEqual(
      [],
    );
  });

  it("badges its groups as direct", () => {
    expect(groups.map((group) => group.badge)).toEqual(["direct"]);
  });

  it("excludes button fields and exposes data fields like email", () => {
    const formBOptions = groups[0].options.map((option) => option.label);
    expect(formBOptions).toContain("email");
    expect(formBOptions).not.toContain("button");
  });

  it("produces option keys that encode source node and field", () => {
    const emailOption = groups[0].options.find((o) => o.label === "email")!;
    expect(emailOption.key).toBe(`${NODE_IDS.FORM_B}:email`);
  });
});

describe("transitiveFormFieldsProvider", () => {
  it("offers only the forms the target reaches through other forms", () => {
    expect(
      formsOfferedFor(transitiveFormFieldsProvider, NODE_IDS.FORM_D),
    ).toEqual(["Form A"]);
    expect(
      formsOfferedFor(transitiveFormFieldsProvider, NODE_IDS.FORM_F),
    ).toEqual(["Form B", "Form C", "Form A"]);
  });

  it("offers nothing when every upstream form is a direct dependency", () => {
    expect(
      formsOfferedFor(transitiveFormFieldsProvider, NODE_IDS.FORM_B),
    ).toEqual([]);
  });

  it("badges its groups as transitive", () => {
    const groups = transitiveFormFieldsProvider.getOptionGroups(
      contextForNode(NODE_IDS.FORM_D),
    );
    expect(groups.map((group) => group.badge)).toEqual(["transitive"]);
  });
});

describe("the two form-field providers together", () => {
  it("cover every upstream form exactly once", () => {
    const offered = [
      ...formsOfferedFor(directFormFieldsProvider, NODE_IDS.FORM_F),
      ...formsOfferedFor(transitiveFormFieldsProvider, NODE_IDS.FORM_F),
    ];

    expect(offered.sort()).toEqual([
      "Form A",
      "Form B",
      "Form C",
      "Form D",
      "Form E",
    ]);
  });
});

describe("globalDataProvider", () => {
  it("offers global property groups regardless of the target node", () => {
    const groups = globalDataProvider.getOptionGroups(
      contextForNode(NODE_IDS.FORM_A),
    );
    expect(groups.map((g) => g.label)).toContain("Action Properties");
    expect(groups.flatMap((g) => g.options).length).toBeGreaterThan(0);
  });
});

describe("provider registry", () => {
  it("registers each source under its own id", () => {
    const ids = prefillProviders.map((provider) => provider.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("aggregates option groups from every registered provider", () => {
    const context = contextForNode(NODE_IDS.FORM_D);
    const labels = prefillProviders.flatMap((provider) =>
      provider.getOptionGroups(context).map((group) => group.label),
    );
    // Direct (B), transitive (A), then the two global groups.
    expect(labels).toEqual([
      "Form B",
      "Form A",
      "Action Properties",
      "Client Organization Properties",
    ]);
  });
});
