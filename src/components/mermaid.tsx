'use client';

import { useEffect, useId, useState } from 'react';

const loadMermaid = () => import('mermaid');
let renderer: ReturnType<typeof loadMermaid> | undefined;

function getRenderer() {
  renderer ??= loadMermaid()
    .then((module) => {
      module.default.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'neutral',
      });
      return module;
    })
    .catch((error) => {
      renderer = undefined;
      throw error;
    });
  return renderer;
}

export function Mermaid({ chart, label }: { chart: string; label: string }) {
  const id = `library-diagram-${useId().replace(/[^\w-]/g, '')}`;
  const [result, setResult] = useState<{ chart: string; svg?: string }>();

  useEffect(() => {
    let active = true;
    void getRenderer()
      .then(({ default: mermaid }) => mermaid.render(id, chart))
      .then(({ svg }) => {
        if (active) setResult({ chart, svg });
      })
      .catch(() => {
        if (active) setResult({ chart });
      });

    return () => {
      active = false;
    };
  }, [chart, id]);

  const current = result?.chart === chart ? result : undefined;
  return (
    <figure className="not-prose my-6 rounded-lg border border-fd-border">
      {current?.svg ? (
        <div
          className="overflow-x-auto rounded-t-lg bg-white p-4 [&>svg]:mx-auto [&>svg]:h-auto"
          role="img"
          aria-label={label}
          dangerouslySetInnerHTML={{ __html: current.svg }}
        />
      ) : (
        <details open={current !== undefined} className="px-4 pt-3">
          <summary>{current ? 'Diagram source' : 'Diagram loading · View source'}</summary>
          <pre className="mt-2 overflow-auto text-sm">{chart}</pre>
        </details>
      )}
      <figcaption className="px-4 py-3 text-sm text-fd-muted-foreground">{label}</figcaption>
    </figure>
  );
}
