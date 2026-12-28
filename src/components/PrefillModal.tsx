import { useId, useMemo, useState } from "react";
import type {
  PrefillOption,
  PrefillProvider,
  PrefillProviderContext,
  PrefillSource,
} from "../prefill/types";
import { PrefillOptionGroup } from "./PrefillOptionGroup";

interface PrefillModalProps {
  /** Display name of the field being configured (e.g. "Email"). */
  fieldTitle: string;
  providers: PrefillProvider[];
  context: PrefillProviderContext;
  onSelect: (source: PrefillSource) => void;
  onClose: () => void;
}

/** An option group tagged with the provider it came from, ready to render. */
interface RenderableGroup {
  /** Unique across providers, since two providers may use the same group id. */
  key: string;
  providerId: string;
  label: string;
  badge?: string;
  options: PrefillOption[];
}

/**
 * Modal for choosing a prefill source for a single field. It lists the option
 * groups of EVERY provider it is given as a collapsible tree, so new data
 * sources appear here automatically.
 *
 * Groups start closed. While a search is active, every group with a match is
 * held open instead, so a result is never hidden inside a closed group.
 */
export function PrefillModal({
  fieldTitle,
  providers,
  context,
  onSelect,
  onClose,
}: PrefillModalProps) {
  const [query, setQuery] = useState("");
  const [openGroupKeys, setOpenGroupKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const searchId = useId();

  const groups = useMemo<RenderableGroup[]>(
    () =>
      providers.flatMap((provider) =>
        provider.getOptionGroups(context).map((group) => ({
          key: `${provider.id}:${group.id}`,
          providerId: provider.id,
          label: group.label,
          badge: group.badge,
          options: group.options,
        })),
      ),
    [providers, context],
  );

  const needle = query.trim().toLowerCase();
  const searching = needle !== "";

  const visibleGroups = useMemo(() => {
    if (!searching) return groups;
    return groups
      .map((group) => ({
        ...group,
        options: group.options.filter(
          (option) =>
            option.label.toLowerCase().includes(needle) ||
            group.label.toLowerCase().includes(needle),
        ),
      }))
      .filter((group) => group.options.length > 0);
  }, [groups, needle, searching]);

  function toggleGroup(key: string) {
    setOpenGroupKeys((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  function handlePick(group: RenderableGroup, option: PrefillOption) {
    onSelect({
      providerId: group.providerId,
      optionKey: option.key,
      label: `${group.label}.${option.label}`,
    });
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Select data element to map ${fieldTitle}`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal__header">
          <h2 className="modal__title">Select data element to map</h2>
          <button
            type="button"
            className="modal__close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <label className="modal__search-label" htmlFor={searchId}>
          Available data
        </label>
        <input
          id={searchId}
          type="search"
          className="modal__search"
          placeholder="Search fields"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoFocus
        />

        <div className="modal__groups">
          {visibleGroups.length === 0 && (
            <p className="modal__empty">No matching data elements.</p>
          )}
          {visibleGroups.map((group) => (
            <PrefillOptionGroup
              key={group.key}
              label={group.label}
              badge={group.badge}
              options={group.options}
              expanded={searching || openGroupKeys.has(group.key)}
              collapsible={!searching}
              onToggle={() => toggleGroup(group.key)}
              onPick={(option) => handlePick(group, option)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
