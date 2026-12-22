"use client";
import React from "react";
export const questions = (g) =>
  (g.questions || "").split("\n").filter((x) => x.trim());
export function SectionEditor({ v, set }) {
  const groups = v.groups || [];
  function save(next) {
    let marks = 0,
      words = 0;
    for (const g of next) {
      marks += g.choose * g.marks;
      words += g.choose * g.words;
    }
    set({ ...v, groups: next, ...(next.length ? { marks, words } : {}) });
  }
  return (
    <div className="stack">
      <h3>Question choices by section</h3>
      {groups.map((g, i) => {
        const update = (patch) =>
          save(groups.map((x, j) => (j === i ? { ...x, ...patch } : x)));
        return (
          <div key={i} className="card stack">
            <label>
              Section title
              <input
                value={g.title}
                onChange={(e) => update({ title: e.target.value })}
              />
            </label>
            <label>
              Questions · one per line
              <textarea
                value={g.questions}
                onChange={(e) => update({ questions: e.target.value })}
              />
            </label>
            <div className="row">
              {Object.entries({
                choose: "Number to attempt",
                marks: "Marks each",
                words: "Words each",
              }).map(([k, l]) => (
                <label key={k}>
                  {l}
                  <input
                    type="number"
                    min="1"
                    value={g[k]}
                    onChange={(e) => update({ [k]: +e.target.value })}
                  />
                </label>
              ))}
            </div>
            <button onClick={() => save(groups.filter((_, j) => i !== j))}>
              Remove section
            </button>
          </div>
        );
      })}
      <button
        onClick={() =>
          save([
            ...groups,
            {
              title: "Section " + String.fromCharCode(65 + groups.length),
              questions: "",
              choose: 1,
              marks: 10,
              words: 150,
            },
          ])
        }
      >
        Add writing section
      </button>
      {groups.length > 0 && (
        <strong>
          Total · {v.marks} marks · {v.words} words
        </strong>
      )}
    </div>
  );
}
export function Choices({ task, content = "", on }) {
  const groups = task.groups || [];
  let answers = {};
  if (content) {
    try {
      answers = JSON.parse(content);
    } catch {}
  }
  if (!groups.length) return null;
  return (
    <div className="stack">
      {groups.map((g, i) => (
        <div key={i} className="card stack">
          <h3>{g.title}</h3>
          <p>
            Answer {g.choose} · {g.marks} marks and {g.words} words each
          </p>
          {questions(g).map((q, j) => {
            const k = i + "-" + j;
            return (
              <div key={k} className="stack">
                <strong>
                  {j + 1}. {q}
                </strong>
                {on ? (
                  <>
                    <textarea
                      aria-label={q}
                      placeholder="Leave blank to skip"
                      value={answers[k] || ""}
                      onChange={(e) =>
                        on(JSON.stringify({ ...answers, [k]: e.target.value }))
                      }
                    />
                    <small>
                      {answers[k]?.trim().split(/\s+/).filter(Boolean).length ||
                        0}{" "}
                      / {g.words} words
                    </small>
                  </>
                ) : (
                  content && (
                    <div className="pre">{answers[k] || "Skipped"}</div>
                  )
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
