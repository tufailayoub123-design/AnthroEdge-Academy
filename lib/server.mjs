import { ownerDashboard, FILTER_KEY, dashboardFilters } from "./owner-dashboard.mjs";
import { daily } from "./daily.mjs";
import { defaults } from "./defaults.mjs";
import { seed } from "./seed.mjs";
import { validate, need, score, visible, catalog } from "./engine.mjs";
const J = JSON.stringify,
  P = JSON.parse,
  uuid = () => crypto.randomUUID();
const iso = () => Date.now();
const hash = async (s) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  )
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
const listSQL =
  "SELECT r.*,v.data FROM resources r JOIN versions v ON v.resource=r.id AND v.version=r.current ";
const h = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex",
};
const types = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export async function handler(request, env) {
  const now = iso(),
    url = new URL(request.url);
  const stmt = (s, ...vals) => env.DB.prepare(s).bind(...vals),
    get = (...a) => stmt(...a).first(),
    run = (...a) => stmt(...a).run(),
    all = async (...a) => (await stmt(...a).all()).results,
    batch = (ss) => env.DB.batch(ss);
  const hdr = (k) => request.headers.get(k);
  let cookie = "";
  const json = (x, status = 200) =>
    Response.json(x, {
      status,
      headers: { ...h, ...(cookie ? { "Set-Cookie": cookie } : {}) },
    });
  try {
    const ip = hdr("cf-connecting-ip") || "local";
    async function rate(label, cap) {
      const k = label + ":" + ip + ":" + Math.floor(now / 60000);
      const row = await get(
        "INSERT INTO throttle VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET hits=hits+1 RETURNING hits",
        k,
        now + 120000,
      );
      need(row.hits <= cap, "Please wait a minute and try again.", 429);
    }
    const who = hdr("oai-authenticated-user-id"),
      email = hdr("oai-authenticated-user-email")?.toLowerCase(),
      logged = !!(who && email);
    const prior = hdr("cookie")?.match(
      /(?:^|;\s*)ae_guest=([a-f0-9-]{36})(?:;|$)/,
    )?.[1];
    const guest = prior || uuid();
    if (!prior && !logged)
      cookie =
        "ae_guest=" +
        guest +
        "; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000" +
        (url.protocol === "https:" ? "; Secure" : "");
    const uid = logged ? "u:" + who : "g:" + guest;
    let me = logged ? await get("SELECT * FROM people WHERE id=?", uid) : null;
    if (logged && !me) {
      await run(
        "INSERT OR IGNORE INTO people(id,email,name,joined) VALUES (?,?,?,?)",
        uid,
        email,
        email.split("@")[0],
        now,
      );
      me = await get("SELECT * FROM people WHERE id=?", uid);
    }
    need(!me || me.active);
    if (
      logged &&
      me.role !== "owner" &&
      env.ACADEMY_OWNER_EMAIL?.toLowerCase() === email
    ) {
      await run(
        "UPDATE OR IGNORE people SET role='owner' WHERE id=? AND NOT EXISTS (SELECT 1 FROM people WHERE role='owner')",
        uid,
      );
      me = await get("SELECT * FROM people WHERE id=?", uid);
    }
    const owner = me?.role === "owner",
      editor = owner || me?.role === "editor",
      evaluator = owner || me?.role === "evaluator";
    const log = (act, t = "") =>
      run(
        "INSERT INTO events(uid,action,target,created) VALUES(?,?,?,?)",
        uid,
        act,
        String(t),
        now,
      );
    if (request.method === "GET") {
      const ticket = await get(
        "SELECT * FROM tickets JOIN uploads ON tickets.file=uploads.id WHERE tickets.id=? AND tickets.uid=? AND expires>?",
        url.searchParams.get("ticket") || "",
        uid,
        now,
      );
      need(ticket);
      const obj = await env.BUCKET.get(ticket.file);
      need(obj, "File unavailable", 404);
      return new Response(obj.body, {
        headers: {
          ...h,
          "Content-Type": ticket.type,
          "Content-Disposition":
            (ticket.download ? "attachment" : "inline") +
            '; filename="material.' +
            ticket.type.split("/")[1] +
            '"',
          "Content-Security-Policy": "default-src 'none'; sandbox",
        },
      });
    }
    const action = url.searchParams.get("op");
    if (action === "webhook") {
      return json(await webhook(request, env, run));
    }
    need(!hdr("origin") || new URL(hdr("origin")).host === url.host);
    need(hdr("x-academy") === "1");
    await rate(
      action === "contact" ? "message" : "api",
      action === "contact" ? 6 : 450,
    );
    if (action === "upload") {
      await rate("upload", 30);
      const purpose = url.searchParams.get("purpose");
      need(
        logged &&
          ((editor && purpose === "material") ||
            (evaluator && purpose === "feedback") ||
            purpose === "answer"),
      );
      const type = hdr("content-type");
      need(
        types.includes(type) && Number(hdr("content-length") || 0) <= 12582912,
        "Upload PDF, JPEG, PNG or WebP up to 12 MB.",
        400,
      );
      const bytes = new Uint8Array(await request.arrayBuffer()),
        hex = Array.from(bytes.slice(0, 12))
          .map((x) => x.toString(16).padStart(2, "0"))
          .join("");
      need(
        bytes.length > 16 &&
          bytes.length <= 12582912 &&
          [
            hex.startsWith("ffd8ff"),
            hex.startsWith("89504e470d0a1a0a"),
            hex.startsWith("52494646") && hex.endsWith("57454250"),
            hex.startsWith("255044462d"),
          ][types.indexOf(type)],
        "File type or size does not match. Try another file.",
        400,
      );
      const id = uuid();
      await env.BUCKET.put(id, bytes);
      await run(
        "INSERT INTO uploads VALUES(?,?,?,?,?,?)",
        id,
        uid,
        type,
        (url.searchParams.get("name") || "upload").slice(0, 150),
        purpose,
        now,
      );
      return json({ id, type });
    }
    need(
      hdr("content-type")?.startsWith("application/json") &&
        Number(hdr("content-length") || 0) <= 1600000,
      "Expected JSON up to 1.6 MB.",
      400,
    );
    let b;
    try {
      const body = await request.text();
      need(new TextEncoder().encode(body).length <= 1600000,"Expected JSON up to 1.6 MB.",400);
      b = JSON.parse(body);
    } catch (error) { if (error.status) throw error; need(false,"Invalid JSON",400); }
    need(b && typeof b === "object" && !Array.isArray(b),"Expected a JSON object",400);
    const id = String(b.id || "");
    if (action === "owner-dashboard") return json(await ownerDashboard({me,all,get,now},b));
    const resource = async (rid) => {
      const r = await get(listSQL + "WHERE r.id=?", rid);
      need(r, "Resource not found", 404);
      return { ...r, data: P(r.data) };
    };
    const version = async (r) => {
      const z = await get(
        "SELECT data FROM versions WHERE resource=? AND version=?",
        r.resource,
        r.version,
      );
      need(z);
      return P(z.data);
    };
    const paid =
      env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") &&
      !!env.RAZORPAY_KEY_SECRET &&
      !!env.RAZORPAY_WEBHOOK_SECRET;
    const can = async (r) =>
      editor ||
      (r.state === "published" &&
        (!r.data.availableUntil || now < r.data.availableUntil) &&
        (r.data.access === "Free" ||
          (logged &&
            (r.data.access === "Members" ||
              (r.data.access === "Paid" &&
                !!(await get(
                  "SELECT id FROM orders WHERE uid=? AND product=? AND state='paid' AND expires>?",
                  uid,
                  r.data.bundle || r.id,
                  now,
                )))))));
    const requireFile = async (f, purpose) => {
      if (!f) return;
      const o = await get("SELECT * FROM uploads WHERE id=?", f);
      need(
        o &&
          o.purpose === purpose &&
          (o.uid === uid || (purpose === "material" && editor)),
        "Missing or unauthorized file",
        400,
      );
    };
    const testFor = async (a) => {
      let v = await version(a);
      if (a.selected && P(a.selected)) {
        const idx = P(a.selected);
        v.questions = idx.map((i) => v.questions[i]);
      }
      return v;
    };
    const finish = async (a, t) => {
      if (!a.finished) {
        const responses = P(a.answers);
        if (a.mode === "practice")
          for (const x of Object.values(responses))
            if (!x.confirmed) x.choice = null;
        const result = score(t, responses);
        await run(
          "UPDATE attempts SET finished=?,score=?,answers=? WHERE id=? AND finished IS NULL AND seq=?",
          Math.min(now, a.deadline),
          J(result),
          J(responses),
          a.id,
          a.seq,
        );
        a = await get("SELECT * FROM attempts WHERE id=?", a.id);
        if (!a.finished) return finish(a, t);
      }
      return a;
    };
    const ownAttempt = async (aid) => {
      const a = await get(
        "SELECT * FROM attempts WHERE id=? AND uid=?",
        aid,
        uid,
      );
      need(a);
      return a;
    };
    const sendAttempt = async (a, t) => {
      const data = visible(t, {
        ...a,
        answers: P(a.answers),
        score: P(a.score),
      });
      return json(data);
    };
    const prompt = daily(now);
    if (action === "daily") {
      need(
        Number.isInteger(b.choice) &&
          b.choice >= 0 &&
          b.choice <= 3 &&
          b.day === prompt.day,
        "Reload the daily question.",
        400,
      );
      const key = "daily:" + prompt.day;
      await run(
        "INSERT OR IGNORE INTO private_state VALUES(?,?,?,?)",
        uid,
        key,
        J(b.choice),
        now,
      );
      const choice = P(
        (
          await get(
            "SELECT data FROM private_state WHERE uid=? AND k=?",
            uid,
            key,
          )
        ).data,
      );
      return json({ ...prompt, choice });
    }
    if (action === "init") {
      if (!(await get("SELECT k FROM settings WHERE k='seed'"))) {
        const ops = [];
        for (const [key, v] of Object.entries(seed)) {
          ops.push(
            stmt(
              "INSERT OR IGNORE INTO resources VALUES(?,?,1,'published',0,?,NULL)",
              key,
              v.kind,
              now,
            ),
            stmt(
              "INSERT OR IGNORE INTO versions VALUES(?,1,?,?)",
              key,
              J(v),
              now,
            ),
          );
        }
        ops.push(stmt("INSERT OR IGNORE INTO settings VALUES('seed','true')"));
        await batch(ops);
      }
      await run(
        "UPDATE resources SET state='published' WHERE state='scheduled' AND due<=?",
        now,
      );
      if (Math.random() < 0.05)
        await batch([
          stmt("DELETE FROM tickets WHERE expires<?", now),
          stmt("DELETE FROM throttle WHERE expires<?", now),
        ]);
      const custom = await get("SELECT data FROM settings WHERE k='home'");
      const items = (
        await all(listSQL + "WHERE state='published' ORDER BY changed DESC")
      )
        .map((r) => ({ id: r.id, ...catalog(P(r.data)) }))
        .filter((r) => !r.availableUntil || r.availableUntil > now);
      let attempts = await all(
        "SELECT * FROM attempts WHERE uid=? ORDER BY started DESC LIMIT 100",
        uid,
      );
      for (const [k, a] of attempts.entries())
        if (!a.finished && a.deadline <= now)
          attempts[k] = await finish(a, await testFor(a));
      const saved = await all(
        "SELECT * FROM private_state WHERE uid=? ORDER BY changed DESC",
        uid,
      );
      const submissions = await all(
        "SELECT id,resource,state,modified FROM submissions WHERE uid=? ORDER BY modified DESC",
        uid,
      );
      const response = saved.find((x) => x.k === "daily:" + prompt.day);
      const today = response
        ? { ...prompt, choice: P(response.data) }
        : { day: prompt.day, stem: prompt.stem, options: prompt.options };
      return json({
        today,
        settings: { ...defaults, ...(custom ? P(custom.data) : {}) },
        items,
        me,
        paid: !!paid,
        saved: Object.fromEntries(saved.map((x) => [x.k, P(x.data)])),
        submissions,
        attempts: attempts.map((a) => ({
          ...a,
          score: P(a.score),
          answers: P(a.answers),
        })),
        guestProgress: !!(
          logged &&
          prior &&
          (await get("SELECT id FROM attempts WHERE uid=?", "g:" + prior))
        ),
        receipts: logged
          ? await all(
              "SELECT * FROM orders WHERE uid=? AND state!='pending'",
              uid,
            )
          : [],
      });
    }
    if (action === "claim") {
      need(logged && prior);
      await run(
        "UPDATE OR IGNORE attempts SET uid=? WHERE uid=?",
        uid,
        "g:" + prior,
      );
      await run(
        "UPDATE OR IGNORE private_state SET uid=? WHERE uid=?",
        uid,
        "g:" + prior,
      );
      cookie = "ae_guest=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax";
      return json({ ok: true });
    }
    if (action === "profile") {
      need(me && b.name?.trim());
      await run(
        "UPDATE people SET name=? WHERE id=?",
        b.name.trim().slice(0, 70),
        uid,
      );
      return json({ ok: true });
    }
    if (action === "remember" && id.startsWith("owner-dashboard:")) {
      need(owner,"Owner access required");
      need(id === FILTER_KEY,"Unknown owner preference",400);
      dashboardFilters(b.value,now);
    }
    if (action === "remember") {
      need(
        !id.startsWith("daily:") &&
          id.length > 0 &&
          id.length < 120 &&
          J(b.value).length < 70000,
        "Invalid study data",
        400,
      );
      await run(
        "INSERT OR REPLACE INTO private_state VALUES(?,?,?,?)",
        uid,
        id,
        J(b.value),
        now,
      );
      return json({ ok: true });
    }
    if (action === "contact") {
      need(
        b.message?.trim() && b.message.length < 5000,
        "Please enter a message",
        400,
      );
      await run(
        "INSERT INTO inbox VALUES(?,?,?,?,?,?,0)",
        uuid(),
        b.context ? "Correction" : "Contact",
        uid,
        b.message,
        b.context || email || "",
        now,
      );
      return json({ ok: true });
    }
    if (action === "read") {
      const r = await resource(id),
        v = r.data;
      need(v.kind !== "mock");
      if (!(await can(r))) {
        need(
          r.state === "published" && v.kind === "note" && +v.previewPages > 0,
          "Sign in or request access to this material.",
        );
        return json({
          ...catalog(v),
          preview: true,
          body:
            v.body.split("\n---\n").slice(0, +v.previewPages).join("\n---\n") ||
            (v.previewFile ? "" : "This file requires access."),
          file: v.previewFile,
        });
      }
      if (v.kind === "writing") delete v.model;
      await log("read", id);
      return json({ ...v, version: r.current });
    }
    if (action === "file") {
      const f = await get("SELECT * FROM uploads WHERE id=?", id);
      need(f);
      let ok =
        (editor && f.purpose === "material") || (logged && f.uid === uid);
      if (b.submission) {
        const sub = await get(
          "SELECT * FROM submissions WHERE id=?",
          b.submission,
        );
        ok =
          sub &&
          (sub.uid === uid || owner || (evaluator && sub.evaluator === uid)) &&
          [sub.file, P(sub.grade)?.file].includes(id);
      } else if (b.attempt) {
        const a = await ownAttempt(b.attempt),
          t = await testFor(a);
        ok =
          t.questionPaper === id ||
          t.questions.some((q) => q.image === id) ||
          (t.solution === id && visible(t, a).released);
      } else if (b.resource) {
        const r = await resource(b.resource),
          v = r.data;
        ok =
          ok ||
          (r.state === "published" && [v.cover, v.previewFile].includes(id)) ||
          ((await can(r)) &&
            [v.file, v.diagram, v.questionPaper].includes(id) &&
            (!b.download || v.download));
      }
      need(ok);
      const ticket = uuid();
      await run(
        "INSERT INTO tickets VALUES(?,?,?,?,?)",
        ticket,
        uid,
        id,
        now + 300000,
        b.download ? 1 : 0,
      );
      return json({ url: "/api?ticket=" + ticket, type: f.type });
    }
    if (action === "start") {
      const r = await resource(id),
        v = r.data,
        mode = b.mode;
      need(
        v.kind === "mock" &&
          (await can(r)) &&
          ["practice", "exam"].includes(mode),
      );
      need(logged || v.sample, "Please sign in to save your work.");
      need(
        mode !== "practice" ||
          !["Scheduled", "Manual"].includes(v.release) ||
          (v.release === "Scheduled" && v.releaseAt <= now),
        "Practice opens when solutions are released.",
      );
      let a = await get(
        "SELECT * FROM attempts WHERE uid=? AND resource=? AND mode=? AND finished IS NULL",
        uid,
        id,
        mode,
      );
      if (a && a.deadline <= now) {
        await finish(a, await testFor(a));
        a = null;
      }
      if (!a) {
        const n = await get(
          "SELECT count(*) AS n FROM attempts WHERE uid=? AND resource=?",
          uid,
          id,
        );
        need(!v.attemptLimit || n.n < v.attemptLimit, "Attempt limit reached.");
        let selected = null,
          ver = r.current;
        if (b.retry) {
          const old = await ownAttempt(b.retry),
            t = await testFor(old);
          need(
            old.resource === id &&
              old.finished &&
              visible(t, old).released &&
              mode === "practice",
          );
          const answers = P(old.answers),
            orig = P(old.selected);
          selected = t.questions.flatMap((q, i) =>
            answers[i]?.choice !== q.answer ? [orig?.[i] ?? i] : [],
          );
          ver = old.version;
        } else if (mode === "practice" && (b.topic || b.difficulty || b.type)) {
          selected = v.questions.flatMap((q, i) =>
            (!b.topic || q.topic === b.topic) &&
            (!b.difficulty || q.difficulty === b.difficulty) &&
            (!b.type || q.type === b.type)
              ? [i]
              : [],
          );
        }
        need(
          !selected || selected.length,
          "No matching questions. Adjust the filters.",
          400,
        );
        await run(
          "INSERT OR IGNORE INTO attempts(id,uid,resource,version,mode,started,deadline,selected) VALUES(?,?,?,?,?,?,?,?)",
          uuid(),
          uid,
          id,
          ver,
          mode,
          now,
          now + v.durationSeconds * 1000,
          J(selected),
        );
        a = await get(
          "SELECT * FROM attempts WHERE uid=? AND resource=? AND mode=? AND finished IS NULL",
          uid,
          id,
          mode,
        );
      }
      return sendAttempt(a, await testFor(a));
    }
    if (["attempt", "save", "finish"].includes(action)) {
      let a = await ownAttempt(id),
        t = await testFor(a);
      if (!a.finished && now < a.deadline && action === "save") {
        const ans = P(a.answers),
          i = b.index;
        need(
          Number.isInteger(i) &&
            !!t.questions[i] &&
            (b.choice === null ||
              (Number.isInteger(b.choice) && b.choice >= 0 && b.choice <= 3)),
          "Invalid response",
          400,
        );
        const old = ans[i] || {},
          practice = a.mode === "practice";
        ans[i] = {
          choice: practice && old.confirmed ? old.choice : b.choice,
          confirmed:
            practice && !!(old.confirmed || (b.confirm && b.choice !== null)),
          marked: !!b.marked,
          book: !!b.book,
          visited: true,
        };
        const row = await get(
          "UPDATE attempts SET answers=?,seq=seq+1 WHERE id=? AND finished IS NULL AND seq=? RETURNING *",
          J(ans),
          id,
          a.seq,
        );
        need(
          row,
          "This attempt changed in another tab. Refresh to continue.",
          409,
        );
        a = row;
      }
      if (!a.finished && (a.deadline <= now || action === "finish"))
        a = await finish(a, t);
      return sendAttempt(a, t);
    }

    if (action === "writing") {
      need(logged);
      const r = await resource(id);
      need(r.kind === "writing" && (await can(r)));
      let s = await get(
        "SELECT * FROM submissions WHERE uid=? AND resource=? ORDER BY modified DESC LIMIT 1",
        uid,
        id,
      );
      if (
        s &&
        b.restart &&
        s.state === "Draft" &&
        s.started + r.data.durationSeconds * 1000 <= now &&
        !s.file &&
        !s.content
      ) {
        await run("DELETE FROM submissions WHERE id=? AND state='Draft'", s.id);
        s = null;
      }
      if (!s || (b.resubmit && s.state === "Graded")) {
        const key = uuid();
        await run(
          "INSERT INTO submissions VALUES (?,?,?,?,?,?,'Draft',NULL,'',NULL,NULL,?)",
          key,
          uid,
          id,
          r.current,
          now,
          now,
          s?.id || null,
        );
        s = await get("SELECT * FROM submissions WHERE id=?", key);
      }
      return json({ id: s.id });
    }
    if (action === "submission") {
      const s = await get("SELECT * FROM submissions WHERE id=?", id);
      need(s && (s.uid === uid || owner || (evaluator && s.evaluator === uid)));
      const task = await version(s);
      if (
        s.uid === uid &&
        s.state !== "Graded" &&
        !(s.state === "Pending" && task.release === "Submission")
      )
        delete task.model;
      const assignee = s.evaluator
        ? await get("SELECT name FROM people WHERE id=?", s.evaluator)
        : null;
      return json({
        ...s,
        grade: P(s.grade),
        task,
        assignee: assignee?.name,
        deadline: s.started + task.durationSeconds * 1000,
      });
    }
    if (action === "write") {
      const s = await get(
        "SELECT * FROM submissions WHERE id=? AND uid=?",
        id,
        uid,
      );
      need(s && s.state === "Draft");
      const task = await version(s);
      const expired = now > s.started + task.durationSeconds * 1000 + 3000;
      if (!expired) await requireFile(b.file, "answer");
      const body = expired ? s.content : b.content,
        file = expired ? s.file : b.file;
      need(
        typeof body === "string" && body.length < 150000,
        "Response too long",
        400,
      );
      if (b.submit || expired)
        need(
          body.trim() || file,
          "Add an answer or start a new task after timeout.",
          400,
        );
      if (task.groups?.length && body) {
        let responses;
        try {
          responses = JSON.parse(body);
        } catch {}
        need(
          responses &&
            typeof responses === "object" &&
            Object.values(responses).every((s) => typeof s === "string"),
          "Invalid response format.",
          400,
        );
        if (b.submit && !expired && !file)
          task.groups.forEach((g, i) => {
            const attempted = g.questions
              .split("\n")
              .filter((x) => x.trim())
              .filter((_, j) => responses[i + "-" + j]?.trim()).length;
            need(
              attempted === g.choose,
              "Answer " + g.choose + " in " + g.title + ".",
              400,
            );
          });
      }
      const state = b.submit || expired ? "Pending" : "Draft";
      await run(
        "UPDATE submissions SET content=?,file=?,modified=?,state=? WHERE id=? AND state='Draft'",
        body,
        file || null,
        now,
        state,
        id,
      );
      return json({ state });
    }
    if (action === "queue") {
      need(evaluator);
      const queue = await all(
        "SELECT s.*, p.name FROM submissions s JOIN people p ON s.uid=p.id WHERE s.state!='Draft' AND (?=1 OR s.evaluator=?) ORDER BY modified DESC",
        +owner,
        uid,
      );
      return json({
        queue,
        evaluators: await all(
          "SELECT id,name FROM people WHERE active=1 AND role IN ('owner','evaluator')",
        ),
      });
    }
    if (action === "assign") {
      need(
        owner &&
          (await get(
            "SELECT id FROM people WHERE id=? AND role IN ('owner','evaluator') AND active=1",
            b.person,
          )),
      );
      await run(
        "UPDATE submissions SET evaluator=? WHERE id=? AND state='Pending'",
        b.person,
        id,
      );
      await log(action, id);
      return json({ ok: true });
    }
    if (action === "grade") {
      const s = await get(
        "SELECT * FROM submissions WHERE id=? AND state='Pending'",
        id,
      );
      need(
        evaluator && s && (owner || s.evaluator === uid) && s.uid !== uid,
        "Use a different evaluator for your own answer.",
      );
      const task = await version(s);
      need(
        Number.isFinite(b.marks) &&
          b.marks >= 0 &&
          b.marks <= task.marks &&
          b.comments?.trim(),
        "Check marks and comments",
        400,
      );
      await requireFile(b.file, "feedback");
      await run(
        "UPDATE submissions SET grade=?,state='Graded',modified=?,evaluator=? WHERE id=? AND state='Pending'",
        J({ marks: b.marks, comments: b.comments, file: b.file || null }),
        now,
        uid,
        id,
      );
      await log(action, id);
      return json({ ok: true });
    }
    if (action === "order") {
      const r = await resource(id);
      need(
        logged && paid && r.state === "published" && r.data.access === "Paid",
      );
      const product = r.data.bundle || id,
        amount = r.data.price * 100;
      const ord = await razor(env, "payment_links", {
        amount,
        currency: "INR",
        description: r.data.title.slice(0, 120),
        reference_id: uuid(),
        notify: { sms: false, email: false },
      });
      await run(
        "INSERT INTO orders VALUES(?,?,?,?,?,'pending',NULL,?)",
        ord.id,
        uid,
        product,
        amount,
        now + 86400000 * (+r.data.days || 365),
        now,
      );
      return json({ url: ord.short_url });
    }
    if (action === "refund") {
      need(owner && paid);
      const o = await get(
        "SELECT * FROM orders WHERE id=? AND state='paid'",
        id,
      );
      need(o);
      await razor(env, "payments/" + o.payment + "/refund", {
        amount: o.amount,
      });
      await run("UPDATE orders SET state='refund requested' WHERE id=?", id);
      await log(action, id);
      return json({ ok: true });
    }
    need(editor);
    if (action === "admin") {
      const resources = (await all(listSQL + "ORDER BY changed DESC")).map(
        (x) => ({ ...x, data: P(x.data) }),
      );
      return json({
        resources,
        inbox: await all("SELECT * FROM inbox ORDER BY created DESC LIMIT 250"),
        people: owner
          ? await all("SELECT * FROM people ORDER BY joined DESC")
          : [],
        events: owner
          ? await all("SELECT * FROM events ORDER BY created DESC LIMIT 150")
          : [],
        orders: owner
          ? await all("SELECT * FROM orders ORDER BY created DESC")
          : [],
      });
    }
    if (action === "analytics") {
      need(owner);
      const since = +b.from || 0,
        until = +b.to || now + 1;
      const rows = await all(
        "SELECT * FROM attempts WHERE started BETWEEN ? AND ?",
        since,
        until,
      );
      const missed = {},
        cache = {};
      for (const a of rows)
        if (a.finished) {
          const v = (cache[a.resource + ":" + a.version] ??= await version(a));
          const answers = P(a.answers),
            idx = P(a.selected);
          for (const [k, response] of Object.entries(answers)) {
            const q = v.questions[idx?.[k] ?? k];
            if (response.choice != null && response.choice !== q.answer)
              missed[q.stem] = (missed[q.stem] || 0) + 1;
          }
        }
      const done = rows.filter((x) => x.finished);
      return json({
        starts: rows.length,
        students: new Set(rows.map((a) => a.uid)).size,
        completed: done.length,
        average: done.length
          ? Math.round(
              (done.reduce(
                (s, x) => s + P(x.score).marks / P(x.score).total,
                0,
              ) *
                100) /
                done.length,
            )
          : null,
        missed: Object.entries(missed)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10),
        reads: await all(
          "SELECT target,count(*) AS n FROM events WHERE action='read' AND created BETWEEN ? AND ? GROUP BY target ORDER BY n DESC LIMIT 10",
          since,
          until,
        ),
      });
    }
    if (action === "resolve") {
      await run("UPDATE inbox SET resolved=? WHERE id=?", +!!b.resolved, id);
      await log(action, id);
      return json({ ok: true });
    }
    if (action === "role") {
      need(owner && ["student", "editor", "evaluator"].includes(b.role));
      await run(
        "UPDATE people SET role=?,active=? WHERE id=? AND role!='owner'",
        b.role,
        +!!b.active,
        id,
      );
      await log("role " + b.role, id);
      return json({ ok: true });
    }
    if (action === "settings") {
      need(
        owner &&
          b.value.papers?.length &&
          b.value.syllabus?.length === b.value.papers.length &&
          b.value.brand?.trim(),
      );
      await run(
        "INSERT OR REPLACE INTO settings VALUES ('home',?)",
        J(b.value),
      );
      await log(action);
      return json({ ok: true });
    }
    if (action === "history") {
      return json(
        await all(
          "SELECT * FROM versions WHERE resource=? ORDER BY version DESC",
          id,
        ),
      );
    }
    if (action === "backup") {
      need(owner);
      const tables = [
        "people",
        "resources",
        "versions",
        "attempts",
        "private_state",
        "submissions",
        "settings",
        "uploads",
        "events",
        "orders",
        "inbox",
      ];
      if (b.file) {
        const f = await get("SELECT * FROM uploads WHERE id=?", b.file);
        need(f);
        const ticket = uuid();
        await run(
          "INSERT INTO tickets VALUES(?,?,?,?,1)",
          ticket,
          uid,
          b.file,
          now + 300000,
        );
        return json({ url: "/api?ticket=" + ticket });
      }
      if (!b.table) {
        await log("backup");
        return json({ tables, now });
      }
      need(tables.includes(b.table));
      const rows = await all(
        "SELECT rowid AS backup_id,* FROM " +
          b.table +
          " WHERE rowid>? ORDER BY rowid LIMIT " +
          (b.table === "versions" ? "2" : "40"),
        Number(b.cursor) || 0,
      );
      return json({ rows });
    }
    if (action === "store") {
      const v = b.value;
      validate(v);
      const existing = id ? await resource(id) : null;
      need(!existing || existing.kind === v.kind);
      const rid = id || uuid(),
        ver = existing ? existing.current + 1 : 1;
      if (existing)
        need(
          b.version === existing.current,
          "A newer revision exists. Reload before editing.",
          409,
        );
      if (!["sample", "stone-tools", "kinship", "descent"].includes(rid))
        v.sample = false;
      need(
        new TextEncoder().encode(J(v)).length < 1500000,
        "Resource too large. Divide it into smaller parts.",
        400,
      );
      const attachments = [
        v.file,
        v.cover,
        v.diagram,
        v.questionPaper,
        v.solution,
        v.previewFile,
        ...(v.questions || []).map((q) => q.image),
      ].filter(Boolean);
      for (const f of new Set(attachments)) await requireFile(f, "material");
      const fp = b.imported
        ? await hash(J(v.questions.map((q) => [q.stem, q.options])))
        : existing?.fingerprint || null;
      if (fp)
        need(
          !(await get(
            "SELECT id FROM resources WHERE fingerprint=? AND id!=?",
            fp,
            rid,
          )),
          "This quiz was already imported. Open its existing draft.",
          409,
        );
      const state = b.publish ? "published" : "draft";
      await batch([
        stmt("INSERT INTO versions VALUES(?,?,?,?)", rid, ver, J(v), now),
        stmt(
          "INSERT INTO resources VALUES (?,?,?,?,0,?,?) ON CONFLICT(id) DO UPDATE SET current=excluded.current,state=excluded.state,changed=excluded.changed",
          rid,
          v.kind,
          ver,
          state,
          now,
          fp,
        ),
      ]);
      await log(state + " v" + ver, rid);
      return json({ id: rid, version: ver });
    }
    if (action === "status") {
      need(
        ["published", "draft", "scheduled", "archived"].includes(b.state) &&
          b.ids?.length > 0 &&
          b.ids.length <= 75,
      );
      if (b.state === "scheduled")
        need(Number(b.due) > now, "Choose a future time in IST.", 400);
      await batch(
        b.ids.map((k) =>
          stmt(
            "UPDATE resources SET state=?,due=?,changed=? WHERE id=?",
            b.state,
            b.due || 0,
            now,
            k,
          ),
        ),
      );
      await log(b.state, b.ids.join(","));
      return json({ ok: true });
    }
    throw Object.assign(Error("Unknown action"), { status: 404 });
  } catch (e) {
    if (!e.status) console.error("Academy API", e.message?.slice(0, 140));
    return json(
      {
        error: e.status
          ? e.message
          : "Could not save or load this request. Refresh and try again.",
      },
      e.status || 500,
    );
  }
}
async function razor(env, path, body) {
  const r = await fetch("https://api.razorpay.com/v1/" + path, {
    method: "POST",
    headers: {
      Authorization:
        "Basic " + btoa(env.RAZORPAY_KEY_ID + ":" + env.RAZORPAY_KEY_SECRET),
      "Content-Type": "application/json",
    },
    body: J(body),
  });
  need(r.ok, "Test checkout unavailable", 502);
  return r.json();
}
async function webhook(req, env, run) {
  need(
    env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") && env.RAZORPAY_WEBHOOK_SECRET,
  );
  const raw = await req.arrayBuffer(),
    enc = new TextEncoder(),
    sig = req.headers.get("x-razorpay-signature");
  need(/^[a-f\d]{64}$/i.test(sig));
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(env.RAZORPAY_WEBHOOK_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  need(
    await crypto.subtle.verify(
      "HMAC",
      key,
      Uint8Array.from(sig.match(/../g), (x) => parseInt(x, 16)),
      raw,
    ),
  );
  const { event, payload } = JSON.parse(new TextDecoder().decode(raw)),
    payment = payload.payment?.entity,
    link = payload.payment_link?.entity;
  if (
    event === "payment_link.paid" &&
    payment?.currency === "INR" &&
    payment?.status === "captured" &&
    link.status === "paid"
  )
    await run(
      "UPDATE orders SET state='paid',payment=? WHERE id=? AND amount=? AND state='pending'",
      payment.id,
      link.id,
      payment.amount,
    );
  if (event === "refund.processed")
    await run(
      "UPDATE orders SET state='refunded' WHERE payment=?",
      payload.refund.entity.payment_id,
    );
  return { ok: true };
}
