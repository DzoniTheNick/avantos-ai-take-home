import {
  getDirectDependencyIds,
  getTransitiveDependencyIds,
  indexNodesById,
} from "../../graph/traversal";
import { getConfigurableFields } from "../fieldUtils";
import type {
  PrefillOptionGroup,
  PrefillProvider,
  PrefillProviderContext,
} from "../types";

/** Provider ids stored on the mappings these two sources create. */
export const DIRECT_FORM_FIELDS_PROVIDER_ID = "direct_form_fields";
export const TRANSITIVE_FORM_FIELDS_PROVIDER_ID = "transitive_form_fields";

/**
 * One option group per upstream form, listing that form's fields. Shared by
 * the two providers below, which differ only in which upstream forms they
 * offer.
 */
function formFieldGroups(
  nodeIds: string[],
  badge: string,
  { graph, getFormForNode }: PrefillProviderContext,
): PrefillOptionGroup[] {
  const nodesById = indexNodesById(graph);

  return nodeIds.flatMap((nodeId) => {
    const node = nodesById.get(nodeId);
    const form = node && getFormForNode(node);
    if (!node || !form) return [];

    return [
      {
        id: node.id,
        label: node.data.name,
        badge,
        options: getConfigurableFields(form).map((field) => ({
          key: `${node.id}:${field.name}`,
          label: field.name,
        })),
      },
    ];
  });
}

/**
 * Fields of the forms the target form depends on directly, e.g. Form B for
 * Form D.
 */
export const directFormFieldsProvider: PrefillProvider = {
  id: DIRECT_FORM_FIELDS_PROVIDER_ID,
  label: "Fields of direct dependencies",
  getOptionGroups: (context) =>
    formFieldGroups(
      getDirectDependencyIds(context.graph, context.targetNode.id),
      "direct",
      context,
    ),
};

/**
 * Fields of the forms the target form depends on only through other forms,
 * e.g. Form A for Form D.
 */
export const transitiveFormFieldsProvider: PrefillProvider = {
  id: TRANSITIVE_FORM_FIELDS_PROVIDER_ID,
  label: "Fields of transitive dependencies",
  getOptionGroups: (context) =>
    formFieldGroups(
      getTransitiveDependencyIds(context.graph, context.targetNode.id),
      "transitive",
      context,
    ),
};
