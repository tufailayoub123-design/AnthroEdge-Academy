import { unzipSync, strFromU8 } from "fflate";
import Papa from "papaparse";
import { ABC, base } from "./defaults.mjs";
const max = 12 * 1024 ** 2;
function check(
  ok,
  msg = "Unsupported quiz. Use the JSON or spreadsheet template.",
) {
  if (!ok) throw Error(msg);
}
export function unpack(bytes, office = false) {
  check(bytes.byteLength <= max, "File exceeds 12 MB");
  let total = 0,
    count = 0;
  const names = new Set();
  return unzipSync(bytes, {
    filter: (e) => {
      const n = e.name;
      check(
        !names.has(n) &&
          n.length < 300 &&
          !/(^\/|\\|:|\0|(?:^|\/)\.\.?(?:\/|$))/.test(n),
        "Unsafe or repeated archive path",
      );
      names.add(n);
      check(
        ++count <= (office ? 300 : 32) &&
          (total += e.originalSize) <= 24 * 1024 ** 2 &&
          e.originalSize <= max,
        "Archive exceeds file count or expanded size limits",
      );
      if (n.endsWith("/")) return false;
      check(
        (office
          ? /\.(xml|rels|jpeg|jpg|png|gif|emf|wmf|bin)$/i
          : /\.(html?|txt|md|json)$/i
        ).test(n),
        "Unsupported file or nested archive. Upload HTML, or use the JSON template.",
      );
      return office ? /\.(xml|rels)$/.test(n) : /\.html?$/i.test(n);
    },
  });
}
function fromObject(raw, legacy = false) {
  check(
    raw &&
      Array.isArray(raw.questions) &&
      raw.questions.length > 0 &&
      raw.questions.length <= 500,
  );
  if (legacy)
    check(
      [
        "id",
        "title",
        "subtitle",
        "intro",
        "durationSeconds",
        "marksPerCorrect",
        "negativeMarks",
      ].every((k) => Object.hasOwn(raw, k)) &&
        Object.keys(raw).every((k) =>
          [
            "id",
            "title",
            "subtitle",
            "intro",
            "durationSeconds",
            "marksPerCorrect",
            "negativeMarks",
            "questions",
          ].includes(k),
        ),
    );
  const { id, ...rest } = raw;
  const questions = raw.questions.map((x, i) => {
    check(
      x &&
        Array.isArray(x.options) &&
        x.options.length === 4 &&
        typeof x.stem === "string" &&
        x.options.every((s) => typeof s === "string"),
    );
    if (legacy)
      check(
        [
          "unit",
          "topic",
          "type",
          "difficulty",
          "explanation",
          "answer",
          "id",
        ].every((k) => Object.hasOwn(x, k)) &&
          Object.keys(x).every((k) =>
            [
              "unit",
              "topic",
              "type",
              "difficulty",
              "stem",
              "options",
              "answer",
              "explanation",
              "id",
              "passage",
            ].includes(k),
          ),
      );
    return { ...x, id: x.id ?? i + 1 };
  });
  return {
    ...base("mock"),
    description: raw.intro || "",
    ...rest,
    sourceId: raw.sourceId ?? id,
    kind: "mock",
    sample: false,
    questions,
  };
}
export function legacyHTML(html) {
  const matches = [
    ...html.matchAll(
      /<script\b[^>]*\bid\s*=\s*["']quiz-app["'][^>]*>([\s\S]*?)<\/script\s*>/gi,
    ),
  ];
  check(
    matches.length === 1,
    "Expected one quiz-app script. Use the JSON template for other formats.",
  );
  let s = matches[0][1].replace(
    /^\s*(?:['"]use strict['"];?\s*)?const\s+QUIZ\s*=\s*/,
    "",
  );
  check(s.startsWith("{") && s !== matches[0][1]);
  let quote = false,
    d = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote && c === "\\") {
      i++;
      continue;
    }
    if (c === '"') quote = !quote;
    if (quote) continue;
    if (c === "{") d++;
    if (c === "}" && --d === 0) {
      check(/^\s*(?:;|$)/.test(s.slice(i + 1)));
      return fromObject(JSON.parse(s.slice(0, i + 1)), true);
    }
  }
  throw Error("No complete JSON object. Please use the JSON template.");
}
export function parseFile(name, bytes) {
  check(bytes.byteLength <= max, "File exceeds 12 MB");
  if (/\.zip$/i.test(name)) {
    const files = Object.values(unpack(bytes));
    check(
      files.length,
      "The archive contains no HTML quizzes. Try the JSON template.",
    );
    return { quizzes: files.map((b) => legacyHTML(strFromU8(b))) };
  }
  if (/\.html?$/i.test(name))
    return { quizzes: [legacyHTML(strFromU8(bytes))] };
  if (/\.json$/i.test(name)) {
    const obj = JSON.parse(strFromU8(bytes));
    if (obj.questions) return { quizzes: [fromObject(obj)] };
    check(Array.isArray(obj) && obj.length);
    if (obj[0].options)
      return { quizzes: [fromObject({ title: name, questions: obj })] };
    return {
      rows: [
        Object.keys(obj[0]),
        ...obj.map((q) => Object.keys(obj[0]).map((k) => q[k])),
      ],
    };
  }
  if (/\.csv$/i.test(name))
    return {
      rows: Papa.parse(strFromU8(bytes), { skipEmptyLines: "greedy" }).data,
    };
  check(/\.xlsx$/i.test(name), "Select CSV, XLSX, JSON, quiz HTML or ZIP.");
  const files = unpack(bytes, true),
    shared = xml(files["xl/sharedStrings.xml"]).getElementsByTagName("si");
  const sheet = files["xl/worksheets/sheet1.xml"];
  check(sheet, "Use the first worksheet in the XLSX template.");
  return {
    rows: [...xml(sheet).getElementsByTagName("row")]
      .map((r) => {
        let row = [];
        for (let c of r.getElementsByTagName("c")) {
          const idx =
            [...c.getAttribute("r").replace(/\d/g, "")].reduce(
              (a, k) => a * 26 + k.charCodeAt(0) - 64,
              0,
            ) - 1;
          check(idx >= 0 && idx < 150, "Too many columns");
          const v = c.getElementsByTagName("v")[0]?.textContent || "";
          row[idx] =
            c.getAttribute("t") === "s"
              ? shared[Number(v)]?.textContent
              : c.getAttribute("t") === "inlineStr"
                ? c.textContent
                : v;
        }
        return row;
      })
      .filter((r) => r.some(Boolean)),
  };
}
function xml(data) {
  const s = data ? strFromU8(data) : "<blank/>";
  check(!/<!DOCTYPE|<!ENTITY/i.test(s), "Invalid XML");
  return new DOMParser().parseFromString(s, "application/xml");
}
export function docText(b) {
  const doc = xml(unpack(b, true)["word/document.xml"]);
  const lines = [...doc.getElementsByTagName("w:p")].map(
    (p) =>
      (p
        .getElementsByTagName("w:pStyle")[0]
        ?.getAttribute("w:val")
        ?.startsWith("Heading")
        ? "## "
        : "") +
      [...p.getElementsByTagName("w:t")].map((e) => e.textContent).join(""),
  );
  check(lines.some(Boolean), "No readable paragraphs found. Try PDF.");
  return lines.join("\n");
}
export const cols =
  "unit topic type difficulty stem A B C D answer explanation marks note page passage table".split(
    " ",
  );
export function mapped(rows, mapping) {
  return rows.slice(1).map((row, i) => {
    const get = (k) => String(row[mapping[k]] ?? "");
    let table;
    if (get("table")) {
      try {
        table = JSON.parse(get("table"));
      } catch {
        table = "invalid";
      }
    }
    return {
      id: i + 1,
      stem: get("stem"),
      unit: get("unit"),
      topic: get("topic"),
      type: get("type") || "Single best answer",
      difficulty: get("difficulty") || "Moderate",
      options: [...ABC].map(get),
      answer: ABC.split("").indexOf(get("answer").trim().toUpperCase()),
      explanation: get("explanation"),
      marks: get("marks") ? Number(get("marks")) : undefined,
      note: get("note"),
      page: +get("page") || 1,
      passage:
        get("passage") || table ? { text: get("passage"), table } : undefined,
    };
  });
}
