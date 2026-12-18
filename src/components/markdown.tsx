import { Fragment, type ReactNode } from "react";

/** Минимальный markdown для объяснений: ### заголовки, списки "- " и "1. ", **жирный**, `код`. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`"))
      return (
        <code key={i} className="rounded bg-surface-2 px-1 font-mono text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      );
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function Markdown({ source }: { source: string }) {
  const blocks = source.split(/\n{2,}/);
  return (
    <div className="space-y-3 leading-relaxed">
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        const out: ReactNode[] = [];
        let list: { ordered: boolean; items: string[] } | null = null;
        const flush = () => {
          if (!list) return;
          const Tag = list.ordered ? "ol" : "ul";
          out.push(
            <Tag key={out.length} className={`space-y-1 pl-5 ${list.ordered ? "list-decimal" : "list-disc"}`}>
              {list.items.map((it, j) => (
                <li key={j}>{inline(it)}</li>
              ))}
            </Tag>,
          );
          list = null;
        };
        for (const line of lines) {
          const ul = line.match(/^- (.*)/);
          const ol = line.match(/^\d+\. (.*)/);
          if (ul || ol) {
            const ordered = Boolean(ol);
            if (list && list.ordered !== ordered) flush();
            list ??= { ordered, items: [] };
            list.items.push((ul ?? ol)![1]);
            continue;
          }
          flush();
          if (line.startsWith("### "))
            out.push(
              <h3 key={out.length} className="pt-2 text-base font-semibold">
                {inline(line.slice(4))}
              </h3>,
            );
          else if (line.trim()) out.push(<p key={out.length}>{inline(line)}</p>);
        }
        flush();
        return <Fragment key={i}>{out}</Fragment>;
      })}
    </div>
  );
}
