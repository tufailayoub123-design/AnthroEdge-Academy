import fs from "node:fs";
import assert from "node:assert/strict";
import { parseFile } from "../lib/imports.mjs";
import { total, validateRows } from "../lib/defaults.mjs";
const root = process.argv[2] || "../verify";
const read = (name) => fs.readFileSync(root + "/" + name);
let zipped = parseFile("both.zip", read("Mocks15-16.zip")).quizzes;
assert.equal(zipped.length, 2);
for (const n of [15, 16]) {
  const name = "Mock" + n + ".html",
    bytes = read(name);
  const src = JSON.parse(
    bytes.toString().split("const QUIZ = ")[1].split(";\n")[0],
  );
  for (const q of [
    parseFile(name, bytes).quizzes[0],
    zipped.find((q) => q.sourceId === src.id),
  ]) {
    assert.deepEqual(q.questions, src.questions);
    for (const k of Object.keys(src))
      assert.deepEqual(q[k === "id" ? "sourceId" : k], src[k]);
    assert.deepEqual(
      [
        q.questions.length,
        q.questions.filter((x) => x.passage?.table).length,
        q.durationSeconds,
        total(q),
      ],
      [100, 10, 7200, 200],
    );
    console.log(
      q.title,
      "100 questions, all 400 options, 100 keys, metadata, 10 passages with tables identical.",
      validateRows(q.questions, q).flat(),
    );
  }
}
