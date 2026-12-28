import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormGraph } from "./FormGraph";
import { sampleGraph, NODE_IDS } from "../mocks/sampleGraph";

// The toolbar only works inside the canvas, so it is tested through FormGraph.
async function renderGraph() {
  const { container } = render(<FormGraph graph={sampleGraph} onSelect={vi.fn()} />);
  // React Flow shows nodes only once it has measured them and fitted the view.
  await screen.findByRole("button", { name: "Form A" });
  return container;
}

const menuButton = () => screen.getByRole("button", { name: "Go to a form" });
const fitButton = () => screen.getByRole("button", { name: "Show the whole graph" });
/** Move keyboard focus straight to an element, as tabbing to it would. */
const focus = (element: HTMLElement) => act(() => element.focus());
const menu = () => screen.getByRole("list", { name: "Forms" });
const queryMenu = () => screen.queryByRole("list", { name: "Forms" });

/** Where each node sits on screen, relative to the top-left of the canvas. */
function nodeBoxes(container: HTMLElement) {
  const canvas = container.querySelector<HTMLElement>(".react-flow")!;
  const transform = container.querySelector<HTMLElement>(".react-flow__viewport")!.style.transform;
  const [x, y, zoom] = transform.match(/-?[\d.]+/g)!.map(Number);

  const boxes = sampleGraph.nodes.map((node) => {
    const element = container.querySelector<HTMLElement>(`[data-id="${node.id}"]`)!;
    const left = node.position.x * zoom + x;
    const top = node.position.y * zoom + y;
    const width = element.offsetWidth * zoom;
    const height = element.offsetHeight * zoom;
    return { id: node.id, left, top, right: left + width, bottom: top + height };
  });

  return { boxes, canvas: { width: canvas.offsetWidth, height: canvas.offsetHeight } };
}

/** How far a node's centre is from the centre of the canvas, in pixels. */
function distanceFromCentre(container: HTMLElement, nodeId: string) {
  const { boxes, canvas } = nodeBoxes(container);
  const box = boxes.find((candidate) => candidate.id === nodeId)!;
  return {
    x: (box.left + box.right) / 2 - canvas.width / 2,
    y: (box.top + box.bottom) / 2 - canvas.height / 2,
  };
}

function everyNodeIsInView(container: HTMLElement) {
  const { boxes, canvas } = nodeBoxes(container);
  return boxes.every(
    (box) =>
      box.left >= 0 && box.top >= 0 && box.right <= canvas.width && box.bottom <= canvas.height,
  );
}

describe("GraphToolbar", () => {
  it("keeps the menu closed until its button is hovered", async () => {
    await renderGraph();
    expect(queryMenu()).not.toBeInTheDocument();

    await userEvent.hover(menuButton());
    expect(menu()).toBeInTheDocument();

    await userEvent.unhover(menuButton());
    expect(queryMenu()).not.toBeInTheDocument();
  });

  it("lists every form by name, in alphabetical order", async () => {
    await renderGraph();

    await userEvent.hover(menuButton());

    const names = within(menu())
      .getAllByRole("button")
      .map((item) => item.textContent);
    expect(names).toEqual(["Form A", "Form B", "Form C", "Form D", "Form E", "Form F"]);
  });

  it("opens on keyboard focus and closes on Escape, keeping focus on its button", async () => {
    await renderGraph();

    focus(menuButton());
    expect(menu()).toBeInTheDocument();

    await userEvent.tab();
    expect(within(menu()).getByRole("button", { name: "Form A" })).toHaveFocus();

    await userEvent.keyboard("{Escape}");
    expect(queryMenu()).not.toBeInTheDocument();
    expect(menuButton()).toHaveFocus();
  });

  it("closes when focus leaves the menu", async () => {
    await renderGraph();
    focus(menuButton());
    expect(menu()).toBeInTheDocument();

    focus(fitButton());

    expect(queryMenu()).not.toBeInTheDocument();
  });

  it("centres the canvas on the form picked from the menu", async () => {
    const container = await renderGraph();
    // Form F is the right-most form, so it starts well away from the centre.
    expect(Math.abs(distanceFromCentre(container, NODE_IDS.FORM_F).x)).toBeGreaterThan(100);

    await userEvent.hover(menuButton());
    await userEvent.click(within(menu()).getByRole("button", { name: "Form F" }));

    await waitFor(() => {
      const distance = distanceFromCentre(container, NODE_IDS.FORM_F);
      expect(distance.x).toBeCloseTo(0, 1);
      expect(distance.y).toBeCloseTo(0, 1);
    });
  });

  it("brings every form back into view with the fit button", async () => {
    const container = await renderGraph();
    await userEvent.hover(menuButton());
    await userEvent.click(within(menu()).getByRole("button", { name: "Form F" }));
    // With Form F in the centre, the forms on the left are pushed out of view.
    await waitFor(() => expect(everyNodeIsInView(container)).toBe(false));

    await userEvent.click(fitButton());

    await waitFor(() => expect(everyNodeIsInView(container)).toBe(true));
  });
});
