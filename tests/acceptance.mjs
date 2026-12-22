import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import fs from "node:fs";
import { zipSync, strToU8 } from "fflate";
import { handler } from "../lib/server.mjs";
import { cols, mapped, parseFile } from "../lib/imports.mjs";
import { base, validateRows } from "../lib/defaults.mjs";
const sql = new DatabaseSync(":memory:");
sql.exec(fs.readFileSync("drizzle/0000_academy.sql", "utf8"));
const objects = new Map();
const env = {
  ACADEMY_OWNER_EMAIL: "owner@example.test",
  DB: {
    prepare(s) {
      return {
        bind(...v) {
          const st = sql.prepare(s);
          return {
            first: () => st.get(...v),
            run: () => st.run(...v),
            all: () => ({ results: st.all(...v) }),
          };
        },
      };
    },
    batch(st) {
      sql.exec("BEGIN");
      try {
        st.map((x) => x.run());
        sql.exec("COMMIT");
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  },
  BUCKET: {
    put: (k, b) => objects.set(k, { body: b }),
    get: (k) => objects.get(k),
  },
};
let guest = "";
async function call(user, op, data = {}, code = 200, type) {
  let headers = {
    "Content-Type": type || "application/json",
    "X-Academy": "1",
  };
  if (user !== "guest") {
    headers["oai-authenticated-user-id"] = user;
    headers["oai-authenticated-user-email"] = user + "@example.test";
  }
  if (user === "guest") headers.cookie = guest;
  const r = await handler(
    new Request(
      "https://example.test/api?" + (op.startsWith("ticket") ? op : "op=" + op),
      op.startsWith("ticket")
        ? { headers }
        : { method: "POST", headers, body: type ? data : JSON.stringify(data) },
    ),
    env,
  );
  if (r.headers.get("set-cookie"))
    guest = r.headers.get("set-cookie").split(";")[0];
  const x = r.headers.get("content-type").includes("json")
    ? await r.json()
    : await r.arrayBuffer();
  assert.equal(
    r.status,
    code,
    user + " " + op + " " + JSON.stringify(x).slice(0, 100),
  );
  return x;
}
const admin = (...args) => call("owner", ...args),
  student = (...args) => call("learner", ...args),
  other = (...args) => call("other", ...args),
  evaluator = (...args) => call("grader", ...args);
assert.equal((await admin("init")).me.role, "owner");
assert.equal((await student("init")).me.role, "student");
await evaluator("init");
await admin("role", { id: "u:grader", role: "evaluator", active: true });
await other("admin", {}, 403);
await other("role", { role: "owner" }, 403);
await other("queue", {}, 403);
const file = fs.readFileSync("tests/answer.pdf");
await admin(
  "upload&purpose=material",
  strToU8("bad file"),
  400,
  "application/pdf",
);
const pdf = await admin(
  "upload&purpose=material",
  file,
  200,
  "application/pdf",
);
const note = await admin("store", {
  value: {
    ...base("note"),
    title: "Field records",
    file: pdf.id,
    topics: "Stone tools",
  },
});
assert.ok(!(await student("init")).items.some((i) => i.id === note.id));
await other("file", { id: pdf.id, resource: note.id }, 403);
await admin("status", { ids: [note.id], state: "published" });
const csv = parseFile("input.csv", fs.readFileSync("public/questions.csv"));
csv.rows[1][9] = "Z";
const questions = mapped(
  csv.rows,
  Object.fromEntries(cols.map((k, i) => [k, i])),
);
const mock = { ...base("mock"), title: "Acceptance sample", questions };
assert.equal(validateRows(questions, mock).filter((r) => r.length).length, 1);
await admin("store", { value: mock, imported: true }, 400);
questions[0].answer = 0;
questions[0].note = note.id;
const item = await admin("store", { value: mock, imported: true });
await admin("store", { value: mock, imported: true }, 409);
assert.equal(
  (await admin("admin")).resources.find((r) => r.id === item.id).data
    .questions[0].answer,
  0,
);
await admin("status", { ids: [item.id], state: "published" });
let init = await student("init");
assert.equal(
  init.items.filter((x) => [item.id, note.id].includes(x.id)).length,
  2,
);
assert(!JSON.stringify(init).includes(questions[0].explanation));
let t = await student("start", { id: item.id, mode: "practice" }),
  id = t.id;
assert.equal(t.questions[0].answer, undefined);
t = await student("save", { id, index: 0, choice: 0, confirm: true });
assert.equal(t.questions[0].answer, 0);
assert.equal(t.questions[0].note, note.id);
assert.equal((await student("read", { id: note.id })).file, pdf.id);
const link = await student("file", { id: pdf.id, resource: note.id });
assert.equal((await student(link.url.split("?")[1])).byteLength, file.length);
await other(link.url.split("?")[1], {}, 403);
t = await student("save", { id, index: 0, choice: 1, confirm: true });
assert.equal(t.answers[0].choice, 0);
await student("save", {
  id,
  index: 1,
  choice: (questions[1].answer + 1) % 4,
  confirm: true,
  marked: true,
});
t = await student("finish", { id });
assert.deepEqual(
  [
    t.score.correct,
    t.score.wrong,
    t.score.skipped,
    t.score.marks,
    t.score.total,
    t.score.accuracy,
  ],
  [1, 1, 1, 2, 6, 50],
);
console.log(
  "PASS • invalid CSV row, correction, duplicate prevention, private key preview, publication, PDF link and access check, first response, zero-based A, 2/6 and 50%",
);
t = await student("start", { id: item.id, mode: "exam" });
id = t.id;
await student("save", { id, index: 0, choice: 2 });
await student("save", { id, index: 0, choice: 0, marked: true });
const reload = await student("attempt", { id });
assert.equal(reload.deadline, t.deadline);
assert.equal(reload.answers[0].choice, 0);
assert(
  reload.questions.every((q) => !("answer" in q) && !("explanation" in q)),
);
await other("attempt", { id }, 403);
questions[0].answer = 1;
await admin("store", { id: item.id, version: 1, value: mock, publish: true });
sql
  .prepare("UPDATE attempts SET deadline=? WHERE id=?")
  .run(Date.now() - 1, id);
const timed = await student("save", { id, index: 0, choice: 1 });
assert.equal(timed.score.marks, 2);
assert.equal(timed.questions[0].answer, 0);
assert.deepEqual(timed.score, (await student("finish", { id })).score);
assert.equal(
  sql
    .prepare(
      "SELECT count(*) AS n FROM attempts WHERE id=? AND finished IS NOT NULL",
    )
    .get(id).n,
  1,
);
console.log(
  "PASS • persisted exam deadline and response, marked scoring, key withholding, old version, late answer rejected, idempotent timeout",
);
const g = await call("guest", "start", { id: "sample", mode: "practice" });
assert.equal((await call("guest", "attempt", { id: g.id })).id, g.id);
await call("guest", "start", { id: item.id, mode: "exam" }, 403);
const upload = await student(
  "upload&purpose=answer",
  file,
  200,
  "application/pdf",
);
const work = await student("writing", { id: "descent" });
id = work.id;
assert(!(await student("submission", { id })).task.model);
await student("write", { id, content: "", file: upload.id, submit: true });
assert.equal((await student("submission", { id })).state, "Pending");
await evaluator("submission", { id }, 403);
await admin("assign", { id, person: "u:grader" });
const f = await evaluator("file", { id: upload.id, submission: id });
assert.equal((await evaluator(f.url.split("?")[1])).byteLength, file.length);
await evaluator("grade", {
  id,
  comments: "Clarify the distinction.",
  marks: 7,
});
const result = await student("submission", { id });
assert(
  result.task.model &&
    result.grade.marks === 7 &&
    result.grade.comments === "Clarify the distinction.",
);
await other("submission", { id }, 403);
await other("grade", { id, marks: 10 }, 403);
await other("file", { id: upload.id, submission: id }, 403);
await other(f.url.split("?")[1], {}, 403);
const resubmit = await student("writing", { id: "descent", resubmit: true });
assert.equal((await student("submission", { id: resubmit.id })).previous, id);
console.log(
  "PASS • guest session, private PDF answer, evaluator assignment, grade, feedback and model release, history, cross-student denials, staff role gates",
);
for (const path of ["../x.html", "x.zip", "x.js", "/bad.html"])
  assert.throws(() =>
    parseFile("x.zip", zipSync({ [path]: strToU8("invalid") })),
  );
assert.throws(() =>
  parseFile(
    "x.html",
    strToU8('<script id="quiz-app">const QUIZ = {unquoted:42};</script>'),
  ),
);
console.log(
  "PASS • rejected unsafe ZIP paths, nested archive, script file and non-JSON literal",
);

await other("backup", {}, 403);
const today = init.today;
const d1 = await student("daily", { day: today.day, choice: 0 });
assert.equal((await student("daily", { day: today.day, choice: 1 })).choice, 0);
assert.equal((await student("init")).today.answer, d1.answer);
const backup = await admin("backup"),
  data = {};
for (const table of backup.tables) {
  let cursor = 0;
  data[table] = [];
  while (true) {
    const { rows } = await admin("backup", { table, cursor });
    if (!rows.length) break;
    cursor = rows.at(-1).backup_id;
    for (const { backup_id, ...row } of rows) data[table].push(row);
  }
}
let files = {
  "database.json": strToU8(
    JSON.stringify({ version: 1, now: backup.now, data }),
  ),
};
for (const upload of data.uploads) {
  const url = await admin("backup", { file: upload.id });
  files["objects/" + upload.id] = new Uint8Array(
    await admin(url.url.split("?")[1]),
  );
}
if (process.env.FIXTURE_ZIP)
  fs.writeFileSync(process.env.FIXTURE_ZIP, zipSync(files));
console.log(
  "PASS • persistent daily answer, owner-only paged backup and object retrieval",
);
