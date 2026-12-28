import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { sampleGraph } from "./mocks/sampleGraph";
import { pickFromPicker } from "./test/prefillPicker";

describe("App", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(sampleGraph))),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the blueprint as a graph once it has loaded", async () => {
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: sampleGraph.name }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "Form A" }),
    ).toBeInTheDocument();
  });

  it("has no form open until one is selected", async () => {
    render(<App />);
    await screen.findByRole("button", { name: "Form A" });

    expect(
      screen.queryByRole("region", { name: /^Prefill for/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { pressed: true }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Select a form to configure its prefill."),
    ).toBeInTheDocument();
  });

  it("opens a form's prefill editor when its node is clicked", async () => {
    render(<App />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Form D" }),
    );

    expect(
      screen.getByRole("region", { name: "Prefill for Form D" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Form D" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("opens a form picked from the graph's form menu", async () => {
    render(<App />);
    await screen.findByRole("button", { name: "Form A" });

    await userEvent.hover(screen.getByRole("img", { name: "Go to a form" }));
    await userEvent.click(
      within(screen.getByRole("list", { name: "Forms" })).getByRole("button", {
        name: "Form D",
      }),
    );

    expect(
      screen.getByRole("region", { name: "Prefill for Form D" }),
    ).toBeInTheDocument();
  });

  it("closes the open form from the editor's close button", async () => {
    render(<App />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Form D" }),
    );

    await userEvent.click(screen.getByRole("button", { name: "Close Form D" }));

    expect(
      screen.queryByRole("region", { name: "Prefill for Form D" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Form D" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(
      screen.getByText("Select a form to configure its prefill."),
    ).toBeInTheDocument();
  });

  it("closes the open form when the whole graph is shown", async () => {
    render(<App />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Form D" }),
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Show the whole graph" }),
    );

    expect(
      screen.queryByRole("region", { name: "Prefill for Form D" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Form D" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("keeps a form's mappings while it is closed", async () => {
    render(<App />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Form D" }),
    );
    await userEvent.click(screen.getByRole("button", { name: /^Email/ }));
    await pickFromPicker("Form A", "email");

    await userEvent.click(screen.getByRole("button", { name: "Close Form D" }));
    await userEvent.click(screen.getByRole("button", { name: "Form D" }));

    expect(screen.getByText("Form A.email")).toBeInTheDocument();
  });
});
