import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PrefillEditor } from "./PrefillEditor";
import { createFormResolver } from "../graph/formLookup";
import { sampleGraph, NODE_IDS } from "../mocks/sampleGraph";

const node = sampleGraph.nodes.find((n) => n.id === NODE_IDS.FORM_D)!;
const form = createFormResolver(sampleGraph)(node)!;

describe("PrefillEditor", () => {
  it("asks to be closed when its close button is clicked", async () => {
    const onClose = vi.fn();
    render(
      <PrefillEditor
        node={node}
        form={form}
        fieldMap={{}}
        onPickField={vi.fn()}
        onClearField={vi.fn()}
        onClose={onClose}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Close Form D" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
