"use client";
import React, { useEffect, useState, useContext, createContext } from "react";
import { LoaderCircle, FileText, Bookmark, X } from "lucide-react";
export const C = createContext(null),
  useApp = () => useContext(C);
export async function api(op, data = {}, file) {
  let r = await fetch("/api?op=" + op, {
    method: "POST",
    headers: {
      "Content-Type": file?.type || "application/json",
      "X-Academy": "1",
    },
    body: file || JSON.stringify(data),
  });
  if (!r.headers.get("Content-Type")?.includes("application/json"))
    throw Error("Unable to connect. Please try again.");
  let j = await r.json();
  if (!r.ok) throw Error(j.error || "Request failed");
  return j;
}
export function useLoad(op, args, dep = 0) {
  let [data, set] = useState(null),
    [error, err] = useState("");
  useEffect(() => {
    let live = true;
    set(null);
    err("");
    api(op, args)
      .then((x) => live && set(x))
      .catch((e) => live && err(e.message));
    return () => {
      live = false;
    };
  }, [op, JSON.stringify(args), dep]);
  return [data, set, error];
}
export function Load({ error }) {
  return (
    <p className="pad row" role="status">
      {error || (
        <>
          <LoaderCircle className="spin" /> Loading…
        </>
      )}
    </p>
  );
}
export function saveAs(name, stuff, type = "application/json") {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [typeof stuff === "string" ? stuff : JSON.stringify(stuff, null, 2)],
      { type },
    ),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export function Link({ to, children, ...props }) {
  const { go } = useApp();
  return (
    <a
      href={to}
      onClick={(e) => {
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
          e.preventDefault();
          go(to);
        }
      }}
      {...props}
    >
      {children}
    </a>
  );
}
export function Sheet({ children, close, title }) {
  let ref = React.useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => e.target === ref.current && close()}
    >
      <div className="stack">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Select({ values, value, set, label, empty }) {
  return (
    <select
      aria-label={label}
      value={value || ""}
      onChange={(e) => set(e.target.value)}
    >
      {empty && <option value="">{empty}</option>}
      {values.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}
export function Media({
  file,
  resource,
  submission,
  attempt,
  alt,
  download,
  label,
}) {
  const [f, , error] = useLoad("file", {
    id: file,
    resource,
    submission,
    attempt,
    download,
  });
  return f ? (
    f.type.startsWith("image") && !download ? (
      <img className="attached" src={f.url} alt={alt || "Attachment"} />
    ) : (
      <a className="btn" target="_blank" rel="noreferrer" href={f.url}>
        <FileText />
        {label || "Open file"}
      </a>
    )
  ) : (
    <Load error={error} />
  );
}
export function SignIn() {
  return (
    <a
      className="btn"
      href={
        "/signin-with-chatgpt?return_to=" +
        encodeURIComponent(
          typeof window === "undefined" ? "/" : location.pathname,
        )
      }
      target="_top"
    >
      Sign in
    </a>
  );
}
export function Upload({
  purpose = "material",
  accept = "application/pdf,image/png,image/jpeg,image/webp",
  label = "Upload file",
  onDone,
}) {
  const { guard } = useApp();
  let [working, set] = useState(false);
  return (
    <label className="btn upload">
      {working ? "Uploading…" : label}
      <input
        type="file"
        accept={accept}
        disabled={working}
        onChange={(e) => {
          const file = e.target.files[0];
          if (!file) return;
          e.target.value = "";
          set(true);
          guard(async () => {
            if (file.size > 12582912) throw Error("Select a file under 12 MB");
            const f = await api(
              "upload&purpose=" +
                purpose +
                "&name=" +
                encodeURIComponent(file.name),
              {},
              file,
            );
            await onDone(f);
          }).finally(() => set(false));
        }}
      />
    </label>
  );
}
export function Passage({ p }) {
  return p ? (
    <div className="passage stack">
      <strong>{p.title}</strong>
      <div className="pre">{p.text}</div>
      {p.table?.length > 0 && Array.isArray(p.table) && (
        <div className="overflow">
          <table>
            <tbody>
              {p.table.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) =>
                    i ? <td key={j}>{c}</td> : <th key={j}>{c}</th>,
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  ) : null;
}
export const href = (x) =>
  "/" + { mock: "test", writing: "task", note: "read" }[x.kind] + "/" + x.id;
export function Tile({ x }) {
  return (
    <Link className="card tile" to={href(x)}>
      {x.cover && <Media file={x.cover} resource={x.id} alt={x.title} />}
      <div className="over">
        {x.sample
          ? "Original sample"
          : x.year
            ? "Verified PYQ · " + x.year
            : "Academy"}{" "}
        &nbsp;·&nbsp; {x.category}
      </div>
      <h3>{x.title}</h3>
      <p>{x.description || x.topics}</p>
      <div className="meta">
        {x.papers.join(" / ")}{" "}
        {x.kind === "mock" ? " · " + x.count + " questions" : ""}
        {x.kind !== "note"
          ? " · " + Math.ceil(x.durationSeconds / 60) + " min"
          : ""}{" "}
        · {x.access}
      </div>
    </Link>
  );
}
export function Tiles({
  items,
  empty = "No materials here yet. Browse another topic or check back after the next release.",
}) {
  return items.length ? (
    <div className="grid">
      {items.map((x) => (
        <Tile key={x.id} x={x} />
      ))}
    </div>
  ) : (
    <div className="card">{empty}</div>
  );
}
