"use client";
import React, { useRef, useState, useEffect } from "react";
import {
  api,
  Link,
  Load,
  useApp,
  useLoad,
  Upload,
  Media,
  SignIn,
  href,
  Tiles,
} from "./shared";
import { Bookmark, Search, Highlighter, CheckCircle2 } from "lucide-react";
import { Choices } from "./sections";
import { Article } from "./markup";
import { clock } from "./exam";
import { dateIST } from "../lib/defaults.mjs";
export default function Study() {
  const { page, id } = useApp();
  if (page === "dashboard") return <Dashboard />;
  return <Resource key={id} />;
}
function Resource() {
  const { page, id, items, me, guard, go, paid } = useApp(),
    [data, , err] = useLoad(page === "write" ? "submission" : "read", { id }),
    x = items.find((x) => x.id === id);
  if (!data)
    return (
      <div className="stack">
        <Load error={err} />
        {err && !me && <SignIn />}
        {err && paid && x?.access === "Paid" && me && (
          <button
            onClick={() =>
              guard(
                async () => (location.href = (await api("order", { id })).url),
              )
            }
          >
            Test checkout · ₹{x.price}
          </button>
        )}
        <Link to="/dashboard">My dashboard</Link>
      </div>
    );
  return page === "write" ? (
    <Writing s={data} />
  ) : data.kind === "writing" ? (
    <Task task={data} />
  ) : (
    <Reader v={data} />
  );
}
function Reader({ v }) {
  const {
      id,
      sub,
      query: route,
      saved,
      guard,
      notify,
      items,
      attempts,
      go,
      me,
      paid,
    } = useApp(),
    key = "note:" + id;
  const [state, S] = useState({
      page: 1,
      highlights: [],
      ...saved[key],
      ...(sub ? { page: +sub || 1 } : {}),
    }),
    [scale, Z] = useState(1),
    [query, Q] = useState(""),
    [pdf, D] = useState(null),
    [texts, TX] = useState([]),
    [error, E] = useState(""),
    [image, M] = useState(""),
    [selection, selectionSet] = useState("");
  const pages = (v.body || "").split("\n---\n"),
    count = pdf?.numPages || pages.length,
    current = Math.max(1, Math.min(count, state.page)),
    box = useRef(),
    canvas = useRef();
  const persist = (next) => {
    const value = { ...state, ...next };
    S(value);
    guard(() => api("remember", { id: key, value }));
  };
  useEffect(() => {
    persist({});
    if (!v.file) return;
    let cancelled = false,
      doc;
    async function load() {
      const f = await api("file", { id: v.file, resource: id });
      if (f.type !== "application/pdf") {
        M(f.url);
        return;
      }
      const lib = await import("pdfjs-dist");
      lib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      doc = await lib.getDocument({ url: f.url, isEvalSupported: false })
        .promise;
      if (cancelled) return;
      D(doc);
      const lines = [];
      for (let n = 1; n <= doc.numPages && !cancelled; n++) {
        let page = await doc.getPage(n);
        lines.push(
          (await page.getTextContent()).items.map((i) => i.str).join(" "),
        );
        if (n % 20 === 0) TX([...lines]);
      }
      if (!cancelled) TX(lines);
    }
    load().catch(() =>
      E(
        "Could not load this attachment. Reopen the note or request a replacement.",
      ),
    );
    return () => {
      cancelled = true;
      doc?.destroy();
    };
  }, [v.file]);
  useEffect(() => {
    if (!pdf) return;
    let render,
      cancelled = false;
    pdf.getPage(current).then((p) => {
      if (cancelled) return;
      const c = canvas.current,
        viewport = p.getViewport({ scale: 1.8 * scale });
      c.width = viewport.width;
      c.height = viewport.height;
      render = p.render({ canvas: c, viewport });
      render.promise.catch((e) => {
        if (!cancelled) E(e.message);
      });
    });
    return () => {
      cancelled = true;
      render?.cancel();
    };
  }, [pdf, current, scale]);
  const candidate = items.find(
    (x) =>
      x.kind === "mock" &&
      ((x.id === "sample" && ["stone-tools", "kinship"].includes(id)) ||
        x.topics?.split(",").some((t) => v.topics?.includes(t.trim()))),
  );
  const origin = attempts.find((a) => a.id === route.get("from")),
    active =
      origin && !origin.finished ? origin : attempts.find((a) => !a.finished),
    topic = origin
      ? route.get("topic")
      : id === "stone-tools"
        ? current === 1
          ? "Stone tools"
          : "Pottery"
        : id === "kinship"
          ? current === 1
            ? "Kinship"
            : "Genetic drift"
          : "";
  const marks = state.highlights
      .filter((h) => h.page === current)
      .map((h) => h.text),
    matches = (pdf ? texts : pages).flatMap((p, i) =>
      query && p.toLowerCase().includes(query.toLowerCase()) ? [i + 1] : [],
    );
  return (
    <section className="stack narrow">
      <div className="between">
        <Link to="/notes">Notes library</Link>
        <div className="row">
          {active && (
            <Link className="btn primary" to={"/attempt/" + active.id}>
              Resume test
            </Link>
          )}
          <button
            aria-pressed={!!state.book}
            onClick={() => persist({ book: !state.book })}
          >
            <Bookmark fill={state.book ? "currentColor" : "none"} />
            {state.book ? "Saved" : "Save note"}
          </button>
        </div>
      </div>
      <div className="over">
        {v.preview ? "Preview" : v.category} · {v.author || v.language}
      </div>
      <h1>{v.title}</h1>
      <div className="row">
        <button onClick={() => Z(Math.max(0.75, scale - 0.1))}>A−</button>
        <button onClick={() => Z(Math.min(2, scale + 0.1))}>A+</button>
        <label className="searchBox">
          <Search />
          <input
            type="search"
            value={query}
            onChange={(e) => Q(e.target.value)}
            placeholder="Find text in note"
            aria-label="Find in note"
          />
        </label>
        <button
          onClick={() => {
            if (!selection) return notify("Select text in the note first.");
            persist({
              highlights: [
                ...state.highlights,
                { text: selection, page: current },
              ],
            });
            selectionSet("");
          }}
        >
          <Highlighter />
          Highlight
        </button>
      </div>
      {query && (
        <div className="row">
          {matches.length ? "Matches on pages" : "No matches in available text"}
          {matches.map((n) => (
            <button key={n} onClick={() => persist({ page: n })}>
              {n}
            </button>
          ))}
        </div>
      )}
      {v.preview && (
        <div className="row">
          Preview only{" "}
          {!me ? (
            <SignIn />
          ) : (
            paid &&
            v.access === "Paid" && (
              <button
                onClick={() =>
                  guard(
                    async () =>
                      (location.href = (await api("order", { id })).url),
                  )
                }
              >
                Test checkout · ₹{v.price}
              </button>
            )
          )}
        </div>
      )}
      <div
        className="card stack document"
        ref={box}
        onPointerUp={() =>
          selectionSet(
            window.getSelection()?.toString().trim().slice(0, 500) || "",
          )
        }
        style={{ fontSize: scale * 1.1 + "rem" }}
      >
        {error && <p role="alert">{error}</p>}
        {image && (
          <div className="overflow">
            <img
              src={image}
              alt={v.alt || v.title}
              style={{ maxWidth: "none", width: scale * 100 + "%" }}
            />
          </div>
        )}
        {v.file && !pdf && !image && !error && <Load />}
        {pdf && (
          <>
            <div className="overflow">
              <canvas
                ref={canvas}
                style={{ width: scale * 100 + "%", maxWidth: "none" }}
              />
            </div>
            {texts[current - 1] && (
              <details>
                <summary>Selectable page text</summary>
                <Article body={texts[current - 1]} marks={marks} />
              </details>
            )}
          </>
        )}
        {v.diagram && <Media file={v.diagram} resource={id} alt={v.alt} />}
        <Article body={pages[current - 1]} marks={[...marks, query]} />
      </div>
      <div className="between">
        <button
          disabled={current <= 1}
          onClick={() => persist({ page: current - 1 })}
        >
          Previous
        </button>
        <select
          aria-label="Page"
          value={current}
          onChange={(e) => persist({ page: +e.target.value })}
        >
          {Array.from({ length: count }, (_, i) => (
            <option value={i + 1} key={i}>
              Page {i + 1} of {count}
            </option>
          ))}
        </select>
        <button
          disabled={current >= count}
          onClick={() => persist({ page: current + 1 })}
        >
          Next
        </button>
      </div>
      {marks.map((s, i) => (
        <div className="between card" key={i}>
          <span>“{s}”</span>
          <button
            onClick={() =>
              persist({
                highlights: state.highlights.filter(
                  (h) => h.page !== current || h.text !== s,
                ),
              })
            }
          >
            Remove
          </button>
        </div>
      ))}
      <div className="row">
        {origin?.finished && (
          <Link className="btn" to={"/attempt/" + origin.id}>
            Back to results
          </Link>
        )}
        {(origin || candidate) && (
          <Link
            className="btn primary"
            to={
              "/test/" +
              (origin?.resource || candidate.id) +
              (topic ? "?topic=" + encodeURIComponent(topic) : "")
            }
          >
            Practise this topic
          </Link>
        )}
        {v.download && v.file && !v.preview && (
          <Media file={v.file} resource={id} download label="Download" />
        )}
        <Link to="/dashboard">Dashboard</Link>
      </div>
    </section>
  );
}
function Task({ task: v }) {
  const { me, guard, go, id } = useApp();
  return (
    <section className="stack narrow">
      <div className="over">
        {v.category} · {v.papers.join(" / ")}
      </div>
      <h1>{v.title}</h1>
      <p>
        {v.marks} marks · {v.words} words · {v.durationSeconds / 60} minutes
      </p>
      <div className="card stack">
        <Article body={v.body} />
        <Choices task={v} />
        <p className="pre">{v.instructions}</p>
        <p className="pre">{v.sections}</p>
        <h3>Assessment rubric</h3>
        <p className="pre">{v.rubric}</p>
        {me ? (
          <button
            className="primary"
            onClick={() =>
              guard(async () =>
                go("/write/" + (await api("writing", { id })).id),
              )
            }
          >
            Start or continue writing
          </button>
        ) : (
          <SignIn />
        )}
        {v.note && <Link to={"/read/" + v.note}>Related reading</Link>}
      </div>
    </section>
  );
}
function Writing({ s }) {
  const { id, guard, notify, go } = useApp(),
    t = s.task;
  const [content, C] = useState(s.content),
    [file, F] = useState(s.file),
    [status, S] = useState("Saved"),
    [left, L] = useState(Math.ceil((s.deadline - Date.now()) / 1000)),
    [busy, B] = useState(false);
  const grouped = !!t.groups?.length,
    words = (
      grouped && content
        ? Object.values(JSON.parse(content)).join(" ")
        : content
    )
      .trim()
      .split(/\s+/)
      .filter(Boolean).length,
    draft = s.state === "Draft",
    chain = useRef(Promise.resolve());
  function save(submit = false) {
    S("Saving…");
    if (submit) B(true);
    chain.current = chain.current
      .then(() => api("write", { id, content, file, submit }))
      .then((r) => {
        S("Saved");
        if (r.state === "Pending") location.reload();
      })
      .catch((e) => {
        B(false);
        S("Unsynced");
        notify(e.message);
      });
  }
  useEffect(() => {
    if (!draft) return;
    const int = setInterval(
      () => L(Math.ceil((s.deadline - Date.now()) / 1000)),
      1000,
    );
    return () => clearInterval(int);
  }, []);
  useEffect(() => {
    if (
      draft &&
      !busy &&
      (content !== s.content || file !== s.file || status === "Unsynced")
    ) {
      S("Unsynced");
      const timer = setTimeout(() => save(), 700);
      return () => clearTimeout(timer);
    }
  }, [content, file, busy]);
  useEffect(() => {
    if (draft && left <= 0 && (content || file) && !busy) save(true);
  }, [left]);
  return (
    <section className="stack narrow">
      <div className="between">
        <Link to="/dashboard">Dashboard</Link>
        <strong>
          {draft
            ? clock(left) + " · " + status
            : s.state + " · " + (s.assignee || "Awaiting assignment")}
        </strong>
      </div>
      <h2>{t.title}</h2>
      <Article body={t.body} />
      <p className="pre">{t.instructions}</p>
      <p className="pre">{t.sections}</p>
      <p>
        {t.marks} marks · {words} / {t.words} words
      </p>
      {draft ? (
        <>
          {grouped ? (
            <Choices
              task={t}
              content={content}
              on={busy || left <= 0 ? null : C}
            />
          ) : (
            <textarea
              className="editor"
              aria-label="Your answer"
              placeholder="Write your response here…"
              value={content}
              disabled={busy || left <= 0}
              onChange={(e) => C(e.target.value)}
            />
          )}
          <div className="row">
            <Upload
              purpose="answer"
              label={
                file
                  ? "Replace handwritten file"
                  : "Upload handwritten PDF or photo"
              }
              onDone={(o) => F(o.id)}
            />
            {file && <Media file={file} />}
            <button onClick={() => save()} disabled={busy}>
              Save draft
            </button>
            <button
              className="primary"
              onClick={() => save(true)}
              disabled={busy || (!content.trim() && !file)}
            >
              Submit answer
            </button>
          </div>
          {left <= 0 && !s.content && !s.file && (
            <button
              onClick={() =>
                guard(async () =>
                  go(
                    "/write/" +
                      (await api("writing", { id: s.resource, restart: true }))
                        .id,
                  ),
                )
              }
            >
              Start again
            </button>
          )}
        </>
      ) : (
        <div className="card stack">
          {grouped ? (
            <Choices task={t} content={content} />
          ) : (
            <div className="pre">{content}</div>
          )}
          {file && <Media file={file} submission={id} />}
        </div>
      )}
      <h3>Rubric</h3>
      <p className="pre">{t.rubric}</p>
      {s.grade && (
        <div className="card stack">
          <h3>
            {s.grade.marks} / {t.marks} · Evaluator feedback
          </h3>
          <div className="pre">{s.grade.comments}</div>
          {s.grade.file && (
            <Media
              file={s.grade.file}
              submission={id}
              label="Annotated feedback"
            />
          )}
          <button
            onClick={() =>
              guard(async () =>
                go(
                  "/write/" +
                    (await api("writing", { id: s.resource, resubmit: true }))
                      .id,
                ),
              )
            }
          >
            Resubmit a new version
          </button>
        </div>
      )}
      {t.model && (
        <>
          <h3>Model answer</h3>
          <Article body={t.model} />
        </>
      )}
      {s.previous && (
        <Link to={"/write/" + s.previous}>Previous submission</Link>
      )}
    </section>
  );
}
function Dashboard() {
  const {
    me,
    items,
    attempts,
    submissions,
    saved,
    guard,
    guestProgress,
    receipts,
    refresh,
    notify,
  } = useApp();
  const [name, N] = useState(me?.name || ""),
    [plan, R] = useState(saved.planner || []),
    [task, U] = useState(""),
    [date, D] = useState("");
  const set = (p) => {
    R(p);
    guard(() => api("remember", { id: "planner", value: p }));
  };
  const title = (id) =>
      items.find((x) => x.id === id)?.title || "Archived material",
    recent = attempts.filter((a) => a.finished),
    units = {};
  for (const a of recent)
    for (const [unit, u] of Object.entries(a.score.units)) {
      units[unit] ??= { correct: 0, count: 0 };
      units[unit].count += u.count;
      units[unit].correct += u.correct;
    }
  return (
    <section className="stack">
      <div className="between">
        <h1>{me ? me.name + "’s dashboard" : "Your study dashboard"}</h1>
        {me ? (
          <div className="row">
            {me.role !== "student" && (
              <Link className="btn primary" to="/admin">
                Admin panel
              </Link>
            )}
            <a target="_top" href="/signout-with-chatgpt?return_to=/">
              Sign out
            </a>
          </div>
        ) : (
          <SignIn />
        )}
      </div>
      {guestProgress && (
        <button
          className="primary"
          onClick={() =>
            guard(async () => {
              await api("claim");
              refresh();
            })
          }
        >
          Save guest progress to my account
        </button>
      )}
      <h2>Continue studying</h2>
      <div className="row">
        {attempts
          .filter((a) => !a.finished)
          .map((a) => (
            <Link className="btn primary" to={"/attempt/" + a.id} key={a.id}>
              Resume {a.mode} · {title(a.resource)}
            </Link>
          ))}
        {items
          .filter((x) => saved["note:" + x.id])
          .map((x) => (
            <Link key={x.id} className="btn" to={href(x)}>
              {x.title} · p. {saved["note:" + x.id].page}
            </Link>
          ))}
        <Link className="btn" to="/mocks">
          Browse tests
        </Link>
      </div>
      <div className="grid">
        <div className="card stack">
          <h3>Recent scores</h3>
          {!recent.length && <p>Complete a test to see your scores.</p>}
          {recent.map((a) => (
            <Link to={"/attempt/" + a.id} key={a.id}>
              {title(a.resource)} · {a.score.marks}/{a.score.total} ·{" "}
              {dateIST(a.finished)}
            </Link>
          ))}
        </div>
        <div className="card stack">
          <h3>Unit progress</h3>
          {!recent.length && <p>Units that need revision will appear here.</p>}
          {Object.entries(units).map(([u, n]) => (
            <div key={u}>
              {u} · {n.correct}/{n.count}{" "}
              {n.correct / n.count < 0.7 && (
                <Link
                  to={"/topic?q=" + encodeURIComponent(u.split(" · ").pop())}
                >
                  Review topic
                </Link>
              )}
            </div>
          ))}
        </div>
        <div className="card stack">
          <h3>Revision planner</h3>
          <input
            aria-label="Revision task"
            value={task}
            placeholder="Topic to revise"
            onChange={(e) => U(e.target.value)}
          />
          <input
            type="date"
            aria-label="Revision date"
            value={date}
            onChange={(e) => D(e.target.value)}
          />
          <button
            onClick={() => {
              set([...plan, { date, task }]);
              U("");
            }}
            disabled={!task || !date}
          >
            Add to plan
          </button>
          {plan.map((p, i) => (
            <label key={i}>
              <input
                type="checkbox"
                checked={!!p.done}
                onChange={() =>
                  set(
                    plan.map((x, j) => (i === j ? { ...x, done: !x.done } : x)),
                  )
                }
              />{" "}
              {p.date} · {p.task}
            </label>
          ))}
        </div>
        <div className="card stack">
          <h3>Mistake notebook</h3>
          {!recent.some((a) => a.score.wrong + a.score.skipped) && (
            <p>Wrong and skipped questions will appear here.</p>
          )}
          {recent
            .filter((a) => a.score.wrong + a.score.skipped)
            .map((a) => (
              <Link key={a.id} to={"/attempt/" + a.id}>
                {title(a.resource)} · {a.score.wrong} wrong, {a.score.skipped}{" "}
                skipped
              </Link>
            ))}
        </div>
      </div>
      <h2>Saved notes</h2>
      <Tiles
        items={items.filter((x) => saved["note:" + x.id]?.book)}
        empty="Use Save note while reading to bookmark it here."
      />
      <h2>UPSC answer writing</h2>
      <div className="grid">
        {["Draft", "Pending", "Graded"].map((k) => (
          <div className="card stack" key={k}>
            <h3>{k}</h3>
            {!submissions.some((s) => s.state === k) && (
              <p>No answers here yet.</p>
            )}
            {submissions
              .filter((s) => s.state === k)
              .map((s) => (
                <Link key={s.id} to={"/write/" + s.id}>
                  {title(s.resource)} · {dateIST(s.modified)}
                </Link>
              ))}
          </div>
        ))}
      </div>
      {receipts.map((r) => (
        <p key={r.id}>
          Test receipt {r.id} · ₹{r.amount / 100} · {r.state} · Valid until{" "}
          {dateIST(r.expires)}
        </p>
      ))}
      {me && (
        <div className="card stack">
          <h3>Profile</h3>
          <p>{me.email}</p>
          <label>
            Display name
            <input value={name} onChange={(e) => N(e.target.value)} />
          </label>
          <button
            onClick={() =>
              guard(async () => {
                await api("profile", { name });
                notify("Profile saved");
                refresh();
              })
            }
          >
            Save profile
          </button>
        </div>
      )}
    </section>
  );
}
