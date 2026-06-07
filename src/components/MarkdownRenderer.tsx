import React from "react";
import { Copy, Check } from "lucide-react";

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const [copiedText, setCopiedText] = React.useState<string | null>(null);

  if (!content) return null;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  // Parsing code blocks and text segments
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-4 text-slate-700 leading-relaxed font-sans text-sm md:text-base">
      {parts.map((part, index) => {
        // Code blocks
        if (part.startsWith("```")) {
          const match = part.match(/```(\w*)\n([\s\S]*?)```/);
          const lang = match ? match[1] : "python";
          const rawCode = match ? match[2] : part.slice(3, -3);

          return (
            <div key={index} className="rounded-xl overflow-hidden border border-slate-200 shadow-sm my-4 bg-slate-900 text-slate-100 font-mono">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-800 text-xs text-slate-400 border-b border-slate-750">
                <span className="uppercase tracking-wider font-semibold">{lang || "code"}</span>
                <button
                  onClick={() => copyToClipboard(rawCode)}
                  className="flex items-center gap-1 hover:text-white transition-colors"
                  id={`copy-code-${index}`}
                >
                  {copiedText === rawCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 overflow-x-auto text-xs md:text-sm leading-6 whitespace-pre">
                <code>{rawCode.trim()}</code>
              </pre>
            </div>
          );
        }

        // Standard text, handle inline elements, subheadings, lists
        const lines = part.split("\n");
        return (
          <div key={index} className="space-y-2">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();

              // Empty lines
              if (!trimmed) return <div key={lIdx} className="h-2" />;

              // Main headers
              if (trimmed.startsWith("# ")) {
                return (
                  <h1 key={lIdx} className="text-xl md:text-2xl font-bold text-slate-900 pt-3 pb-1 tracking-tight border-b border-slate-100 font-sans" id={`h1-${lIdx}`}>
                    {trimmed.slice(2)}
                  </h1>
                );
              }
              if (trimmed.startsWith("## ")) {
                return (
                  <h2 key={lIdx} className="text-lg md:text-xl font-semibold text-slate-900 pt-3 pb-1 tracking-tight font-sans" id={`h2-${lIdx}`}>
                    {trimmed.slice(3)}
                  </h2>
                );
              }
              if (trimmed.startsWith("### ")) {
                return (
                  <h3 key={lIdx} className="text-base md:text-lg font-medium text-slate-850 pt-2 tracking-tight font-sans" id={`h3-${lIdx}`}>
                    {trimmed.slice(4)}
                  </h3>
                );
              }

              // Bullet lists
              if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
                const bulletContent = trimmed.slice(2);
                return (
                  <ul key={lIdx} className="list-disc pl-5 space-y-1 my-1">
                    <li className="text-slate-700">
                      {renderInlineFormatting(bulletContent)}
                    </li>
                  </ul>
                );
              }

              // Numbered lists
              if (/^\d+\.\s/.test(trimmed)) {
                const dotIndex = trimmed.indexOf(".");
                const numContent = trimmed.slice(dotIndex + 1).trim();
                return (
                  <ol key={lIdx} className="list-decimal pl-5 space-y-1 my-1">
                    <li className="text-slate-700">
                      {renderInlineFormatting(numContent)}
                    </li>
                  </ol>
                );
              }

              // Blockquotes
              if (trimmed.startsWith("> ")) {
                return (
                  <blockquote key={lIdx} className="border-l-4 border-amber-550 bg-amber-50/50 px-3.5 py-2 rounded-r-md text-amber-900 text-sm md:text-[14.5px] italic my-1">
                    {renderInlineFormatting(trimmed.slice(2))}
                  </blockquote>
                );
              }

              // Normal paragraphs
              return (
                <p key={lIdx} className="text-slate-650 leading-relaxed text-sm md:text-base font-sans font-normal py-0.5">
                  {renderInlineFormatting(line)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// Simple parser for **bold** and `inline code` markup
function renderInlineFormatting(text: string): React.ReactNode[] {
  // Regex matchers
  const regex = /(\*\*.*?\*\*|`.*?`)/g;
  const parts = text.split(regex);

  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded-md bg-slate-100 text-indigo-700 font-mono text-xs font-semibold">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}
