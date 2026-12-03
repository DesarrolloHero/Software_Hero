"use client";

import { useMemo, useState } from "react";

export function MultiSelect({
  name,
  label,
  options,
  selected,
  placeholder,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  selected: string[];
  placeholder: string;
}) {
  const [search, setSearch] = useState("");
  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es");
    return query
      ? options.filter((option) => option.label.toLocaleLowerCase("es").includes(query))
      : options;
  }, [options, search]);
  const chosen = options.filter((option) => selected.includes(option.value));

  return (
    <details className="quotes-select">
      <summary
        aria-label={`${label}: ${chosen.length ? chosen.map((item) => item.label).join(", ") : placeholder}`}
      >
        <span>{chosen.length ? chosen.map((item) => item.label).join(", ") : placeholder}</span>
        {chosen.length ? <small>{chosen.length}</small> : null}
        <span className="quotes-select-chevron" aria-hidden="true">
          ⌄
        </span>
      </summary>
      <div className="quotes-select-popover">
        <label className="quotes-select-search">
          <span className="quotes-sr-only">Buscar {label.toLocaleLowerCase("es")}</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Buscar ${label.toLocaleLowerCase("es")}…`}
          />
        </label>
        <div className="quotes-select-options">
          {visible.map((option) => (
            <label key={option.value} className="quotes-select-option">
              <input
                type="checkbox"
                name={name}
                value={option.value}
                defaultChecked={selected.includes(option.value)}
              />
              <span>{option.label}</span>
            </label>
          ))}
          {visible.length === 0 ? <p className="quotes-select-empty">Sin coincidencias.</p> : null}
        </div>
      </div>
    </details>
  );
}
