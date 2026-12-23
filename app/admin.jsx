"use client";
import React, { useState, useRef, useEffect } from "react";
import {
  api,
  Link,
  Upload,
  Load,
  Select,
  useLoad,
  Media,
  Sheet,
  useApp,
  SignIn,
  saveAs,
  href,
} from "./shared";
import { Choices, SectionEditor } from "./sections";
import { Question } from "./exam";
import { Article } from "./markup";
import {
  base,
  blankQ,
  validateRows,
  ABC,
  qTypes,
  total,
  dateIST,
} from "../lib/defaults.mjs";
import { cols, mapped, parseFile, docText } from "../lib/imports.mjs";
import {
  FilePlus2,
  UploadCloud,
  BookPlus,
  PenLine,
  Users,
  Archive,
  History,
  Eye,
  Check,
  Plus,
  Database,
} from "lucide-react";
function Field({ label, value, on, type = "text", options, hint, rows = 4 }) {
  return (
    <label>
      {label}
      {options ? (
        <Select values={options} set={on} label={label} value={value} />
      ) : type === "area" ? (
        <textarea
          rows={rows}
          value={value || ""}
          onChange={(e) => on(e.target.value)}
        />
      ) : (
        <input
          type={type}
          value={value ?? ""}
          onChange={(e) =>
            on(
              type === "number"
                ? e.target.value === ""
                  ? ""
                  : Number(e.target.value)
                : e.target.value,
            )
          }
        />
      )}
      {hint && <small>{hint}</small>}
    </label>
  );
}
const form = (data, set) => (key, label, type, options, hint) => (
  <Field
    key={key}
    value={data[key]}
    label={label}
    type={type}
    options={options}
    hint={hint}
    on={(v) => set({ ...data, [key]: v })}
  />
);
const time = (t) =>
  t ? new Date(+t + 19800000).toISOString().slice(0, 16) : "";
const stamp = (v) => (v ? Date.parse(v + ":00+05:30") : 0);
const times = (v, set) => (key, label) => (
  <Field
    label={label + " · IST"}
    type="datetime-local"
    value={time(v[key])}
    on={(s) => set({ ...v, [key]: stamp(s) })}
  />
);
function Attach({ v, set, field, label, image = false }) {
  return (
    <div className="row">
      <Upload
        label={(v[field] ? "Replace " : "Upload ") + label}
        accept={
          image
            ? "image/jpeg,image/png,image/webp"
            : field === "file"
              ? undefined
              : "application/pdf"
        }
        onDone={(a) => set({ ...v, [field]: a.id })}
      />
      {v[field] && (
        <>
          <span className="over">Attached</span>
          <button onClick={() => set({ ...v, [field]: null })}>Remove</button>
        </>
      )}
    </div>
  );
}
export default function Admin() {
  const { me } = useApp();
  if (!me)
    return (
      <section className="stack narrow">
        <h1>Academy administration</h1>
        <p>Sign in with the verified academy account to continue.</p>
        <SignIn />
      </section>
    );
  if (me.role === "student")
    return (
      <div className="stack">
        <h2>Staff access required</h2>
        <p>
          Your account has student access. The owner can assign staff roles.
        </p>
        <Link to="/dashboard">Return to study</Link>
      </div>
    );
  if (me.role === "evaluator") return <Queue />;
  return <Panel owner={me.role === "owner"} />;
}
function Panel({ owner }) {
  const {query} = useApp();
  const [tab, T] = useState(query.get("tab") || "Materials"),
    [tick, R] = useState(0),
    [edit, E] = useState(null),
    [data, , err] = useLoad("admin", {}, tick),
    [search, Q] = useState(""),
    [chosen, H] = useState([]),
    [date, D] = useState(""),
    [history, V] = useState(null);
  const { guard, notify, refresh, settings } = useApp();
  const switchTo = (t) => {
    T(t);
    E(null);
    Q("");
    H([]);
    window.scrollTo(0, 0);
  };
  const reload = () => {
    R(tick + 1);
    refresh();
    H([]);
  };
  const mutate = (op, args) =>
    guard(async () => {
      await api(op, args);
      reload();
      notify("Changes saved");
    });
  const open = (value, id, version, imported = false) => {
    E({ value, id, version, imported });
    T("Editor");
    window.scrollTo(0, 0);
  };
  if (!data) return <Load error={err} />;
  const { resources, people, events, orders, inbox } = data;
  const tabs = [
    "Materials",
    "Import questions",
    "Upload notes",
    "Question bank",
    "Inbox",
    ...(owner
      ? [
          "UPSC reviews",
          "Accounts",
          "Site settings",
          "Analytics",
          "Activity",
          "Payments",
          "Backups",
        ]
      : []),
  ];
  const status = (state, ids = chosen) =>
    mutate("status", { state, ids, due: stamp(date) });
  const filter = resources.filter(x => !query.get("filter") || (query.get("filter") === "pyq" ? !!x.data.year : x.kind === query.get("filter"))).filter((x) =>
    (
      x.data.title +
      " " +
      x.data.papers +
      " " +
      x.data.series +
      " " +
      x.kind +
      " " +
      x.state +
      " " +
      x.data.topics +
      " " +
      (x.data.year || "")
    )
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const bank = resources
    .filter((r) => r.kind === "mock" && r.state !== "archived")
    .flatMap((r) => r.data.questions);
  return (
    <div className="admin">
      <aside>
        <h3>Academy desk</h3>
        {owner && <Link className="btn" to="/owner">Owner Dashboard</Link>}
        {tabs.map((t) => (
          <button
            key={t}
            className={t === tab ? "primary" : ""}
            onClick={() => switchTo(t)}
          >
            {t}
            {t === "Inbox"
              ? " (" + inbox.filter((x) => !x.resolved).length + ")"
              : ""}
          </button>
        ))}
      </aside>
      <div className="stack">
        <div className="between">
          <h2>{tab}</h2>
          <Link to="/dashboard">Dashboard</Link>
        </div>
        {tab === "Materials" && (
          <>
            <div className="row">
              <button className="primary" onClick={() => open(base("mock"))}>
                <FilePlus2 />
                Create mock
              </button>
              <button onClick={() => switchTo("Import questions")}>
                <UploadCloud />
                Import questions
              </button>
              <button onClick={() => switchTo("Upload notes")}>
                <BookPlus />
                Upload notes
              </button>
              <button onClick={() => open(base("writing"))}>UPSC task</button>
            </div>
            <input
              type="search"
              value={search}
              onChange={(e) => Q(e.target.value)}
              placeholder="Find by title, series, topic, exam, year or status"
              aria-label="Search resources"
            />
            {chosen.length > 0 && (
              <div className="card stack">
                <div className="row">
                  {chosen.length} selected
                  <button onClick={() => status("published")}>Publish</button>
                  <button onClick={() => status("draft")}>Unpublish</button>
                  <button onClick={() => status("archived")}>Archive</button>
                </div>
                <div className="row">
                  <Field
                    type="datetime-local"
                    label="Schedule in IST"
                    value={date}
                    on={D}
                  />
                  <button onClick={() => status("scheduled")}>Schedule</button>
                </div>
              </div>
            )}
            {!filter.length && <p>No matching materials.</p>}
            {filter.map((x) => (
              <div className="card stack" key={x.id}>
                <div className="between">
                  <label>
                    <input
                      type="checkbox"
                      checked={chosen.includes(x.id)}
                      onChange={() =>
                        H(
                          chosen.includes(x.id)
                            ? chosen.filter((k) => k !== x.id)
                            : [...chosen, x.id],
                        )
                      }
                    />{" "}
                    {x.data.title}
                  </label>
                  <span className="over">
                    {x.state} · v{x.current}
                  </span>
                </div>
                <div className="meta">
                  {x.kind} · {x.data.papers.join(" / ")}{" "}
                  {x.state === "scheduled" && dateIST(x.due)}{" "}
                  {x.kind === "mock" &&
                    " · " +
                      x.data.questions.length +
                      " questions · " +
                      total(x.data) +
                      " marks"}
                </div>
                <div className="row">
                  <button onClick={() => open(x.data, x.id, x.current)}>
                    Edit & preview
                  </button>
                  <button
                    onClick={() =>
                      status(
                        x.state === "published" || x.state === "archived"
                          ? "draft"
                          : "published",
                        [x.id],
                      )
                    }
                  >
                    {x.state === "published"
                      ? "Unpublish"
                      : x.state === "archived"
                        ? "Restore"
                        : "Publish"}
                  </button>
                  <button
                    onClick={() =>
                      open({
                        ...x.data,
                        title: x.data.title + " (copy)",
                        sample: false,
                      })
                    }
                  >
                    Duplicate
                  </button>
                  <button
                    onClick={() =>
                      guard(async () =>
                        V({ x, rows: await api("history", { id: x.id }) }),
                      )
                    }
                  >
                    Versions
                  </button>
                  <button onClick={() => saveAs(x.id + ".json", x.data)}>
                    JSON
                  </button>
                </div>
              </div>
            ))}
            {history && (
              <Sheet title="Version history" close={() => V(null)}>
                {history.rows.map((v) => (
                  <button
                    key={v.version}
                    onClick={() => {
                      open(JSON.parse(v.data), history.x.id, history.x.current);
                      V(null);
                    }}
                  >
                    Review v{v.version} · {dateIST(v.created)}
                  </button>
                ))}
              </Sheet>
            )}
          </>
        )}
        {tab === "Editor" && (
          <Builder
            {...edit}
            resources={resources}
            bank={bank}
            close={() => switchTo("Materials")}
            saved={() => {
              switchTo("Materials");
              reload();
            }}
          />
        )}
        {["Import questions", "Upload notes"].includes(tab) && (
          <Importer
            notes={tab === "Upload notes"}
            open={open}
            done={() => {
              switchTo("Materials");
              reload();
            }}
          />
        )}
        {tab === "Question bank" && (
          <Bank
            bank={bank}
            onDone={(questions) => open({ ...base("mock"), questions })}
          />
        )}
        {tab === "UPSC reviews" && <Queue />}
        {tab === "Inbox" && (
          <>
            {!inbox.length && <p>No messages or corrections yet.</p>}
            {inbox.map((x) => (
              <div key={x.id} className="card stack">
                <strong>
                  {x.kind} · {dateIST(x.created)} · {x.context}
                </strong>
                <div className="pre">{x.message}</div>
                <button
                  onClick={() =>
                    mutate("resolve", { id: x.id, resolved: !x.resolved })
                  }
                >
                  {x.resolved ? "Reopen" : "Resolve"}
                </button>
              </div>
            ))}
          </>
        )}
        {tab === "Accounts" &&
          people.map((x) => (
            <div key={x.id} className="card between">
              <span>
                {x.name} · {x.email}
              </span>
              {x.role === "owner" ? (
                <strong>Owner</strong>
              ) : (
                <div className="row">
                  <Select
                    label="Role"
                    values={["student", "editor", "evaluator"]}
                    value={x.role}
                    set={(role) => mutate("role", { ...x, role })}
                  />
                  <button
                    onClick={() => mutate("role", { ...x, active: !x.active })}
                  >
                    {x.active ? "Suspend" : "Enable"}
                  </button>
                </div>
              )}
            </div>
          ))}
        {tab === "Site settings" && (
          <Settings
            original={settings}
            save={(value) => mutate("settings", { value })}
          />
        )}
        {tab === "Analytics" && (
          <Analytics
            resources={resources}
            unresolved={inbox.filter((x) => !x.resolved).length}
          />
        )}
        {tab === "Backups" && <Backup />}
        {tab === "Activity" &&
          events.map((x) => (
            <div className="card" key={x.id}>
              {dateIST(x.created)} · {x.action} · {x.target} ·{" "}
              {people.find((p) => p.id === x.uid)?.name || "Guest"}
            </div>
          ))}
        {tab === "Payments" && (
          <>
            <p>
              Only test checkout is supported. Purchase controls stay hidden
              until all test credentials are configured.
            </p>
            {orders.map((x) => (
              <div className="card row" key={x.id}>
                {x.id} · ₹{x.amount / 100} · {x.state} · {dateIST(x.expires)}
                {x.state === "paid" && (
                  <button onClick={() => mutate("refund", x)}>
                    Refund test order
                  </button>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
function Bank({ bank, onDone }) {
  const [search, Q] = useState(""),
    [list, L] = useState([]);
  return (
    <div className="stack">
      <input
        value={search}
        placeholder="Find questions by topic, text, unit or type"
        aria-label="Search questions"
        onChange={(e) => Q(e.target.value)}
      />
      <button
        disabled={!list.length}
        className="primary"
        onClick={() =>
          onDone(
            bank
              .filter((q, i) => list.includes(i))
              .map((q) => ({ ...q, id: crypto.randomUUID() })),
          )
        }
      >
        Use {list.length} questions
      </button>
      {bank.map(
        (q, i) =>
          (q.stem + q.topic + q.type + q.unit)
            .toLowerCase()
            .includes(search.toLowerCase()) && (
            <label className="card" key={i}>
              <input
                type="checkbox"
                checked={list.includes(i)}
                onChange={() =>
                  L(
                    list.includes(i)
                      ? list.filter((j) => j !== i)
                      : [...list, i],
                  )
                }
              />{" "}
              {q.topic} · {q.stem}
            </label>
          ),
      )}
    </div>
  );
}
function Settings({ original, save }) {
  const [v, S] = useState(original),
    f = form(v, S);
  return (
    <div className="stack card">
      <div className="fields">
        {f("brand", "Name")}
        {f("subbrand", "Subtitle")}
      </div>
      {f("title", "Homepage headline", "area")}
      {f("subtitle", "Introduction", "area")}
      {f("menu", "Menu · one label|path per line", "area")}
      {f(
        "sections",
        "Home sections in display order",
        null,
        null,
        "Pathways, Recent, Daily, Syllabus, FAQs",
      )}
      {f("announcement", "Announcement")}
      {f("faq", "FAQs · question|answer per line", "area")}
      {f("footer", "Footer and disclaimer", "area")}
      <h3>Exam → paper → unit → topics</h3>
      <p>
        Use one line per unit. Separate the unit and topic list with | and
        topics with commas.
      </p>
      {v.papers.map((p, i) => (
        <details key={i}>
          <summary>{p}</summary>
          <Field
            value={p}
            label="Exam · paper"
            on={(s) =>
              S({ ...v, papers: v.papers.map((a, j) => (i === j ? s : a)) })
            }
          />
          <Field
            rows={10}
            type="area"
            label="Study units and topics"
            value={v.syllabus[i].join("\n")}
            on={(s) =>
              S({
                ...v,
                syllabus: v.syllabus.map((a, j) =>
                  i === j ? s.split("\n") : a,
                ),
              })
            }
          />
        </details>
      ))}
      <button
        onClick={() =>
          S({
            ...v,
            papers: [...v.papers, "New exam · Paper"],
            syllabus: [...v.syllabus, ["Unit | Topic"]],
          })
        }
      >
        Add paper
      </button>
      <button className="primary" onClick={() => save(v)}>
        Save site settings
      </button>
    </div>
  );
}
function Analytics({ resources, unresolved }) {
  const [range, S] = useState({}),
    [v, , err] = useLoad("analytics", range),
    f = times(range, S);
  return (
    <>
      <div className="fields">
        {f("from", "From")}
        {f("to", "To")}
      </div>
      {v ? (
        <div className="stack">
          <div className="metrics">
            {Object.entries({
              learners: v.students,
              starts: v.starts,
              completions: v.completed,
              average: v.average === null ? "—" : v.average + "%",
              unresolved,
            }).map(([k, x]) => (
              <span key={k}>
                {k}
                <b>{x}</b>
              </span>
            ))}
          </div>
          <h3>Most missed</h3>
          {v.missed.map(([q, n]) => (
            <p key={q}>
              {n} · {q}
            </p>
          ))}
          <h3>Most read</h3>
          {v.reads.map((x) => (
            <p key={x.target}>
              {x.n} · {resources.find((r) => r.id === x.target)?.data.title}
            </p>
          ))}
          <button
            onClick={() => saveAs("usage.json", { ...v, range, unresolved })}
          >
            Export report
          </button>
        </div>
      ) : (
        <Load error={err} />
      )}
    </>
  );
}
function Queue() {
  const { me, guard, notify } = useApp(),
    [rev, R] = useState(0),
    [data, , err] = useLoad("queue", {}, rev),
    [grade, G] = useState(null);
  if (!data) return <Load error={err} />;
  return (
    <div className="stack">
      <h2>Evaluation queue</h2>
      {!data.queue.length && (
        <p>No submitted answers awaiting your attention.</p>
      )}
      {data.queue.map((s) => (
        <div className="card stack" key={s.id}>
          <div className="over">
            {s.state} · {dateIST(s.modified)}
          </div>
          <h3>{s.name}</h3>
          {s.state === "Pending" && me.role === "owner" && (
            <select
              value={s.evaluator || ""}
              aria-label="Assign evaluator"
              onChange={(e) => {
                const person = e.target.value;
                guard(async () => {
                  await api("assign", { id: s.id, person });
                  R(rev + 1);
                });
              }}
            >
              <option value="" disabled>
                Assign evaluator
              </option>
              {data.evaluators
                .filter((x) => x.id !== s.uid)
                .map((x) => (
                  <option value={x.id} key={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
          )}
          <button
            onClick={() =>
              guard(async () => G({ s: await api("submission", { id: s.id }) }))
            }
          >
            Review answer
          </button>
        </div>
      ))}
      {grade && (
        <Sheet title={grade.s.task.title} close={() => G(null)}>
          <div className="pre">{grade.s.task.body}</div>
          <strong>Rubric</strong>
          <p className="pre">{grade.s.task.rubric}</p>
          {grade.s.task.groups?.length ? (
            <Choices task={grade.s.task} content={grade.s.content} />
          ) : (
            <div className="pre">{grade.s.content}</div>
          )}
          {grade.s.file && (
            <Media file={grade.s.file} submission={grade.s.id} />
          )}
          {grade.s.grade ? (
            <p>
              {grade.s.grade.marks} · {grade.s.grade.comments}
            </p>
          ) : (
            <>
              {form(grade, G)(
                "marks",
                "Marks out of " + grade.s.task.marks,
                "number",
              )}
              {form(grade, G)("comments", "Comments", "area")}
              <Upload
                purpose="feedback"
                label={
                  grade.file ? "Replace annotation" : "Annotated PDF or image"
                }
                onDone={(o) => G({ ...grade, file: o.id })}
              />
              <button
                className="primary"
                onClick={() =>
                  guard(async () => {
                    await api("grade", {
                      id: grade.s.id,
                      comments: grade.comments,
                      marks: grade.marks,
                      file: grade.file,
                    });
                    G(null);
                    R(rev + 1);
                    notify("Feedback returned");
                  })
                }
              >
                Return feedback
              </button>
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
function Importer({ notes, open, done }) {
  const { guard, notify } = useApp(),
    [rows, R] = useState(null),
    [map, M] = useState({}),
    [quizzes, Q] = useState([]),
    [fileName, N] = useState(""),
    [busy, B] = useState(false),
    [error, E] = useState("");
  async function read(list) {
    B(true);
    R(null);
    Q([]);
    E("");
    const drafts = [];
    try {
      for (const file of list) {
        if (file.size > 12582912)
          throw Error("Maximum size is 12 MB per file.");
        const name = file.name.replace(/\.[^.]+$/, "");
        N(name);
        if (notes) {
          const v = { ...base("note"), title: name };
          if (/\.docx$/i.test(file.name))
            v.body = docText(new Uint8Array(await file.arrayBuffer()));
          else
            v.file = (
              await api(
                "upload&purpose=material&name=" + encodeURIComponent(file.name),
                {},
                file,
              )
            ).id;
          drafts.push(v);
        } else {
          const x = parseFile(
            file.name,
            new Uint8Array(await file.arrayBuffer()),
          );
          if (x.rows) {
            if (x.rows.length < 2 || x.rows.length > 501)
              throw Error("Use a header and 1–500 questions.");
            R(x.rows);
            M(
              Object.fromEntries(
                cols.map((k) => [
                  k,
                  x.rows[0].findIndex(
                    (s) => String(s).trim().toLowerCase() === k.toLowerCase(),
                  ),
                ]),
              ),
            );
          } else drafts.push(...x.quizzes);
        }
      }
      Q(drafts);
    } catch (e) {
      E(e.message + " Check the file or use a template below.");
    } finally {
      B(false);
    }
  }
  return (
    <div className="stack">
      <div className="card stack">
        <h3>
          {notes ? "Upload notes in batches" : "Import to a private draft"}
        </h3>
        <p>
          {notes
            ? "PDF, PNG, JPEG, WebP or DOCX. Converted paragraphs need review. Check tables and diagrams before publication."
            : "CSV, XLSX, JSON, Mock 15/16 HTML or ZIP. Use A–D in spreadsheets and 0–3 in quiz JSON. ZIPs may include supporting text and research JSON. Only quiz HTML is parsed."}{" "}
          Up to 12 MB.
        </p>
        <input
          type="file"
          aria-label="Choose import"
          disabled={busy}
          multiple={notes}
          accept={
            notes
              ? ".pdf,.docx,.png,.jpg,.jpeg,.webp"
              : ".csv,.xlsx,.json,.html,.htm,.zip"
          }
          onChange={(e) => {
            read([...e.target.files]);
            e.target.value = "";
          }}
        />
        {busy && <p>Checking file…</p>}
        {error && (
          <p className="bad" role="alert">
            {error}
          </p>
        )}
        {notes ? (
          <button onClick={() => open(base("note"))}>Write a note</button>
        ) : (
          <div className="row">
            {["csv", "xlsx", "json"].map((ext) => (
              <a key={ext} download href={"/questions." + ext}>
                Template · {ext.toUpperCase()}
              </a>
            ))}
          </div>
        )}
      </div>
      {rows && (
        <div className="stack card">
          <h3>Map spreadsheet columns</h3>
          <div className="fields">
            {cols.map((k) => (
              <label key={k}>
                {k}
                <select
                  value={map[k]}
                  onChange={(e) => M({ ...map, [k]: +e.target.value })}
                >
                  <option value={-1}>Unmapped</option>
                  {rows[0].map((c, i) => (
                    <option key={i} value={i}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <button
            onClick={() => {
              Q([
                {
                  ...base("mock"),
                  title: fileName,
                  questions: mapped(rows, map),
                },
              ]);
              R(null);
            }}
          >
            Preview {rows.length - 1} questions
          </button>
        </div>
      )}
      {quizzes.map((v, i) => (
        <div className="card stack" key={i}>
          <h3>{v.title}</h3>
          {notes ? (
            <>
              <Article body={v.body.slice(0, 450)} />
              {v.file && <Media file={v.file} />}
            </>
          ) : (
            <Key v={v} />
          )}
          <button onClick={() => open(v, null, null, true)}>
            Review & correct
          </button>
        </div>
      ))}
      {quizzes.length > 0 && (
        <button
          disabled={
            busy ||
            quizzes.some((v) => validateRows(v.questions, v).flat().length)
          }
          className="primary"
          onClick={() => {
            B(true);
            guard(async () => {
              for (const v of quizzes) {
                await api("store", { value: v, imported: !notes });
                Q((old) => old.filter((x) => x !== v));
              }
              done();
              notify("Saved as private drafts");
            }).finally(() => B(false));
          }}
        >
          Save {quizzes.length} private draft{quizzes.length > 1 ? "s" : ""}
        </button>
      )}
    </div>
  );
}
function Key({ v, select }) {
  const issues = validateRows(v.questions, v),
    errs = issues.flatMap((e, i) =>
      e.length ? ["Row " + (i + 1) + " · " + e.join(", ")] : [],
    );
  return (
    <div className="stack">
      <div>
        {v.questions.length} questions ·{" "}
        {v.questions.filter((x) => x.passage).length} passage items ·{" "}
        {v.durationSeconds} seconds · {total(v)} marks
      </div>
      {errs.length > 0 && (
        <div className="stack bad">
          {errs.map((e, i) => (
            <p className="bad" key={i}>
              {e}
            </p>
          ))}
          <button
            onClick={() =>
              saveAs("import-errors.txt", errs.join("\n"), "text/plain")
            }
          >
            Download errors
          </button>
        </div>
      )}
      <h4>Private answer key</h4>
      <div className="row key">
        {v.questions.map((q, i) =>
          select ? (
            <button
              className={issues[i].length ? "wrong" : ""}
              onClick={() => select(i)}
              key={i}
            >
              {i + 1} · {ABC[q.answer] || "?"}
            </button>
          ) : (
            <span className={issues[i].length ? "bad" : ""} key={i}>
              {i + 1} · {ABC[q.answer] || "?"}
            </span>
          ),
        )}
      </div>
    </div>
  );
}
function NoteLink({ v, set, resources }) {
  return (
    <div className="fields">
      <label>
        Revision note
        <select
          value={v.note || ""}
          onChange={(e) => set({ ...v, note: e.target.value })}
        >
          <option value="">No linked note</option>
          {resources
            .filter((r) => r.kind === "note")
            .map((r) => (
              <option key={r.id} value={r.id}>
                {r.data.title}
              </option>
            ))}
        </select>
      </label>
      {form(v, set)("page", "Page number", "number")}
    </div>
  );
}
function Questions({ v, set, bank, resources }) {
  const [i, I] = useState(0),
    [pick, P] = useState(false),
    [tableErr, TE] = useState(""),
    q = v.questions[i],
    ref = useRef();
  const update = (question) =>
    set({
      ...v,
      questions: v.questions.map((x, j) => (j === i ? question : x)),
    });
  const f = form(q, update),
    add = (qs) => {
      I(v.questions.length);
      set({ ...v, questions: [...v.questions, ...qs] });
      P(false);
    };
  function select(n) {
    I(n);
    ref.current?.scrollIntoView({ block: "start" });
  }
  return (
    <div className="stack">
      <div className="between">
        <h3>Questions</h3>
        <div className="row">
          <button onClick={() => P(true)}>From bank</button>
          <button onClick={() => add([blankQ()])}>Add question</button>
        </div>
      </div>
      {pick && (
        <Sheet title="Question bank" close={() => P(false)}>
          <Bank bank={bank} onDone={add} />
        </Sheet>
      )}
      <Key v={v} select={select} />
      <div ref={ref} />
      {q && (
        <div className="card stack" key={i}>
          <div className="between">
            <h3>Question {i + 1}</h3>
            <div className="row">
              <button disabled={i === 0} onClick={() => select(i - 1)}>
                Previous
              </button>
              <button
                disabled={i === v.questions.length - 1}
                onClick={() => select(i + 1)}
              >
                Next
              </button>
              <button
                onClick={() => {
                  set({
                    ...v,
                    questions: v.questions.filter((_, j) => j !== i),
                  });
                  I(0);
                }}
              >
                Remove
              </button>
            </div>
          </div>
          <div className="fields">
            {f("unit", "Unit")}
            {f("topic", "Topic")}
            {f("difficulty", "Difficulty", null, [
              ...new Set(["Easy", "Moderate", "Difficult", q.difficulty]),
            ])}
            {f("type", "Question format", null, [
              ...new Set([...qTypes, q.type]),
            ])}
          </div>
          {f("stem", "Question · use $…$ for maths", "area")}
          {q.options.map((o, j) => (
            <Field
              key={j}
              value={o}
              label={"Option " + ABC[j]}
              type="area"
              rows={2}
              on={(value) =>
                update({
                  ...q,
                  options: q.options.map((x, k) => (k === j ? value : x)),
                })
              }
            />
          ))}
          <div className="fields">
            <label>
              Correct option
              <select
                value={ABC[q.answer] || ""}
                onChange={(e) =>
                  update({ ...q, answer: ABC.indexOf(e.target.value) })
                }
              >
                <option disabled value="">
                  Choose
                </option>
                {[...ABC].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <Field
              type="number"
              label="Override marks"
              hint={"Default " + v.marksPerCorrect}
              value={q.marks}
              on={(m) => update({ ...q, marks: m === "" ? undefined : m })}
            />
          </div>
          {f("explanation", "Explanation", "area")}
          <NoteLink v={q} set={update} resources={resources} />
          <details>
            <summary>Passage, table and diagram</summary>
            <div className="stack">
              {i > 0 && v.questions[i - 1].passage && (
                <button
                  onClick={() =>
                    update({ ...q, passage: v.questions[i - 1].passage })
                  }
                >
                  Use previous passage
                </button>
              )}
              <Field
                label="Passage title"
                value={q.passage?.title}
                on={(title) =>
                  update({ ...q, passage: { text: "", ...q.passage, title } })
                }
              />
              <Field
                label="Passage"
                type="area"
                value={q.passage?.text}
                on={(text) => update({ ...q, passage: { ...q.passage, text } })}
              />
              <label>
                Table · one row per line, columns separated by |
                <textarea
                  key={q.passage?.title}
                  defaultValue={
                    Array.isArray(q.passage?.table)
                      ? q.passage.table.map((row) => row.join("|")).join("\n")
                      : ""
                  }
                  onChange={(e) => {
                    let table = e.target.value
                      ? e.target.value
                          .split("\n")
                          .map((row) =>
                            row
                              .split("|")
                              .map((s) =>
                                s.trim() && Number.isFinite(+s) ? +s : s,
                              ),
                          )
                      : undefined;
                    update({
                      ...q,
                      passage: { text: "", ...q.passage, table },
                    });
                  }}
                />
              </label>
              {q.passage && (
                <button onClick={() => update({ ...q, passage: null })}>
                  Remove passage
                </button>
              )}
              <Attach v={q} set={update} image field="image" label="diagram" />
              {q.image && f("alt", "Image description")}
            </div>
          </details>
        </div>
      )}
    </div>
  );
}
function TextEditor({ v, set }) {
  const r = useRef();
  const insert = (t) => {
    const a = r.current;
    const body =
      v.body.slice(0, a.selectionStart) + t + v.body.slice(a.selectionEnd);
    set({ ...v, body });
    a.focus();
  };
  return (
    <div className="stack">
      <div className="row">
        {Object.entries({
          Heading: "\n## Heading\n",
          Bold: "**Important**",
          "Page break": "\n---\n",
          Table: "\n|Concept|Example|\n|Term|Description|\n",
          Citation: "\n> Author, title, page\n",
          Link: "[Source](https://example.org)",
          Equation: "$p^2+2pq+q^2=1$",
        }).map(([n, t]) => (
          <button key={n} onClick={() => insert(t)}>
            {n}
          </button>
        ))}
      </div>
      <label>
        {v.kind === "note" ? "Note content" : "Descriptive question(s)"}
        <textarea
          ref={r}
          className="editor"
          value={v.body}
          onChange={(e) => set({ ...v, body: e.target.value })}
        />
      </label>
      <details>
        <summary>Formatted preview</summary>
        <Article body={v.body} />
      </details>
    </div>
  );
}
function Builder({
  value,
  id,
  version,
  bank,
  resources,
  close,
  saved,
  imported,
}) {
  const { settings, guard, notify } = useApp(),
    [v, S] = useState(value),
    [preview, P] = useState(false),
    [busy, B] = useState(false),
    f = form(v, S),
    t = times(v, S);
  const mock = v.kind === "mock",
    note = v.kind === "note",
    writing = v.kind === "writing";
  const store = (publish) => {
    B(true);
    guard(async () => {
      let value = v;
      if (note && v.file) {
        value = { ...v, previewFile: null };
        if (+v.previewPages > 0 && v.access !== "Free") {
          const info = await api("file", { id: v.file });
          if (info.type === "application/pdf") {
            const { PDFDocument } = await import("pdf-lib");
            const raw = await fetch(info.url);
            if (!raw.ok)
              throw Error("Cannot open source PDF to create a preview.");
            const doc = await PDFDocument.load(await raw.arrayBuffer());
            if (+v.previewPages >= doc.getPageCount())
              throw Error(
                "Choose fewer preview pages than the full PDF, or use zero.",
              );
            const preview = await PDFDocument.create();
            const pages = await preview.copyPages(
              doc,
              Array.from({ length: +v.previewPages }, (_, i) => i),
            );
            pages.forEach((p) => preview.addPage(p));
            const f = await api(
              "upload&purpose=material&name=preview.pdf",
              {},
              new Blob([await preview.save()], { type: "application/pdf" }),
            );
            value.previewFile = f.id;
          }
        }
      }
      await api("store", {
        id,
        version,
        value,
        publish,
        imported: mock && (imported || (!id && !!v.sourceId)),
      });
      saved();
      notify(publish ? "Published" : "Private draft saved");
    }).finally(() => B(false));
  };
  return (
    <div className="stack">
      <div className="row actionbar">
        <button onClick={close}>Close</button>
        <button onClick={() => P(!preview)}>
          <Eye />
          {preview ? "Edit" : "Student preview"}
        </button>
        <button disabled={busy} onClick={() => store(false)}>
          Save draft
        </button>
        {!imported && (
          <button
            disabled={busy}
            className="primary"
            onClick={() => store(true)}
          >
            Publish
          </button>
        )}
      </div>
      {preview ? (
        <div className="card stack">
          <h2>{v.title}</h2>
          <p>{v.description}</p>
          <p className="pre">{v.instructions}</p>
          {mock ? (
            v.questions.map((q, i) => <Question key={i} q={q} n={i + 1} />)
          ) : (
            <>
              <Article body={v.body} />
              <Choices task={v} />
              {v.file && <Media file={v.file} />}
              <p className="pre">{v.rubric}</p>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="card stack">
            <h3>
              {mock ? "Mock builder" : note ? "Note editor" : "Writing task"}
            </h3>
            {f("title", "Title")}
            {f("description", "Description", "area")}
            <div className="row">
              {settings.papers.map((p) => (
                <label key={p}>
                  <input
                    type="checkbox"
                    checked={v.papers.includes(p)}
                    onChange={() =>
                      S({
                        ...v,
                        papers: v.papers.includes(p)
                          ? v.papers.filter((x) => x !== p)
                          : [...v.papers, p],
                      })
                    }
                  />{" "}
                  {p}
                </label>
              ))}
            </div>
            {f("topics", "Topics across papers · comma separated")}
            <div className="fields">
              {f("language", "Language")}
              {f(
                "category",
                "Category",
                null,
                note
                  ? [
                      "Full notes",
                      "Short revision notes",
                      "One-liners",
                      "Comparison tables",
                      "Timelines",
                      "Mind maps",
                      "Case studies",
                      "Scholars",
                      "Examples",
                      "Diagrams",
                      "Model answers",
                    ]
                  : mock
                    ? [
                        "Mini quiz",
                        "Unit test",
                        "Full mock",
                        "Combined practice",
                      ]
                    : ["Daily writing", "Full descriptive mock"],
              )}
              {f("access", "Visibility", null, ["Free", "Members", "Paid"])}
              {f("series", "Series")}
            </div>
            {v.access === "Paid" && (
              <div className="fields">
                {f("price", "Price in INR", "number")}
                {f("bundle", "Bundle identifier")}
                {f("days", "Access days", "number")}
              </div>
            )}
            <Attach field="cover" label="cover" image v={v} set={S} />
            <details>
              <summary>Verified previous-year question</summary>
              <div className="fields">
                {f("year", "Year")}
                {f("session", "Session")}
                {f("shift", "Shift")}
                {f("source", "Official source URL")}
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={!!v.verified}
                  onChange={(e) => S({ ...v, verified: e.target.checked })}
                />{" "}
                I verified this against the official paper
              </label>
            </details>
            {!note && (
              <>
                <div className="fields">
                  {f("durationSeconds", "Timer in seconds", "number")}
                  {t("availableUntil", "Available until")}
                </div>
                {f("instructions", "Instructions", "area")}
                {f(
                  "sections",
                  "Sections, choices and compulsory questions",
                  "area",
                )}
              </>
            )}
            {mock && (
              <>
                <button
                  onClick={() =>
                    S({
                      ...v,
                      category: "Full mock",
                      papers: [settings.papers[0]],
                      durationSeconds: 7200,
                      marksPerCorrect: 2,
                      negativeMarks: 0,
                    })
                  }
                >
                  Apply Paper II preset · 100 questions · 120 minutes
                </button>
                <small>
                  Custom practice duration. Add 100 questions to reach 200 marks
                  with the preset.
                </small>
                <div className="fields">
                  {f("marksPerCorrect", "Marks per correct", "number")}
                  {f("negativeMarks", "Penalty magnitude", "number")}
                  {f("attemptLimit", "Attempt limit · 0 unlimited", "number")}
                  {f("release", "Solution release", null, [
                    "Submission",
                    "Scheduled",
                  ])}
                  {v.release === "Scheduled" && t("releaseAt", "Release at")}
                </div>
                <Attach
                  v={v}
                  set={S}
                  field="questionPaper"
                  label="question PDF"
                />
                <Attach v={v} set={S} field="solution" label="solution PDF" />
                <label>
                  <input
                    type="checkbox"
                    checked={v.exportPDF}
                    onChange={(e) => S({ ...v, exportPDF: e.target.checked })}
                  />{" "}
                  Allow offline PDF after release
                </label>
              </>
            )}
            {note && (
              <>
                <div className="fields">
                  {f("author", "Author")}
                  {f("tags", "Tags")}
                  {f("revision", "Revision date", "date")}
                  {f("previewPages", "PDF or text preview pages", "number")}
                </div>
                <Attach v={v} set={S} field="file" label="note file" />
                <Attach image v={v} set={S} field="diagram" label="diagram" />
                {f("alt", "Accessible image description")}
                <label>
                  <input
                    type="checkbox"
                    checked={v.download}
                    onChange={(e) => S({ ...v, download: e.target.checked })}
                  />{" "}
                  Allow download
                </label>
              </>
            )}
            {!mock && <TextEditor v={v} set={S} />}
            {writing && (
              <>
                <SectionEditor v={v} set={S} />
                <div className="fields">
                  {!v.groups?.length && (
                    <>
                      {f("marks", "Maximum marks", "number")}
                      {f("words", "Word limit", "number")}
                    </>
                  )}
                  {f("release", "Model release", null, [
                    "Graded",
                    "Submission",
                  ])}
                </div>
                {f("rubric", "Assessment rubric", "area")}
                {f("model", "Model answer", "area")}
                <NoteLink v={v} set={S} resources={resources} />
              </>
            )}
          </div>
          {mock && (
            <Questions v={v} set={S} resources={resources} bank={bank} />
          )}
        </>
      )}
    </div>
  );
}
function Backup() {
  const { guard } = useApp(),
    [status, S] = useState("");
  async function backup() {
    const { zipSync, strToU8 } = await import("fflate");
    const { tables, now } = await api("backup"),
      data = {},
      files = {};
    let size = 0;
    for (const table of tables) {
      let cursor = 0;
      S("Reading " + table + "…");
      const collection = (data[table] = []);
      while (true) {
        const { rows } = await api("backup", { table, cursor });
        if (!rows.length) break;
        cursor = rows.at(-1).backup_id;
        for (const { backup_id, ...row } of rows) collection.push(row);
      }
    }
    for (const [i, f] of data.uploads.entries()) {
      S("Copying attachment " + (i + 1) + " of " + data.uploads.length);
      const { url } = await api("backup", { file: f.id });
      const r = await fetch(url);
      if (!r.ok)
        throw Error("Attachment unavailable. Check storage and try again.");
      const bytes = new Uint8Array(await r.arrayBuffer());
      size += bytes.length;
      if (size > 120 * 1024 * 1024)
        throw Error(
          "Use a provider storage export for more than 120 MB of attachments.",
        );
      files["objects/" + f.id] = bytes;
    }
    files["database.json"] = strToU8(JSON.stringify({ version: 1, now, data }));
    const a = document.createElement("a");
    a.download = "academy-" + now + ".zip";
    a.href = URL.createObjectURL(
      new Blob([zipSync(files, { level: 1 })], { type: "application/zip" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  return (
    <div className="card stack">
      <h3>Private backup</h3>
      <p>
        Includes every account, written answer, grade, resource version and
        attachment. Use a trusted device and store the archive encrypted. Pause
        changes while exporting. The small-site export supports up to 120 MB of
        files.
      </p>
      <button
        disabled={!!status}
        onClick={() => guard(backup).finally(() => S(""))}
      >
        {status || "Download full backup"}
      </button>
    </div>
  );
}
