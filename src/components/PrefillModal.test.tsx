import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PrefillModal } from "./PrefillModal";
import { prefillProviders } from "../prefill/providers";
import { globalDataProvider } from "../prefill/providers/globalData";
import { directFormFieldsProvider } from "../prefill/providers/upstreamFormFields";
import { createFormResolver } from "../graph/formLookup";
import { sampleGraph, NODE_IDS } from "../mocks/sampleGraph";
import type { PrefillProviderContext } from "../prefill/types";

function context(): PrefillProviderContext {
  return {
    graph: sampleGraph,
    targetNode: sampleGraph.nodes.find((n) => n.id === NODE_IDS.FORM_D)!,
    getFormForNode: createFormResolver(sampleGraph),
  };
}

describe("PrefillModal", () => {
  it("renders option groups from all providers", () => {
    render(
      <PrefillModal
        fieldTitle="Email"
        providers={prefillProviders}
        context={context()}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("Form B")).toBeInTheDocument();
    expect(screen.getByText("Form A")).toBeInTheDocument();
    expect(screen.getByText("Action Properties")).toBeInTheDocument();
  });

  it("emits a composed PrefillSource when an option is chosen", async () => {
    const onSelect = vi.fn();
    render(
      <PrefillModal
        fieldTitle="Email"
        providers={prefillProviders}
        context={context()}
        onSelect={onSelect}
        onClose={vi.fn()}
      />,
    );

    const formA = screen.getByRole("group", { name: /Form A/ });
    await userEvent.click(within(formA).getByRole("button", { name: "email" }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith({
      providerId: "transitive_form_fields",
      optionKey: `${NODE_IDS.FORM_A}:email`,
      label: "Form A.email",
    });
  });

  it("offers only the sources it is given", () => {
    render(
      <PrefillModal
        fieldTitle="Email"
        providers={[directFormFieldsProvider, globalDataProvider]}
        context={context()}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    // Direct dependencies and global data are on; transitive dependencies are off.
    expect(screen.getByRole("group", { name: /Form B/ })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Action Properties" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: /Form A/ })).not.toBeInTheDocument();
  });
});
