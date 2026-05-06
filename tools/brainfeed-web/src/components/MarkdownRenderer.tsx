"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import type { Components } from "react-markdown";

function parseCallout(text: string) {
  const match = text.match(/^\[!(\w+)\]\s*(.*)/);
  if (!match) return null;
  return { type: match[1].toLowerCase(), title: match[2] };
}

/** Strip fixed width/height so the SVG scales via its viewBox */
function makeScalable(svg: string): string {
  // Extract width/height values before removing them
  const wMatch = svg.match(/\s+width="([^"]*)"/);
  const hMatch = svg.match(/\s+height="([^"]*)"/);
  let result = svg
    .replace(/\s+width="[^"]*"/, "")
    .replace(/\s+height="[^"]*"/, "");
  // If there's no viewBox, inject one from the original dimensions
  if (!/viewBox/.test(result) && wMatch && hMatch) {
    const w = parseFloat(wMatch[1]);
    const h = parseFloat(hMatch[1]);
    if (w && h) {
      result = result.replace("<svg", `<svg viewBox="0 0 ${w} ${h}"`);
    }
  }
  return result;
}

function MermaidBlock({ code }: { code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const fullscreenRef = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const render = useCallback(async () => {
    if (!ref.current) return;
    try {
      const mermaid = (await import("mermaid")).default;
      mermaid.initialize({
        startOnLoad: false,
        theme: "dark",
        themeVariables: {
          primaryColor: "#6366f1",
          primaryTextColor: "#e5e5e5",
          primaryBorderColor: "#3a3a3a",
          lineColor: "#555",
          secondaryColor: "#1a1a1a",
          tertiaryColor: "#161616",
        },
      });
      const id = `mermaid-${Math.random().toString(36).slice(2)}`;
      const { svg } = await mermaid.render(id, code);
      setSvgContent(svg);
      if (ref.current) ref.current.innerHTML = svg;
    } catch {
      if (ref.current)
        ref.current.textContent = `Mermaid render error`;
    }
  }, [code]);

  useEffect(() => {
    render();
  }, [render]);

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isFullscreen]);

  return (
    <>
      <div className="mermaid-container group relative my-4 rounded-lg bg-bg-surface border border-border p-4 overflow-x-auto">
        <div ref={ref} className="flex justify-center" />
        {svgContent && (
          <button
            onClick={() => setIsFullscreen(true)}
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity rounded-md bg-bg-card/80 backdrop-blur border border-border hover:border-border-hover text-text-muted hover:text-text p-1.5 cursor-pointer"
            title="Fullscreen"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="10 2 14 2 14 6" />
              <polyline points="6 14 2 14 2 10" />
              <line x1="14" y1="2" x2="9.5" y2="6.5" />
              <line x1="2" y1="14" x2="6.5" y2="9.5" />
            </svg>
          </button>
        )}
      </div>

      {isFullscreen && (
        <div
          className="mermaid-fullscreen"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsFullscreen(false);
          }}
        >
          <button
            onClick={() => setIsFullscreen(false)}
            className="absolute top-4 right-4 rounded-md bg-bg-card/80 backdrop-blur border border-border hover:border-border-hover text-text-muted hover:text-text p-2 cursor-pointer z-10"
            title="Close (Esc)"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <line x1="5" y1="5" x2="15" y2="15" />
              <line x1="15" y1="5" x2="5" y2="15" />
            </svg>
          </button>
          <div
            ref={fullscreenRef}
            className="mermaid-fullscreen-content"
            dangerouslySetInnerHTML={{ __html: makeScalable(svgContent) }}
          />
        </div>
      )}
    </>
  );
}

const components: Components = {
  blockquote: ({ children }) => {
    // Check if this is an Obsidian-style callout
    const childArray = Array.isArray(children) ? children : [children];
    const firstParagraph = childArray.find(
      (c): c is React.ReactElement<{ children?: React.ReactNode }> =>
        typeof c === "object" && c !== null && "type" in c && c.type === "p"
    );

    if (firstParagraph && firstParagraph.props?.children) {
      const raw = firstParagraph.props.children;
      const text =
        typeof raw === "string"
          ? raw
          : Array.isArray(raw)
            ? raw
                .map((c: unknown) => (typeof c === "string" ? c : ""))
                .join("")
            : "";

      const callout = parseCallout(text);
      if (callout) {
        const remaining = childArray.filter((c) => c !== firstParagraph);
        return (
          <div className={`callout callout-${callout.type}`}>
            <div className="callout-title">{callout.title}</div>
            <div className="text-sm">{remaining}</div>
          </div>
        );
      }
    }

    return (
      <blockquote className="border-l-3 border-border pl-4 my-3 text-text-muted">
        {children}
      </blockquote>
    );
  },
  a: ({ href, children }) => {
    // Handle wikilinks (already resolved to text)
    return (
      <a
        href={href}
        className="text-accent hover:text-accent-hover underline underline-offset-2"
        target={href?.startsWith("http") ? "_blank" : undefined}
        rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
      >
        {children}
      </a>
    );
  },
  table: ({ children }) => (
    <div className="overflow-x-auto my-3">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-border bg-bg-surface px-3 py-2 text-left font-semibold">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border border-border px-3 py-2">{children}</td>
  ),
  code: ({ className, children }) => {
    const isBlock = className?.startsWith("language-");

    // Mermaid code blocks
    if (className === "language-mermaid") {
      const code =
        typeof children === "string"
          ? children
          : Array.isArray(children)
            ? children.join("")
            : String(children ?? "");
      return <MermaidBlock code={code.trim()} />;
    }

    if (isBlock) {
      return (
        <code className={`${className} text-sm`}>
          {children}
        </code>
      );
    }
    return (
      <code className="rounded bg-bg-surface border border-border px-1.5 py-0.5 text-sm font-mono">
        {children}
      </code>
    );
  },
  pre: ({ children }) => {
    // If the child is a MermaidBlock, don't wrap in <pre>
    const child = Array.isArray(children) ? children[0] : children;
    if (
      typeof child === "object" &&
      child !== null &&
      "type" in child &&
      child.type === MermaidBlock
    ) {
      return <>{children}</>;
    }
    return (
      <pre className="rounded-lg bg-bg-surface border border-border p-4 overflow-x-auto my-3 text-sm">
        {children}
      </pre>
    );
  },
};

export function MarkdownRenderer({ content }: { content: string }) {
  // Pre-process: convert wikilinks [[page]] and [[page|display]]
  const processed = content.replace(
    /\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g,
    (_match, target: string, display?: string) => {
      const label = display || target.split("/").pop() || target;
      return `[${label}](obsidian://open?vault=SecondBrain&file=${encodeURIComponent(target)})`;
    }
  );

  return (
    <div className="prose max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={components}
      >
        {processed}
      </ReactMarkdown>
    </div>
  );
}
