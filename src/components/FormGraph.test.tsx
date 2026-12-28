import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormGraph } from "./FormGraph";
import { sampleGraph, NODE_IDS } from "../mocks/sampleGraph";

// React Flow shows a node only once it has measured it, so nodes are looked up
// with the asynchronous `findBy*` queries.
describe("FormGraph", () => {
  it("renders a node for every form in the blueprint", async () => {
    render(
      <FormGraph graph={sampleGraph} onSelect={vi.fn()} onDeselect={vi.fn()} />,
    );

    for (const name of [
      "Form A",
      "Form B",
      "Form C",
      "Form D",
      "Form E",
      "Form F",
    ]) {
      expect(await screen.findByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("draws one edge per dependency", async () => {
    render(
      <FormGraph graph={sampleGraph} onSelect={vi.fn()} onDeselect={vi.fn()} />,
    );

    const edges = await screen.findAllByTestId(/^rf__edge-/);
    expect(edges).toHaveLength(sampleGraph.edges.length);
  });

  it("credits React Flow with its attribution link", async () => {
    render(
      <FormGraph graph={sampleGraph} onSelect={vi.fn()} onDeselect={vi.fn()} />,
    );
    await screen.findByRole("button", { name: "Form A" });

    expect(
      screen.getByRole("link", { name: "React Flow attribution" }),
    ).toBeInTheDocument();
  });

  it("reports the clicked form's node id", async () => {
    const onSelect = vi.fn();
    render(
      <FormGraph
        graph={sampleGraph}
        onSelect={onSelect}
        onDeselect={vi.fn()}
      />,
    );

    await userEvent.click(
      await screen.findByRole("button", { name: "Form D" }),
    );

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(NODE_IDS.FORM_D);
  });

  it("can be operated from the keyboard", async () => {
    const onSelect = vi.fn();
    render(
      <FormGraph
        graph={sampleGraph}
        onSelect={onSelect}
        onDeselect={vi.fn()}
      />,
    );

    (await screen.findByRole("button", { name: "Form B" })).focus();
    await userEvent.keyboard("{Enter}");

    expect(onSelect).toHaveBeenCalledWith(NODE_IDS.FORM_B);
  });

  it("marks only the selected form as pressed", async () => {
    render(
      <FormGraph
        graph={sampleGraph}
        selectedNodeId={NODE_IDS.FORM_D}
        onSelect={vi.fn()}
        onDeselect={vi.fn()}
      />,
    );

    expect(
      await screen.findByRole("button", { name: "Form D" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      await screen.findByRole("button", { name: "Form A" }),
    ).toHaveAttribute("aria-pressed", "false");
  });
});
