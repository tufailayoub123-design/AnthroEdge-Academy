"use client";
import React, { useState, useEffect, lazy, Suspense } from "react";
import {
  Menu,
  X,
  Sun,
  Moon,
  CirclePlay,
  BookOpen,
  Compass,
  Search,
  ChevronDown,
  ChevronRight,
  UserRound,
  GraduationCap,
  Landmark,
  Bookmark,
  Settings,
  NotebookPen,
} from "lucide-react";
import { defaults } from "../lib/defaults.mjs";
import {
  C,
  useApp,
  api,
  Load,
  Sheet,
  Select,
  Tiles,
  Link,
  SignIn,
  href,
} from "./shared";
import Exhibit from "./exhibit";
const OwnerDashboard = lazy(() => import("./owner-dashboard")),
  Admin = lazy(() => import("./admin")),
  Exam = lazy(() => import("./exam")),
  Study = lazy(() => import("./study")),
  Pyqs = lazy(() => import("./pyqs"));
const info = {
  about: [
    "About the academy",
    "AnthroEdge Academy is an independent study space for UGC NET/JRF and UPSC Anthropology Optional. Explore material culture and social relationships, revise a topic and test your understanding. The handaxe, vessel, kinship model and architectural illustrations are original procedural reconstructions, created for teaching. They are not scans of museum objects.",
  ],
  help: [
    "Help",
    "Choose Notes to browse by topic or search across both exams. Start the free mock for instant practice feedback. In an exam, use keys A–D to select an answer and the left and right arrows to move. Wait for Saved before leaving. Use Report error to send a correction. For account recovery use the sign-in provider’s recovery options.",
  ],
  privacy: [
    "Privacy",
    "We store your account identity, study progress, uploaded answers, evaluations and support messages to provide your study history. Reviewers see assigned work. The owner manages access. A guest cookie keeps a sample attempt on this browser. Clearing it can prevent recovery. Use Contact to request a copy or deletion of your records.",
  ],
  terms: [
    "Terms",
    "Use these resources for individual study. Respect the rights of authors and upload only material you are entitled to share. Practice performance does not guarantee an examination outcome. Check the examining authority for applicable rules.",
  ],
  accessibility: [
    "Accessibility",
    "Use Tab to reach controls and Enter to activate links. All specimens have an illustrated view, keyboard controls and text learning points. Reduced motion is respected. Use the reader’s zoom and text controls or your browser zoom. Contact us for help with inaccessible source documents.",
  ],
};
function Logo() {
  const { settings: s } = useApp();
  return (
    <Link to="/" className="brand">
      <img alt="" src="/favicon.svg" />
      <span>
        {s.brand}
        <small>{s.subbrand}</small>
      </span>
    </Link>
  );
}
function Header({ dark, theme }) {
  const { settings: s, me, go } = useApp(),
    [open, toggle] = useState(false),
    [drop, set] = useState(""),
    [search, show] = useState(false);
  useEffect(() => {
    const handler = (e) => {
      if (
        e.key === "Escape" ||
        !e.composedPath().some((x) => x.tagName === "HEADER")
      ) {
        toggle(false);
        set("");
      }
    };
    document.addEventListener("click", handler);
    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("click", handler);
      document.removeEventListener("keydown", handler);
    };
  }, []);
  return (
    <header>
      <div className="wrap between">
        <Logo />
        <nav className={open ? "open" : ""}>
          {s.menu
            .split("\n")
            .filter(Boolean)
            .map((line) => {
              let [name, path] = line.split("|"),
                papers = s.papers.filter((x) =>
                  x.startsWith(path?.toUpperCase()),
                );
              return (
                <div className="navlink" key={name}>
                  <Link to={"/" + path}>{name}</Link>
                  {papers.length > 0 && (
                    <button
                      className="chev"
                      aria-label={name + " papers"}
                      aria-expanded={drop === name}
                      onClick={() => set(drop === name ? "" : name)}
                    >
                      <ChevronDown size={15} />
                    </button>
                  )}
                  {drop === name && (
                    <div className="drop">
                      {papers.map((x) => (
                        <Link
                          key={x}
                          to={"/" + path + "?paper=" + encodeURIComponent(x)}
                        >
                          {x}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
        </nav>
        <div className="row account">
          {me?.role === "owner" && <Link className="btn" to="/owner">Owner Dashboard</Link>}
          <button
            className="icon"
            onClick={() => show(true)}
            aria-label="Search"
          >
            <Search />
          </button>
          <button
            className="icon"
            onClick={theme}
            aria-label={dark ? "Light theme" : "Dark theme"}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          {me ? (
            <Link className="btn profile" to="/dashboard">
              <UserRound />
              <span>My dashboard</span>
            </Link>
          ) : (
            <SignIn />
          )}
          <button
            className="icon hamburger"
            onClick={() => toggle(!open)}
            aria-label="Navigation menu"
            aria-expanded={open}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {search && (
        <Sheet title="Search the academy" close={() => show(false)}>
          <Catalog page="search" compact />
        </Sheet>
      )}
    </header>
  );
}
function Syllabus({ paper }) {
  const { settings: s } = useApp(),
    [key, set] = useState(paper || s.papers[0]);
  const ix = s.papers.indexOf(paper || key);
  return (
    <div className="stack">
      {!paper && (
        <div className="row">
          <Select
            values={s.papers}
            value={key}
            label="Select paper"
            set={set}
          />
        </div>
      )}
      {s.syllabus[ix]
        ?.filter((x) => x.trim())
        .map((line) => {
          let [u, t] = line.split("|");
          return (
            <details key={line}>
              <summary>{u.trim()}</summary>
              <div className="row">
                {(t || u).split(",").map((t) => (
                  <Link
                    key={t}
                    className="btn"
                    to={"/topic?q=" + encodeURIComponent(t.trim())}
                  >
                    {t.trim()}
                  </Link>
                ))}
              </div>
            </details>
          );
        })}
      <p className="meta">
        Academy study labels ·{" "}
        <a
          href={
            key === s.papers[1]
              ? "https://www.ugcnetonline.in/syllabus-new.php"
              : s.sources[key.startsWith("UPSC") ? 1 : 0]
          }
          target="_blank"
          rel="noreferrer"
        >
          Exam source
        </a>{" "}
        checked {s.checked}
      </p>
    </div>
  );
}
function Daily() {
  const { today, guard } = useApp(),
    [result, S] = useState(null),
    [busy, B] = useState(false),
    q = result || today;
  if (!q) return <Load />;
  return (
    <div className="card stack">
      <h3>{q.stem}</h3>
      <div className="row">
        {q.options.map((x, i) => (
          <button
            className={q.choice === i ? "primary" : ""}
            key={x}
            disabled={busy || q.choice != null}
            onClick={() => {
              B(true);
              guard(async () =>
                S(await api("daily", { day: q.day, choice: i })),
              ).finally(() => B(false));
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {q.choice != null && (
        <p>
          {q.choice === q.answer
            ? "Correct."
            : "The answer is " + q.options[q.answer] + "."}{" "}
          {q.explanation} <Link to={"/read/" + q.note}>Open revision note</Link>
        </p>
      )}
    </div>
  );
}
function Home() {
  const { settings: s, items, attempts } = useApp(),
    active = attempts.find((x) => !x.finished);
  const lines = s.title.split("\n");
  return (
    <>
      <section className="hero">
        <div className="wrap heroGrid">
          <div className="copy">
            <div className="eyebrow">
              <Compass /> UGC NET/JRF <i /> UPSC OPTIONAL
            </div>
            <h1 aria-label={s.title.replaceAll("\n", " ")}>
              {lines.map((l, i) => (
                <span key={i}>{l}</span>
              ))}
            </h1>
            <p>{s.subtitle}</p>
            <div className="row ctas">
              <Link
                to={active ? "/attempt/" + active.id : "/test/sample"}
                className="btn primary"
              >
                <CirclePlay />
                {active ? "Resume test" : "Start a free mock"}
              </Link>
              <Link className="btn" to="/notes">
                <BookOpen />
                Explore notes
              </Link>
            </div>
          </div>
          <Exhibit />
        </div>
      </section>
      {s.announcement && <div className="banner">{s.announcement}</div>}
      <div className="wrap home">
        {s.sections
          .split(",")
          .map((z) => z.trim())
          .map(
            (section) =>
              ({
                Pathways: (
                  <section key="paths">
                    <h2>Choose your exam path</h2>
                    <div className="paths">
                      {[
                        [
                          "net",
                          "UGC NET/JRF",
                          "General Paper I & Anthropology Paper II",
                          "Explore UGC NET",
                        ],
                        [
                          "upsc",
                          "UPSC Anthropology",
                          "Optional Paper I & Paper II",
                          "Explore UPSC",
                        ],
                      ].map(([p, t, d, c], i) => (
                        <Link key={p} to={"/" + p} className={"path " + p}>
                          <img src={"/" + p + ".svg"} alt="" />
                          <div>
                            <h3>{t}</h3>
                            <p>{d}</p>
                            <strong>
                              {c} <ChevronRight size={17} />
                            </strong>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </section>
                ),
                Recent: (
                  <section key="recent">
                    <div className="between">
                      <h2>Recently published</h2>
                      <Link to="/search">Browse all</Link>
                    </div>
                    <Tiles items={items.slice(0, 4)} />
                  </section>
                ),
                Daily: (
                  <section key="daily">
                    <h2>Daily practice</h2>
                    <Daily />
                  </section>
                ),
                Syllabus: (
                  <section key="syllabus">
                    <h2>Explore the syllabus</h2>
                    <Syllabus />
                  </section>
                ),
                FAQs: (
                  <section key="faq">
                    <h2>Frequently asked questions</h2>
                    {s.faq
                      .split("\n")
                      .filter(Boolean)
                      .map((line) => {
                        const [q, a] = line.split("|");
                        return (
                          <details key={q}>
                            <summary>{q}</summary>
                            <p>{a}</p>
                          </details>
                        );
                      })}
                  </section>
                ),
              })[section],
          )}
      </div>
    </>
  );
}
function Catalog({ page, compact = false }) {
  const { items, settings: s, query } = useApp();
  const path = ["upsc", "net"].includes(page),
    papers = s.papers.filter((x) => !path || x.toLowerCase().startsWith(page));
  const [q, Q] = useState(query.get("q") || ""),
    [paper, set] = useState(query.get("paper") || ""),
    [filters, F] = useState({});
  const list = items
    .filter((x) =>
      page === "pyqs"
        ? x.year
        : page === "notes"
          ? x.kind === "note"
          : page === "mocks"
            ? x.kind !== "note"
            : true,
    )
    .filter((x) =>
      x.papers.some((p) => papers.includes(p) && (!paper || p === paper)),
    );
  const filtered = list.filter(
    (x) =>
      (
        x.title +
        " " +
        [
          x.description,
          x.topics,
          x.tags,
          x.author,
          x.category,
          x.series,
          x.year,
          x.session,
          x.shift,
          x.papers,
        ].join(" ")
      )
        .toLowerCase()
        .includes(q.toLowerCase()) &&
      Object.entries(filters).every(([k, v]) => !v || x[k] == v),
  );
  return (
    <div className="stack">
      {!compact && (
        <>
          <div className="over">
            {path
              ? "Exam pathway"
              : page === "topic"
                ? "Study topic"
                : "Study library"}
          </div>
          <h1>
            {
              {
                net: "UGC NET/JRF",
                upsc: "UPSC Anthropology Optional",
                notes: "Notes",
                mocks: "Mock tests",
                pyqs: "Previous-year questions",
                search: "Search the academy",
                topic: query.get("q"),
              }[page]
            }
          </h1>
        </>
      )}
      {path && (
        <div className="row">
          {papers.map((p) => (
            <button
              className={(paper || papers[0]) === p ? "primary" : ""}
              key={p}
              onClick={() => set(p)}
            >
              {p.replace(/^.*· /, "")}
              {p === s.papers[0]
                ? " · Anthropology (07)"
                : p === s.papers[1]
                  ? " · General"
                  : ""}
            </button>
          ))}
        </div>
      )}
      <div className="row search">
        <label className="searchBox">
          <Search />
          <input
            type="search"
            placeholder="Search topics, tests and notes"
            aria-label="Search materials"
            value={q}
            autoFocus={compact}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        {!path && (
          <Select
            values={papers}
            label="Paper"
            set={set}
            value={paper}
            empty="All papers"
          />
        )}
        {(page === "pyqs" ? ["year", "session", "shift"] : ["category"]).map(
          (k) => (
            <Select
              key={k}
              label={k}
              empty={"All " + (k === "category" ? "categories" : k + "s")}
              values={[...new Set(list.map((x) => x[k]).filter(Boolean))]}
              set={(v) => F({ ...filters, [k]: v })}
              value={filters[k]}
            />
          ),
        )}
      </div>
      <Tiles
        items={filtered.filter(
          (x) => !path || x.papers.includes(paper || papers[0]),
        )}
        empty={
          page === "pyqs"
            ? "No verified past papers match. Original practice is available under Mock Tests."
            : undefined
        }
      />
      {path && (
        <>
          <h2>Study outline</h2>
          <Syllabus key={paper} paper={paper || papers[0]} />
        </>
      )}
    </div>
  );
}
function Other({ page }) {
  const { guard } = useApp(),
    [sent, set] = useState(false);
  if (page === "contact")
    return (
      <form
        className="stack card"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.target);
          guard(async () => {
            await api("contact", {
              message: data.get("message") + "\n" + data.get("email"),
            });
            set(true);
          });
        }}
      >
        <h1>Contact</h1>
        {sent ? (
          <p>Message received by the academy.</p>
        ) : (
          <>
            <label>
              Reply email
              <input name="email" type="email" required />
            </label>
            <label>
              Message
              <textarea name="message" required />
            </label>
            <button className="primary">Send message</button>
          </>
        )}
      </form>
    );
  const [title, body] = info[page] || [
    "Page not found",
    "This link may have moved.",
  ];
  return (
    <div className="stack prose">
      <h1>{title}</h1>
      <p>{body}</p>
      <Link to="/">Academy home</Link>
      <Link to="/contact">Contact the academy</Link>
    </div>
  );
}
export default function Academy({ initial }) {
  const [url, set] = useState(initial),
    [dark, D] = useState(false),
    [data, put] = useState(null),
    [error, E] = useState(""),
    [toast, T] = useState("");
  const [page, id, sub] = url.slice(1).split("?")[0].split("/"),
    query = new URLSearchParams(url.split("?")[1] || ""),
    settings = data?.settings || defaults;
  function go(to) {
    history.pushState(null, "", to);
    set(to);
    window.scrollTo(0, 0);
    refresh();
  }
  async function refresh() {
    try {
      put(await api("init"));
      E("");
    } catch (e) {
      E(e.message);
    }
  }
  useEffect(() => {
    D(localStorage.theme === "dark");
    const read = () => set(location.pathname + location.search);
    read();
    refresh();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  useEffect(() => {
    document.title = [
      data?.items?.find((x) => x.id === id)?.title ||
        page.charAt(0).toUpperCase() + page.slice(1),
      settings.brand + " " + settings.subbrand,
    ]
      .filter(Boolean)
      .join(" · ");
  }, [url, data]);
  useEffect(() => {
    if (toast) {
      let t = setTimeout(() => T(""), 5500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const guard = async (f) => {
    try {
      return await f();
    } catch (e) {
      T(e.message || "Something went wrong");
      return null;
    }
  };
  const value = {
    items: [],
    attempts: [],
    saved: {},
    ...data,
    page,
    id,
    sub,
    query,
    go,
    settings,
    refresh,
    guard,
    notify: T,
  };
  const focus = ["attempt", "write"].includes(page);
  return (
    <C.Provider value={value}>
      <div className={dark ? "app dark" : "app"}>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {!focus && (
          <Header
            key={"h" + url}
            dark={dark}
            theme={() => {
              localStorage.theme = dark ? "light" : "dark";
              D(!dark);
            }}
          />
        )}
        {error && (
          <div className="banner" role="alert">
            {error} <button onClick={refresh}>Reconnect</button>
          </div>
        )}
        <main id="main" key={url} className={page ? "wrap main" : ""}>
          <Suspense fallback={<Load />}>
            {!page ? (
              <Home />
            ) : !data ? (
              <Load error={error} />
            ) : page === "pyqs" ? (
              <Pyqs />
            ) : [
                "net",
                "upsc",
                "notes",
                "mocks",
                "pyqs",
                "search",
                "topic",
              ].includes(page) ? (
              <Catalog page={page} />
            ) : page === "owner" ? (
              <OwnerDashboard />
            ) : page === "admin" ? (
              <Admin />
            ) : ["test", "attempt"].includes(page) ? (
              <Exam />
            ) : ["dashboard", "read", "task", "write"].includes(page) ? (
              <Study />
            ) : (
              <Other page={page} />
            )}
          </Suspense>
        </main>
        {!focus && (
          <footer>
            <div className="wrap stack">
              <div className="between">
                <Logo />
                <div className="row">
                  {[...Object.keys(info), "contact", "admin"].map((p) => (
                    <Link key={p} to={"/" + p}>
                      {p === "admin"
                        ? "Admin"
                        : p.charAt(0).toUpperCase() + p.slice(1)}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="meta">{settings.footer}</div>
            </div>
          </footer>
        )}
        {toast && (
          <button className="toast" role="alert" onClick={() => T("")}>
            {toast}
          </button>
        )}
      </div>
    </C.Provider>
  );
}
