import type { FormDefinition, GraphNode } from "../api/types";
import { getConfigurableFields } from "../prefill/fieldUtils";
import type { FieldPrefillMap } from "../prefill/types";
import { PrefillField } from "./PrefillField";

interface PrefillEditorProps {
  node: GraphNode;
  form: FormDefinition;
  fieldMap: FieldPrefillMap;
  onPickField: (fieldId: string) => void;
  onClearField: (fieldId: string) => void;
  onClose: () => void;
}

/** Lists a form's fields and their current prefill configuration. */
export function PrefillEditor({
  node,
  form,
  fieldMap,
  onPickField,
  onClearField,
  onClose,
}: PrefillEditorProps) {
  const fields = getConfigurableFields(form);

  return (
    <section
      className="prefill-editor"
      aria-label={`Prefill for ${node.data.name}`}
    >
      <header className="prefill-editor__header">
        <div>
          <h2 className="prefill-editor__title">{node.data.name}</h2>
          <p className="prefill-editor__subtitle">Prefill</p>
        </div>
        <button
          type="button"
          className="prefill-editor__close"
          aria-label={`Close ${node.data.name}`}
          onClick={onClose}
        >
          ×
        </button>
      </header>
      <ul className="prefill-editor__fields">
        {fields.map((field) => (
          <PrefillField
            key={field.name}
            field={field}
            source={fieldMap[field.name]}
            onOpen={() => onPickField(field.name)}
            onClear={() => onClearField(field.name)}
          />
        ))}
      </ul>
    </section>
  );
}
