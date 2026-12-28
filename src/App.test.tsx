import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { sampleGraph } from "./mocks/sampleGraph";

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

    expect(await screen.findByRole("heading", { name: sampleGraph.name })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Form A" })).toBeInTheDocument();
    expect(screen.getByText("Select a form to configure its prefill.")).toBeInTheDocument();
  });

  it("opens a form's prefill editor when its node is clicked", async () => {
    render(<App />);

    await userEvent.click(await screen.findByRole("button", { name: "Form D" }));

    expect(screen.getByRole("region", { name: "Prefill for Form D" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Form D" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
