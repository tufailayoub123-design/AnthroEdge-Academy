"use client";
import { useState, useEffect, useRef } from "react";
import {
  Clock3,
  Bookmark,
  Flag,
  Grid3X3,
  CheckCircle2,
  CloudOff,
  Printer,
} from "lucide-react";
import {
  api,
  Link,
  Sheet,
  Passage,
  Media,
  Select,
  useApp,
  useLoad,
  Load,
  SignIn,
} from "./shared";
import { Inline } from "./markup";
import { ABC, dateIST } from "../lib/defaults.mjs";
export const clock = (n) =>
  [Math.floor(n / 3600), Math.floor(n / 60) % 60, Math.floor(n) % 60]
    .map((i) => String(Math.max(0, i)).padStart(2, "0"))
    .join(":");
export default function Exam() {
  let { page, id } = useApp();
  return page === "test" ? <Intro /> : <Attempt key={id} />;
}
export function Intro() {
  const { go, guard, id, items, query, attempts, me, paid } = useApp(),
    t = items.find((x) => x.id === id);
  const [difficulty, D] = useState(""),
    [type, Y] = useState(""),
    [pending, P] = useState(false);
  const topic = query.get("topic") || "";
  if (!t)
    return (
      <p>
        This test is unavailable. <Link to="/mocks">Browse mock tests</Link>
      </p>
    );
  const start = (mode) => {
    P(true);
    guard(async () => {
      const r = await api("start", { id, mode, difficulty, type, topic });
      go("/attempt/" + r.id);
    }).finally(() => P(false));
  };
  const active = attempts.filter((a) => a.resource === id && !a.finished);
  return (
    <section className="stack narrow">
      <div className="over">
        {t.papers.join(" / ")} · {t.sample ? "Original sample" : t.category}
      </div>
      <h1>{t.title}</h1>
      <p>{t.description}</p>
      <div className="card stack">
        <div className="metrics">
          {[
            t.count + " questions",
            t.marks + " marks",
            t.durationSeconds / 60 + " minutes",
          ].map((x) => (
            <strong key={x}>{x}</strong>
          ))}
        </div>
        <p>
          Custom practice timer · +{t.marksPerCorrect} per standard correct
          answer · {t.negativeMarks ? "−" + t.negativeMarks : "0"} for wrong · 0
          skipped
        </p>
        {t.instructions && <p className="pre">{t.instructions}</p>}
        {t.sections && <p className="pre">{t.sections}</p>}
        {active.map((a) => (
          <Link className="btn primary" key={a.id} to={"/attempt/" + a.id}>
            Resume {a.mode}
          </Link>
        ))}
        {!me && !t.sample ? (
          <SignIn />
        ) : (
          <>
            <h3>{topic ? "Practise " + topic : "Practice mode"}</h3>
            <p>
              Confirm to reveal the explanation. Your first confirmed response
              counts. Practice filters apply to a new attempt.
            </p>
            {!["Scheduled", "Manual"].includes(t.release) ||
            (t.releaseAt && t.releaseAt <= Date.now()) ? (
              <div className="row">
                <Select
                  label="Difficulty"
                  empty="All difficulties"
                  values={t.difficulties}
                  set={D}
                  value={difficulty}
                />
                <Select
                  label="Type"
                  empty="All formats"
                  values={t.types}
                  set={Y}
                  value={type}
                />
                <button
                  className="primary"
                  disabled={pending}
                  onClick={() => start("practice")}
                >
                  Start practice
                </button>
              </div>
            ) : (
              <p>Practice is locked by the instructor.</p>
            )}
            <hr />
            <h3>Exam mode</h3>
            <p>
              Attempt the whole paper. You can change answers until submission.
              Feedback release · {t.release}
            </p>
            <button disabled={pending} onClick={() => start("exam")}>
              Start timed exam
            </button>
            {t.access === "Paid" && paid && (
              <button
                onClick={() =>
                  guard(
                    async () =>
                      (location.href = (await api("order", { id })).url),
                  )
                }
              >
                Test checkout · ₹{t.price}
              </button>
            )}
          </>
        )}
      </div>
      <Link to="/mocks">All mock tests</Link>
    </section>
  );
}
function Attempt() {
  const { id } = useApp(),
    [data, , err] = useLoad("attempt", { id });
  return data ? <Session initial={data} /> : <Load error={err} />;
}
export function Question({
  q,
  n,
  a = {},
  choose,
  feedback = false,
  aid,
  admin = false,
}) {
  return (
    <div className="stack">
      <div className="over">
        Question {n} · {q.unit} · {q.difficulty}
      </div>
      <Passage p={q.passage} />
      {q.image && <Media file={q.image} attempt={aid} alt={q.alt} />}
      <div className="stem pre">
        <Inline text={q.stem} />
      </div>
      {q.options.map((o, j) => (
        <button
          key={j}
          className={
            "option " +
            (feedback && q.answer === j
              ? "right"
              : a.choice === j
                ? feedback
                  ? "wrong"
                  : "chosen"
                : "")
          }
          aria-pressed={a.choice === j}
          disabled={!choose || a.confirmed}
          onClick={() => choose?.(j)}
        >
          <b>{ABC[j]}</b>
          <span className="pre">
            <Inline text={o} />
          </span>
          {feedback && q.answer === j && <CheckCircle2 aria-label="Correct" />}
        </button>
      ))}
      {feedback && q.answer != null && (
        <div className="explain stack">
          <strong>
            {admin
              ? "Answer"
              : a.choice == null
                ? "Skipped"
                : a.choice === q.answer
                  ? "Correct"
                  : "Incorrect"}{" "}
            · {ABC[q.answer]}. {q.options[q.answer]}
          </strong>
          <div className="pre">
            <Inline text={q.explanation} />
          </div>
          {q.note && (
            <Link
              to={
                "/read/" +
                q.note +
                "/" +
                (q.page || 1) +
                (aid
                  ? "?from=" + aid + "&topic=" + encodeURIComponent(q.topic)
                  : "")
              }
            >
              Revise {q.topic} · page {q.page || 1}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
function Report({ close, context }) {
  let { guard, notify } = useApp();
  const [msg, M] = useState("");
  return (
    <Sheet title="Report an error" close={close}>
      <textarea
        aria-label="Describe the issue"
        value={msg}
        onChange={(e) => M(e.target.value)}
        placeholder="What should we check?"
      />
      <button
        className="primary"
        onClick={() =>
          guard(async () => {
            await api("contact", { message: msg, context });
            close();
            notify("Sent to the academy.");
          })
        }
      >
        Send report
      </button>
    </Sheet>
  );
}
function Session({ initial }) {
  const { id, guard, notify } = useApp(),
    key = "ae:" + id;
  const [test, T] = useState(initial),
    [idx, I] = useState(() => Number(sessionStorage[key]) || 0),
    [open, O] = useState(false),
    [dialog, S] = useState(""),
    [size, Z] = useState(1);
  const queue = useRef(JSON.parse(localStorage.getItem(key) || "[]")),
    running = useRef(false),
    offset = useRef(Date.now() - initial.server);
  const [dirty, mark] = useState(queue.current.length),
    [offline, off] = useState(!navigator.onLine),
    [left, L] = useState(Math.ceil((initial.deadline - initial.server) / 1000));
  const practice = test.mode === "practice",
    q = test.questions[idx],
    count = test.questions.length;
  const snapshot = () => {
    localStorage.setItem(key, JSON.stringify(queue.current));
    mark(queue.current.length);
  };
  async function sync() {
    if (running.current || test.finished) return;
    running.current = true;
    try {
      while (queue.current.length) {
        const r = await api("save", queue.current[0]);
        queue.current.shift();
        snapshot();
        T(r);
        off(false);
        if (r.finished) {
          queue.current = [];
          snapshot();
          break;
        }
      }
    } catch (e) {
      off(true);
      if (navigator.onLine) notify(e.message);
    } finally {
      running.current = false;
    }
  }
  const answers = { ...test.answers };
  for (const item of queue.current)
    answers[item.index] = {
      ...item,
      confirmed: item.confirm || answers[item.index]?.confirmed,
    };
  const a = answers[idx] || { choice: null };
  function save(patch) {
    if (test.finished || left < 1) return;
    queue.current.push({
      id,
      index: idx,
      choice: a.choice ?? null,
      marked: !!a.marked,
      book: !!a.book,
      ...patch,
    });
    snapshot();
    sync();
  }
  function jump(n) {
    if (n >= 0 && n < count) {
      I(n);
      sessionStorage[key] = n;
      O(false);
      window.scrollTo(0, 0);
    }
  }
  async function finish(force) {
    if (!force && (running.current || queue.current.length)) {
      notify("Wait for unsynced answers before submitting.");
      return;
    }
    try {
      const r = await api(force ? "attempt" : "finish", { id });
      T(r);
      if (r.finished) {
        S("");
        localStorage.removeItem(key);
        off(false);
      }
    } catch {
      off(true);
    }
  }
  useEffect(() => {
    if (test.finished) return;
    function online() {
      off(false);
      sync();
    }
    function lost() {
      off(true);
    }
    function tick() {
      const sec = Math.ceil(
        (initial.deadline - Date.now() + offset.current) / 1000,
      );
      L(sec);
      if (sec <= 0 && navigator.onLine) finish(true);
      else if (queue.current.length && navigator.onLine) sync();
    }
    sync();
    let timer = setInterval(tick, 1000);
    window.addEventListener("online", online);
    window.addEventListener("offline", lost);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", lost);
    };
  }, [test.finished]);
  useEffect(() => {
    const keys = (e) => {
      if (dialog || e.ctrlKey || e.metaKey || test.finished) return;
      if (e.key === "ArrowLeft") jump(idx - 1);
      if (e.key === "ArrowRight") jump(idx + 1);
      if (/^[a-d]$/i.test(e.key) && !a.confirmed)
        save({ choice: ABC.indexOf(e.key.toUpperCase()) });
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  if (test.finished) return <Results t={test} />;
  const done = Object.values(answers).filter(
      (x) => x.choice != null && (!practice || x.confirmed),
    ).length,
    flagged = Object.values(answers).filter((x) => x.marked).length;
  return (
    <div className="stack exam">
      <div className="between">
        <Link to="/dashboard">Save & exit</Link>
        <div className="row">
          <span role="status" className={offline ? "bad" : ""}>
            {offline ? "Offline · " : ""}
            {dirty
              ? dirty + " unsynced"
              : offline
                ? "Reconnect to save"
                : "Saved"}
          </span>
          <b className="timer row">
            <Clock3 size={20} />
            {clock(left)}
          </b>
        </div>
      </div>
      <div className="between">
        <h3>{test.title}</h3>
        <div className="row">
          <button onClick={() => Z(Math.max(0.9, size - 0.1))}>A−</button>
          <button onClick={() => Z(Math.min(1.6, size + 0.1))}>A+</button>
          <button aria-expanded={open} onClick={() => O(!open)}>
            <Grid3X3 />
            {idx + 1} / {count}
          </button>
          <button onClick={() => S("submit")}>Submit</button>
        </div>
      </div>
      {left <= 0 && (
        <div className="banner">
          Time is up.{" "}
          {offline
            ? "Reconnect to retrieve your server result. Unsynced answers cannot be scored."
            : "Finalising…"}
        </div>
      )}
      {open && (
        <div className="card stack">
          <p>
            Teal · answered &nbsp; Copper · marked for review &nbsp; Outline ·
            unanswered
          </p>
          <div className="row palette">
            {test.questions.map((_, i) => {
              const x = answers[i],
                state = x?.marked
                  ? "Marked"
                  : x?.choice != null
                    ? "Answered"
                    : "Unanswered";
              return (
                <button
                  aria-label={"Question " + (i + 1) + " " + state}
                  className={state}
                  onClick={() => jump(i)}
                  key={i}
                >
                  {i + 1}
                  {x?.marked ? " ⚑" : ""}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="card stack" style={{ fontSize: size + "rem" }}>
        <div className="between">
          <span className="meta">
            {practice ? "Practice" : "Exam"} · {q.type}
          </span>
          <div className="row">
            <button
              onClick={() => save({ book: !a.book })}
              aria-label="Bookmark"
              aria-pressed={!!a.book}
            >
              <Bookmark fill={a.book ? "currentColor" : "none"} />
            </button>
            <button
              onClick={() => save({ marked: !a.marked })}
              aria-pressed={!!a.marked}
            >
              <Flag />
              {a.marked ? "Marked for Review" : "Mark for Review"}
            </button>
          </div>
        </div>
        <Question
          q={q}
          n={idx + 1}
          a={a}
          aid={id}
          choose={(j) => save({ choice: j })}
          feedback={practice && a.confirmed && q.answer != null}
        />
        <div className="between">
          <button disabled={!idx} onClick={() => jump(idx - 1)}>
            Previous
          </button>
          {!a.confirmed && (
            <button onClick={() => save({ choice: null })}>
              Clear Response
            </button>
          )}
          {practice && !a.confirmed && (
            <button
              className="primary"
              disabled={a.choice == null}
              onClick={() => save({ confirm: true })}
            >
              Confirm answer
            </button>
          )}
          <button
            className={practice && !a.confirmed ? "" : "primary"}
            onClick={() => (idx === count - 1 ? S("submit") : jump(idx + 1))}
          >
            {idx === count - 1
              ? "Finish"
              : practice
                ? a.confirmed
                  ? "Next"
                  : "Skip"
                : "Save & Next"}
          </button>
        </div>
      </div>
      <div className="between">
        <button onClick={() => S("report")}>Report error</button>
        {test.questionPaper && (
          <Media
            file={test.questionPaper}
            attempt={id}
            label="Question paper"
          />
        )}
        <span>
          {done} answered · {flagged} marked
        </span>
      </div>
      {dialog === "report" && (
        <Report
          close={() => S("")}
          context={test.title + " Q" + (idx + 1) + " · " + id}
        />
      )}
      {dialog === "submit" && (
        <Sheet title="Submit this test?" close={() => S("")}>
          <p>
            {done} answered · {count - done} skipped · {flagged} marked
          </p>
          <p>
            {practice
              ? "Only confirmed answers count."
              : "Marked questions with answers count."}{" "}
            Submission is final.
          </p>
          <button
            disabled={!!dirty || offline}
            className="primary"
            onClick={() => finish(false)}
          >
            Submit test
          </button>
          <button onClick={() => S("")}>Keep working</button>
        </Sheet>
      )}
    </div>
  );
}
function Results({ t }) {
  const { go, guard, me, items } = useApp(),
    [filter, F] = useState("All"),
    s = t.score;
  const match = (i) => {
    const a = t.answers[i],
      q = t.questions[i];
    return (
      filter === "All" ||
      (filter === "Wrong" && a?.choice != null && q.answer !== a.choice) ||
      (filter === "Skipped" && a?.choice == null) ||
      (filter === "Marked" && a?.marked) ||
      (filter === "Bookmarked" && a?.book)
    );
  };
  const retry = () =>
    guard(async () =>
      go(
        "/attempt/" +
          (
            await api("start", {
              id: t.resource,
              mode: "practice",
              retry: t.id,
            })
          ).id,
      ),
    );
  return (
    <section className="stack results">
      <div className="between">
        <Link to="/dashboard">My dashboard</Link>
        <Link to="/">Home</Link>
      </div>
      <h2>{t.title}</h2>
      <div className="card stack">
        <div className="over">Final score · {dateIST(t.finished)}</div>
        <h1>
          {s.marks} / {s.total}
        </h1>
        <div className="metrics">
          {["attempted", "correct", "wrong", "skipped", "accuracy"].map((k) => (
            <span key={k}>
              {k}
              <b>
                {s[k]}
                {k === "accuracy" ? "%" : ""}
              </b>
            </span>
          ))}
          <span>
            time used<b>{clock((t.finished - t.started) / 1000)}</b>
          </span>
        </div>
        <p>Accuracy is based on attempted questions.</p>
        {Object.entries(s.units).map(([u, v]) => (
          <div className="between" key={u}>
            {u}
            <b>
              {v.correct} / {v.count} correct
            </b>
          </div>
        ))}
      </div>
      <div className="row noprint">
        {!me && (
          <>
            <span>Sign in to keep this result.</span>
            <SignIn />
          </>
        )}
        {t.released && s.wrong + s.skipped > 0 && (
          <button className="primary" onClick={retry}>
            Retry mistakes
          </button>
        )}
        <button onClick={() => window.print()}>
          <Printer />
          Print report
        </button>
        {t.exportPDF && (
          <button
            onClick={() => {
              document.body.classList.add("offlinePaper");
              window.print();
              document.body.classList.remove("offlinePaper");
            }}
          >
            Offline paper PDF
          </button>
        )}
        {t.solution && (
          <Media file={t.solution} attempt={t.id} label="Solutions PDF" />
        )}
      </div>
      {t.released ? (
        <>
          <div className="between noprint">
            <h2>Review answers</h2>
            <Select
              label="Review filter"
              values={["All", "Wrong", "Skipped", "Marked", "Bookmarked"]}
              value={filter}
              set={F}
            />
          </div>
          {!t.questions.some((_, i) => match(i)) && (
            <p>No questions match this filter.</p>
          )}
          {t.questions.map(
            (q, i) =>
              match(i) && (
                <div key={i} className="card noprint">
                  <Question
                    q={q}
                    n={i + 1}
                    a={t.answers[i]}
                    aid={t.id}
                    feedback
                  />
                </div>
              ),
          )}
          {t.exportPDF && (
            <section className="paper">
              <h2>{t.title}</h2>
              {t.questions.map((q, i) => (
                <Question key={i} n={i + 1} q={q} aid={t.id} />
              ))}
              <h2 style={{ breakBefore: "page" }}>
                Answer key and explanations
              </h2>
              {t.questions.map((q, i) => (
                <p key={i}>
                  <strong>
                    {i + 1}. {ABC[q.answer]}{" "}
                  </strong>
                  {q.explanation}
                </p>
              ))}
            </section>
          )}
        </>
      ) : (
        <p>The instructor has not released the answer key yet.</p>
      )}
    </section>
  );
}
