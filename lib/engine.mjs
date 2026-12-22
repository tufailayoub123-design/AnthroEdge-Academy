import { total, validateRows } from "./defaults.mjs";
export function need(ok, message = "Access denied", status = 403) {
  if (!ok) throw Object.assign(Error(message), { status });
}
export function validate(v) {
  need(
    ["note", "mock", "writing"].includes(v.kind) &&
      v.title?.trim() &&
      v.papers?.length,
    "Enter a title and choose a paper.",
    400,
  );
  if (v.kind === "note" && v.previewPages)
    need(
      Number.isInteger(v.previewPages) &&
        v.previewPages >= 0 &&
        v.previewPages < 1001,
      "Enter a whole number of preview pages.",
      400,
    );
  if (v.kind === "mock" && v.attemptLimit)
    need(
      Number.isInteger(v.attemptLimit) && v.attemptLimit >= 0,
      "Invalid attempt limit.",
      400,
    );
  if (v.kind !== "note")
    need(
      Number.isInteger(v.durationSeconds) &&
        v.durationSeconds > 0 &&
        v.durationSeconds <= 86400,
      "Invalid duration",
      400,
    );
  if (v.kind === "mock") {
    need(
      v.release !== "Scheduled" ||
        (Number.isFinite(v.releaseAt) && v.releaseAt > 0),
      "Choose a solution release date.",
      400,
    );
    need(
      v.questions.length > 0 && v.questions.length <= 500,
      "Include 1–500 questions",
      400,
    );
    need(
      [v.marksPerCorrect, v.negativeMarks].every(
        (n) => Number.isFinite(n) && n >= 0 && n <= 1000,
      ) && v.marksPerCorrect > 0,
      "Invalid score settings",
      400,
    );
    const err = validateRows(v.questions, v);
    need(
      !err.flat().length,
      "Check rows " +
        err
          .map((e, i) => (e.length ? i + 1 : ""))
          .filter(Boolean)
          .join(", "),
      400,
    );
  } else need(v.body?.trim() || v.file, "Add your material", 400);
  if (v.kind === "writing")
    need(
      v.marks > 0 && v.words > 0 && v.rubric,
      "Enter marks, word limit and rubric",
      400,
    );
  if (v.kind === "writing" && v.groups?.length) {
    let marks = 0,
      words = 0;
    for (const g of v.groups) {
      const count = g.questions.split("\n").filter((s) => s.trim()).length;
      need(
        g.title &&
          g.choose <= count &&
          [g.choose, g.marks, g.words].every(
            (x) => Number.isInteger(x) && x > 0,
          ),
        "Check section prompts, choices, words and marks.",
        400,
      );
      marks += g.choose * g.marks;
      words += g.choose * g.words;
    }
    need(
      v.marks === marks && v.words === words,
      "Check calculated section totals.",
      400,
    );
  }
  if (v.year)
    need(
      v.source?.startsWith("https://") && v.verified,
      "Verify the source before labelling a past question.",
      400,
    );
  if (v.access === "Paid")
    need(
      Number.isInteger(v.price) && v.price > 0 && v.price <= 100000,
      "Use a whole INR price.",
      400,
    );
}
export function score(test, answers) {
  const out = {
    marks: 0,
    total: total(test),
    correct: 0,
    wrong: 0,
    skipped: 0,
    units: {},
  };
  for (const [i, q] of test.questions.entries()) {
    const u = (out.units[q.unit] ??= { correct: 0, count: 0 });
    u.count++;
    const a = answers[i]?.choice;
    if (a == null) out.skipped++;
    else if (a === q.answer) {
      out.correct++;
      u.correct++;
      out.marks += q.marks ?? test.marksPerCorrect;
    } else {
      out.wrong++;
      out.marks -= test.negativeMarks;
    }
  }
  out.marks = Math.round(out.marks * 100) / 100;
  out.attempted = out.correct + out.wrong;
  out.accuracy = out.attempted
    ? Math.round((1000 * out.correct) / out.attempted) / 10
    : 0;
  return out;
}
export function visible(test, a) {
  let released = Boolean(
    a.finished &&
    (test.release !== "Scheduled" || Date.now() >= test.releaseAt) &&
    test.release !== "Manual",
  );
  const questions = test.questions.map((q, i) => {
    const open = released || (a.mode === "practice" && a.answers[i]?.confirmed);
    const { answer, explanation, ...safe } = q;
    return open ? q : safe;
  });
  return {
    ...a,
    questions,
    released,
    title: test.title,
    exportPDF: test.exportPDF && released,
    language: test.language,
    marksPerCorrect: test.marksPerCorrect,
    negativeMarks: test.negativeMarks,
    server: Date.now(),
    total: total(test),
    instructions: test.instructions,
    solution: released ? test.solution : null,
    questionPaper: test.questionPaper,
  };
}
export function catalog(v) {
  const {
    title,
    description,
    papers,
    topics,
    category,
    sample,
    access,
    language,
    kind,
    durationSeconds,
    marks,
    words,
    year,
    session,
    shift,
    source,
    author,
    cover,
    tags,
    revision,
    series,
    price,
    bundle,
    attemptLimit,
    availableUntil,
    instructions,
    sections,
  } = v;
  return {
    title,
    description,
    papers,
    topics,
    category,
    sample,
    access,
    language,
    kind,
    durationSeconds,
    marks,
    words,
    year,
    session,
    shift,
    source,
    author,
    cover,
    tags,
    revision,
    series,
    price,
    bundle,
    attemptLimit,
    availableUntil,
    instructions,
    sections,
    ...(kind === "mock"
      ? {
          count: v.questions.length,
          marks: total(v),
          difficulties: [...new Set(v.questions.map((q) => q.difficulty))],
          types: [...new Set(v.questions.map((q) => q.type))],
          marksPerCorrect: v.marksPerCorrect,
          negativeMarks: v.negativeMarks,
          release: v.release,
          releaseAt: v.releaseAt,
        }
      : {}),
  };
}
