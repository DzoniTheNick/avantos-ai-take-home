import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormGraph } from "./FormGraph";
import { sampleGraph, NODE_IDS } from "../mocks/sampleGraph";

// The toolbar only works inside the canvas, so it is tested through FormGraph.
async function renderGraph({ onSelect = vi.fn(), onDeselect = vi.fn() } = {}) {
  const { container } = render(
    <FormGraph
      graph={sampleGraph}
      onSelect={onSelect}
      onDeselect={onDeselect}
    />,
  );
  // React Flow shows nodes only once it has measured them and fitted the view.
  await screen.findByRole("button", { name: "Form A" });
  return container;
}

/** The burger icon that the pointer hovers to open the menu. */
const menuTrigger = () => screen.getByRole("img", { name: "Go to a form" });
const fitButton = () =>
  screen.getByRole("button", { name: "Show the whole graph" });
const menu = () => screen.getByRole("list", { name: "Forms" });
const queryMenu = () => screen.queryByRole("list", { name: "Forms" });

/** The canvas position and zoom, read from the transform React Flow applies. */
function readViewport(container: HTMLElement) {
  const transform = container.querySelector<HTMLElement>(
    ".react-flow__viewport",
  )!.style.transform;
  const [x, y, zoom] = transform.match(/-?[\d.]+/g)!.map(Number);
  return { x, y, zoom };
}

/** Where each node sits on screen, relative to the top-left of the canvas. */
function nodeBoxes(container: HTMLElement) {
  const canvas = container.querySelector<HTMLElement>(".react-flow")!;
  const { x, y, zoom } = readViewport(container);

  const boxes = sampleGraph.nodes.map((node) => {
    const element = container.querySelector<HTMLElement>(
      `[data-id="${node.id}"]`,
    )!;
    const left = node.position.x * zoom + x;
    const top = node.position.y * zoom + y;
    const width = element.offsetWidth * zoom;
    const height = element.offsetHeight * zoom;
    return {
      id: node.id,
      left,
      top,
      right: left + width,
      bottom: top + height,
    };
  });

  return {
    boxes,
    canvas: { width: canvas.offsetWidth, height: canvas.offsetHeight },
  };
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
      box.left >= 0 &&
      box.top >= 0 &&
      box.right <= canvas.width &&
      box.bottom <= canvas.height,
  );
}

describe("GraphToolbar", () => {
  it("keeps the menu closed until its icon is hovered", async () => {
    await renderGraph();
    expect(queryMenu()).not.toBeInTheDocument();

    await userEvent.hover(menuTrigger());
    expect(menu()).toBeInTheDocument();

    await userEvent.unhover(menuTrigger());
    expect(queryMenu()).not.toBeInTheDocument();
  });

  it("lists every form by name, in alphabetical order", async () => {
    await renderGraph();

    await userEvent.hover(menuTrigger());

    const names = within(menu())
      .getAllByRole("button")
      .map((item) => item.textContent);
    expect(names).toEqual([
      "Form A",
      "Form B",
      "Form C",
      "Form D",
      "Form E",
      "Form F",
    ]);
  });

  it("centres the canvas on the form picked from the menu", async () => {
    const container = await renderGraph();
    // Form F is the right-most form, so it starts well away from the centre.
    expect(
      Math.abs(distanceFromCentre(container, NODE_IDS.FORM_F).x),
    ).toBeGreaterThan(100);

    await userEvent.hover(menuTrigger());
    await userEvent.click(
      within(menu()).getByRole("button", { name: "Form F" }),
    );

    await waitFor(() => {
      const distance = distanceFromCentre(container, NODE_IDS.FORM_F);
      expect(distance.x).toBeCloseTo(0, 1);
      expect(distance.y).toBeCloseTo(0, 1);
    });
  });

  it("selects the form picked from the menu", async () => {
    const onSelect = vi.fn();
    await renderGraph({ onSelect });

    await userEvent.hover(menuTrigger());
    await userEvent.click(
      within(menu()).getByRole("button", { name: "Form D" }),
    );

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(NODE_IDS.FORM_D);
  });

  it("puts the zoom buttons in the bottom-left corner, + above -", async () => {
    await renderGraph();
    const zoomIn = screen.getByRole("button", { name: "Zoom in" });
    const zoomOut = screen.getByRole("button", { name: "Zoom out" });
    const corner = zoomIn.closest(".react-flow__panel");

    expect(corner).toHaveClass("bottom", "left");
    expect(corner).toContainElement(zoomOut);
    expect(corner).not.toContainElement(fitButton());
    // They are stacked in document order, so + must come before -.
    expect(zoomIn.compareDocumentPosition(zoomOut)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("zooms in and back out with the + and - buttons", async () => {
    const container = await renderGraph();
    const initialZoom = readViewport(container).zoom;

    await userEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    await waitFor(() =>
      expect(readViewport(container).zoom).toBeGreaterThan(initialZoom),
    );
    const zoomedIn = readViewport(container).zoom;

    await userEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    await waitFor(() =>
      expect(readViewport(container).zoom).toBeLessThan(zoomedIn),
    );
  });

  it("brings every form back into view with the fit button", async () => {
    const container = await renderGraph();
    await userEvent.hover(menuTrigger());
    await userEvent.click(
      within(menu()).getByRole("button", { name: "Form F" }),
    );
    // With Form F in the centre, the forms on the left are pushed out of view.
    await waitFor(() => expect(everyNodeIsInView(container)).toBe(false));

    await userEvent.click(fitButton());

    await waitFor(() => expect(everyNodeIsInView(container)).toBe(true));
  });

  it("clears the selection when the fit button is clicked", async () => {
    const onDeselect = vi.fn();
    await renderGraph({ onDeselect });

    await userEvent.click(fitButton());

    expect(onDeselect).toHaveBeenCalledTimes(1);
  });
});
