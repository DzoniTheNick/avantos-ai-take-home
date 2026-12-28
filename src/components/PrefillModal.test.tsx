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
import { openPickerGroup, pickFromPicker } from "../test/prefillPicker";
import type { PrefillProvider, PrefillProviderContext } from "../prefill/types";

/** The picker is opened for a field of Form D, which depends on B and, through it, A. */
function context(): PrefillProviderContext {
  return {
    graph: sampleGraph,
    targetNode: sampleGraph.nodes.find((n) => n.id === NODE_IDS.FORM_D)!,
    getFormForNode: createFormResolver(sampleGraph),
  };
}

function renderPicker({
  providers = prefillProviders,
  onSelect = vi.fn(),
  onClose = vi.fn(),
}: {
  providers?: PrefillProvider[];
  onSelect?: () => void;
  onClose?: () => void;
} = {}) {
  render(
    <PrefillModal
      fieldTitle="Email"
      providers={providers}
      context={context()}
      onSelect={onSelect}
      onClose={onClose}
    />,
  );
}

const groupNames = () =>
  screen.getAllByRole("group").map((group) => group.getAttribute("aria-label"));
const search = () => screen.getByPlaceholderText("Search fields");

describe("PrefillModal", () => {
  it("lists the groups of every provider, in provider order", () => {
    renderPicker();

    expect(groupNames()).toEqual([
      "Form B",
      "Form A",
      "Action Properties",
      "Client Organization Properties",
    ]);
  });

  it("offers only the sources it is given", () => {
    renderPicker({ providers: [directFormFieldsProvider, globalDataProvider] });

    // Direct dependencies and global data are on; transitive dependencies are off.
    expect(groupNames()).toEqual([
      "Form B",
      "Action Properties",
      "Client Organization Properties",
    ]);
  });

  it("shows whether an upstream form is a direct or a transitive dependency", () => {
    renderPicker();

    expect(
      screen.getByRole("button", { name: "Form B direct" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Form A transitive" }),
    ).toBeInTheDocument();
  });

  it("emits a composed PrefillSource when an option is chosen", async () => {
    const onSelect = vi.fn();
    renderPicker({ onSelect });

    await pickFromPicker("Form A", "email");

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith({
      providerId: "transitive_form_fields",
      optionKey: `${NODE_IDS.FORM_A}:email`,
      label: "Form A.email",
    });
  });

  it("asks to be closed from its close button", async () => {
    const onClose = vi.fn();
    renderPicker({ onClose });

    await userEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe("collapsing", () => {
    it("starts with every group closed", () => {
      renderPicker();

      expect(screen.getAllByRole("button", { expanded: false })).toHaveLength(
        4,
      );
      expect(
        screen.queryByRole("button", { expanded: true }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "email" }),
      ).not.toBeInTheDocument();
    });

    it("opens a group from its header and leaves the others closed", async () => {
      renderPicker();

      const formB = await openPickerGroup("Form B");

      expect(
        within(formB).getByRole("button", { name: "email" }),
      ).toBeInTheDocument();
      expect(screen.getAllByRole("button", { expanded: true })).toHaveLength(1);
      expect(screen.getAllByRole("button", { name: "email" })).toHaveLength(1);
    });

    it("closes an open group from its header", async () => {
      renderPicker();
      const formB = await openPickerGroup("Form B");

      await userEvent.click(
        within(formB).getByRole("button", { expanded: true }),
      );

      expect(
        within(formB).queryByRole("button", { name: "email" }),
      ).not.toBeInTheDocument();
    });

    it("keeps several groups open at once", async () => {
      renderPicker();

      await openPickerGroup("Form B");
      await openPickerGroup("Form A");

      expect(screen.getAllByRole("button", { name: "email" })).toHaveLength(2);
    });
  });

  describe("searching", () => {
    it("opens every group that has a match and hides the rest", async () => {
      renderPicker();

      await userEvent.type(search(), "email");

      // "initiator_email" is the match in Action Properties.
      expect(groupNames()).toEqual(["Form B", "Form A", "Action Properties"]);
      expect(screen.getAllByRole("button", { name: "email" })).toHaveLength(2);
      expect(
        screen.getByRole("button", { name: "initiator_email" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "notes" }),
      ).not.toBeInTheDocument();
    });

    it("lets a search result be picked straight away", async () => {
      const onSelect = vi.fn();
      renderPicker({ onSelect });

      await userEvent.type(search(), "initiator");
      await userEvent.click(
        screen.getByRole("button", { name: "initiator_email" }),
      );

      expect(onSelect).toHaveBeenCalledWith(
        expect.objectContaining({ label: "Action Properties.initiator_email" }),
      );
    });

    it("says so when nothing matches", async () => {
      renderPicker();

      await userEvent.type(search(), "no such field");

      expect(screen.queryByRole("group")).not.toBeInTheDocument();
      expect(
        screen.getByText("No matching data elements."),
      ).toBeInTheDocument();
    });

    it("goes back to the groups as they were once the search is cleared", async () => {
      renderPicker();
      await openPickerGroup("Form B");

      await userEvent.type(search(), "email");
      await userEvent.clear(search());

      // Form B is still open; the groups the search had opened are closed again.
      expect(screen.getAllByRole("button", { expanded: true })).toHaveLength(1);
      expect(screen.getAllByRole("button", { name: "email" })).toHaveLength(1);
    });
  });

  describe("with a source it has never seen", () => {
    it("shows the new source's group and items", async () => {
      renderPicker({ providers: [customerRecordProvider] });

      const group = await openPickerGroup("Customer Record");

      const items = within(within(group).getByRole("list"))
        .getAllByRole("button")
        .map((item) => item.textContent);
      expect(items).toEqual(["phone", "address"]);
    });

    it("reports a pick from the new source with that source's id and key", async () => {
      const onSelect = vi.fn();
      renderPicker({ providers: [customerRecordProvider], onSelect });

      await pickFromPicker("Customer Record", "phone");

      expect(onSelect).toHaveBeenCalledWith({
        providerId: "customer_record",
        optionKey: "customer:phone",
        label: "Customer Record.phone",
      });
    });

    it("finds the new source's items through search", async () => {
      renderPicker({
        providers: [...prefillProviders, customerRecordProvider],
      });

      await userEvent.type(search(), "phone");

      expect(groupNames()).toEqual(["Customer Record"]);
      expect(screen.getByRole("button", { name: "phone" })).toBeInTheDocument();
    });

    it("tells the source which form is being configured", () => {
      const getOptionGroups = vi.fn(() => []);
      renderPicker({
        providers: [{ id: "spy", label: "Spy", getOptionGroups }],
      });

      expect(getOptionGroups).toHaveBeenCalledWith(
        expect.objectContaining({
          targetNode: expect.objectContaining({ id: NODE_IDS.FORM_D }),
        }),
      );
    });
  });
});
