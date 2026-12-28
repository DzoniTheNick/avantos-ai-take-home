import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

/**
 * Helpers for driving the prefill picker in tests the way a user does.
 */

/** Opens a closed group in the picker by clicking its header. */
export async function openPickerGroup(name: string) {
  const group = screen.getByRole("group", { name });
  await userEvent.click(within(group).getByRole("button", { expanded: false }));
  return group;
}

/** Maps the field being edited to one item of a group in the picker. */
export async function pickFromPicker(groupName: string, itemName: string) {
  const group = await openPickerGroup(groupName);
  await userEvent.click(within(group).getByRole("button", { name: itemName }));
}
