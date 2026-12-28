import type { PrefillOption } from "../prefill/types";

interface PrefillOptionGroupProps {
  label: string;
  /** Optional hint shown next to the label, e.g. "direct". */
  badge?: string;
  options: PrefillOption[];
  expanded: boolean;
  /** False while a search holds every matching group open. */
  collapsible: boolean;
  onToggle: () => void;
  onPick: (option: PrefillOption) => void;
}

/**
 * One group in the prefill picker: a header that opens and closes it and,
 * while it is open, the list of its options.
 */
export function PrefillOptionGroup({
  label,
  badge,
  options,
  expanded,
  collapsible,
  onToggle,
  onPick,
}: PrefillOptionGroupProps) {
  return (
    <div className="modal__group" role="group" aria-label={label}>
      <button
        type="button"
        className="modal__group-header"
        aria-expanded={expanded}
        disabled={!collapsible}
        onClick={onToggle}
      >
        <svg
          className={
            "modal__chevron" + (expanded ? " modal__chevron--open" : "")
          }
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9 6l6 6-6 6" />
        </svg>
        <span className="modal__group-label">{label}</span>{" "}
        {badge && <span className="modal__badge">{badge}</span>}
      </button>

      {expanded && (
        <ul className="modal__options">
          {options.map((option) => (
            <li key={option.key}>
              <button
                type="button"
                className="modal__option"
                onClick={() => onPick(option)}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
