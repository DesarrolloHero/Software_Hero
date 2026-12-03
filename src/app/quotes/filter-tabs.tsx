"use client";

import { useState, type ReactNode } from "react";

export type QuoteFilterTab = {
  id: string;
  label: string;
  icon: string;
  content: ReactNode;
};

export function QuoteFilterTabs({
  tabs,
  defaultActive,
}: {
  tabs: QuoteFilterTab[];
  defaultActive?: string;
}) {
  const [active, setActive] = useState(defaultActive ?? tabs[0]?.id ?? "general");

  return (
    <div className="quotes-filter-tabs">
      <div className="quotes-tab-list" role="tablist" aria-label="Grupos de filtros">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`quote-tab-${tab.id}`}
            aria-selected={active === tab.id}
            aria-controls={`quote-panel-${tab.id}`}
            tabIndex={active === tab.id ? 0 : -1}
            onClick={() => setActive(tab.id)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              const index = tabs.findIndex((item) => item.id === active);
              const offset = event.key === "ArrowRight" ? 1 : -1;
              const next = tabs[(index + offset + tabs.length) % tabs.length];
              setActive(next.id);
              document.getElementById(`quote-tab-${next.id}`)?.focus();
            }}
          >
            <span aria-hidden="true">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <section
          key={tab.id}
          role="tabpanel"
          id={`quote-panel-${tab.id}`}
          aria-labelledby={`quote-tab-${tab.id}`}
          hidden={active !== tab.id}
          className="quotes-tab-panel"
        >
          {tab.content}
        </section>
      ))}
    </div>
  );
}
