"use client";
import katex from "katex";
import "katex/dist/katex.min.css";
export function Inline({ text = "", marks = [] }) {
  const split = text.split(
    /(\$[^$\n]+\$|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*\*[^*]+\*\*)/g,
  );
  return split.map((v, i) => {
    if (i % 2 && v.startsWith("$"))
      return (
        <span
          key={i}
          dangerouslySetInnerHTML={{
            __html: katex.renderToString(v.slice(1, -1), {
              throwOnError: false,
              trust: false,
              maxExpand: 250,
              maxSize: 15,
            }),
          }}
        />
      );
    if (i % 2 && v.startsWith("[")) {
      const [a, b] = v.slice(1, -1).split("](");
      return (
        <a target="_blank" rel="noreferrer" key={i} href={b}>
          {a}
        </a>
      );
    }
    if (i % 2) return <strong key={i}>{v.slice(2, -2)}</strong>;
    const found = marks.filter((m) => m && v.includes(m));
    if (!found.length) return v;
    return v
      .split(
        new RegExp(
          "(" +
            found.map((m) => m.replace(/[.*+?^$()|[\]\\]/g, "\\$&")).join("|") +
            ")",
          "g",
        ),
      )
      .map((s, k) => (k % 2 ? <mark key={k}>{s}</mark> : s));
  });
}
export function Article({ body = "", marks = [] }) {
  const blocks = [];
  for (const l of body.split("\n")) {
    if (l.startsWith("|")) {
      if (!Array.isArray(blocks.at(-1))) blocks.push([]);
      blocks.at(-1).push(l.split("|").slice(1, -1));
    } else blocks.push(l);
  }
  return (
    <div className="article stack">
      {blocks.map((l, i) =>
        Array.isArray(l) ? (
          <div className="overflow" key={i}>
            <table>
              <tbody>
                {l.map((r, j) => (
                  <tr key={j}>
                    {r.map((s, k) => (
                      <td key={k}>
                        <Inline text={s} marks={marks} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : l.startsWith("## ") ? (
          <h2 key={i}>{l.slice(3)}</h2>
        ) : l.startsWith("### ") ? (
          <h3 key={i}>{l.slice(4)}</h3>
        ) : l.startsWith("> ") ? (
          <blockquote key={i}>{l.slice(2)}</blockquote>
        ) : l ? (
          <p key={i}>
            <Inline text={l} marks={marks} />
          </p>
        ) : null,
      )}
    </div>
  );
}
