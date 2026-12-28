import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { sampleGraph } from "./mocks/sampleGraph";

// Register one extra source in the provider list, which is the only step
// needed to add a source. Everything else in the app is left as it is.
vi.mock("./prefill/providers", async (importOriginal) => {
  const original = await importOriginal<typeof import("./prefill/providers")>();
  const { customerRecordProvider } = await import("./mocks/customerRecordProvider");
  return { prefillProviders: [...original.prefillProviders, customerRecordProvider] };
});

describe("App with a newly registered data source", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(sampleGraph))),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function openEmailPickerForFormD() {
    render(<App />);
    await userEvent.click(await screen.findByRole("button", { name: "Form D" }));
    await userEvent.click(screen.getByRole("button", { name: /^Email/ }));
  }

  it("offers the new source in the picker, after the built-in ones", async () => {
    await openEmailPickerForFormD();

    const groups = screen.getAllByRole("group").map((group) => group.querySelector("legend")?.textContent);
    expect(groups).toEqual([
      "Form Bdirect",
      "Form Atransitive",
      "Action Properties",
      "Client Organization Properties",
      "Customer Record",
    ]);
  });

  it("maps a field to the new source and shows it in the editor", async () => {
    await openEmailPickerForFormD();

    const customerRecord = screen.getByRole("group", { name: "Customer Record" });
    await userEvent.click(within(customerRecord).getByRole("button", { name: "phone" }));

    const editor = screen.getByRole("region", { name: "Prefill for Form D" });
    expect(within(editor).getByText("Customer Record.phone")).toBeInTheDocument();
  });

  it("clears a mapping to the new source like any other", async () => {
    await openEmailPickerForFormD();
    const customerRecord = screen.getByRole("group", { name: "Customer Record" });
    await userEvent.click(within(customerRecord).getByRole("button", { name: "phone" }));

    await userEvent.click(screen.getByRole("button", { name: "Clear prefill for Email" }));

    expect(screen.queryByText("Customer Record.phone")).not.toBeInTheDocument();
  });
});
