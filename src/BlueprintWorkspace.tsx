import { useMemo, useState } from "react";
import type { BlueprintGraph } from "./api/types";
import { createFormResolver } from "./graph/formLookup";
import { getConfigurableFields } from "./prefill/fieldUtils";
import { prefillProviders } from "./prefill/providers";
import type { PrefillProviderContext } from "./prefill/types";
import { usePrefillMappings } from "./prefill/usePrefillMappings";
import { FormGraph } from "./components/FormGraph";
import { PrefillEditor } from "./components/PrefillEditor";
import { PrefillModal } from "./components/PrefillModal";

interface BlueprintWorkspaceProps {
  graph: BlueprintGraph;
}

/**
 * The working screen for a blueprint that has loaded: the graph, the prefill
 * editor of the selected form, and the picker for the field being mapped.
 *
 * It owns what is selected and which mappings exist, and wires the pieces
 * together. Because it is only rendered with a graph, nothing in here has to
 * allow for the graph being absent.
 */
export function BlueprintWorkspace({ graph }: BlueprintWorkspaceProps) {
  const { getFieldMap, setMapping, clearMapping } = usePrefillMappings();

  const [selectedNodeId, setSelectedNodeId] = useState<string>();
  const [editingFieldId, setEditingFieldId] = useState<string>();

  const getFormForNode = useMemo(() => createFormResolver(graph), [graph]);

  const selectedNode = graph.nodes.find((node) => node.id === selectedNodeId);
  const selectedForm = selectedNode && getFormForNode(selectedNode);
  const editingField =
    selectedForm && editingFieldId
      ? getConfigurableFields(selectedForm).find(
          (field) => field.name === editingFieldId,
        )
      : undefined;

  // Kept the same object for as long as the same form is selected, so the
  // picker does not see a "new" context on every render of this component.
  const pickerContext = useMemo<PrefillProviderContext | undefined>(
    () => selectedNode && { graph, targetNode: selectedNode, getFormForNode },
    [graph, selectedNode, getFormForNode],
  );

  function selectForm(nodeId: string) {
    setSelectedNodeId(nodeId);
    setEditingFieldId(undefined);
  }

  function closeForm() {
    setSelectedNodeId(undefined);
    setEditingFieldId(undefined);
  }

  return (
    <main className="app">
      <header className="app__header">
        <h1>{graph.name}</h1>
      </header>

      <div className="app__body">
        <FormGraph
          graph={graph}
          selectedNodeId={selectedNodeId}
          onSelect={selectForm}
          onDeselect={closeForm}
        />

        <div className="app__detail">
          {selectedNode && selectedForm ? (
            <PrefillEditor
              node={selectedNode}
              form={selectedForm}
              fieldMap={getFieldMap(selectedNode.id)}
              onPickField={setEditingFieldId}
              onClearField={(fieldId) => clearMapping(selectedNode.id, fieldId)}
              onClose={closeForm}
            />
          ) : (
            <p className="app__hint">Select a form to configure its prefill.</p>
          )}
        </div>
      </div>

      {selectedNode && editingField && pickerContext && (
        <PrefillModal
          fieldTitle={editingField.title}
          providers={prefillProviders}
          context={pickerContext}
          onClose={() => setEditingFieldId(undefined)}
          onSelect={(source) => {
            setMapping(selectedNode.id, editingField.name, source);
            setEditingFieldId(undefined);
          }}
        />
      )}
    </main>
  );
}
