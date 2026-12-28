import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PrefillModal } from "./PrefillModal";
import { prefillProviders } from "../prefill/providers";
import { globalDataProvider } from "../prefill/providers/globalData";
import { directFormFieldsProvider } from "../prefill/providers/upstreamFormFields";
import { createFormResolver } from "../graph/formLookup";
import { sampleGraph, NODE_IDS } from "../mocks/sampleGraph";
import { customerRecordProvider } from "../mocks/customerRecordProvider";
import type { PrefillProvider, PrefillProviderContext } from "../prefill/types";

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

  describe("with a source it has never seen", () => {
    it("shows the new source's groups and items", () => {
      render(
        <PrefillModal
          fieldTitle="Email"
          providers={[customerRecordProvider]}
          context={context()}
          onSelect={vi.fn()}
          onClose={vi.fn()}
        />,
      );

      const group = screen.getByRole("group", { name: "Customer Record" });
      const items = within(group)
        .getAllByRole("button")
        .map((item) => item.textContent);
      expect(items).toEqual(["phone", "address"]);
    });

    it("reports a pick from the new source with that source's id and key", async () => {
      const onSelect = vi.fn();
      render(
        <PrefillModal
          fieldTitle="Email"
          providers={[customerRecordProvider]}
          context={context()}
          onSelect={onSelect}
          onClose={vi.fn()}
        />,
      );

      await userEvent.click(screen.getByRole("button", { name: "phone" }));

      expect(onSelect).toHaveBeenCalledWith({
        providerId: "customer_record",
        optionKey: "customer:phone",
        label: "Customer Record.phone",
      });
    });

    it("finds the new source's items through search", async () => {
      render(
        <PrefillModal
          fieldTitle="Email"
          providers={[...prefillProviders, customerRecordProvider]}
          context={context()}
          onSelect={vi.fn()}
          onClose={vi.fn()}
        />,
      );

      await userEvent.type(screen.getByPlaceholderText("Search fields"), "phone");

      const groups = screen.getAllByRole("group");
      expect(groups).toHaveLength(1);
      expect(groups[0]).toHaveAccessibleName("Customer Record");
    });

    it("tells the source which form is being configured", () => {
      const getOptionGroups = vi.fn(() => []);
      const provider: PrefillProvider = { id: "spy", label: "Spy", getOptionGroups };
      const pickerContext = context();

      render(
        <PrefillModal
          fieldTitle="Email"
          providers={[provider]}
          context={pickerContext}
          onSelect={vi.fn()}
          onClose={vi.fn()}
        />,
      );

      expect(getOptionGroups).toHaveBeenCalledWith(pickerContext);
      expect(pickerContext.targetNode.id).toBe(NODE_IDS.FORM_D);
    });
  });
});
