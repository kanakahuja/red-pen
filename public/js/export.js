// JSON export/import, annotated PDF and HTML export.
import { PDFDocument } from "../vendor/pdf-lib.esm.min.js";
import { COLORS, RED, PENC, SPR, SPRIMG, TEAMS, PARAM_MAX, EDGE } from "./config.js";
import { annGeom } from "./geometry.js";
import { wrapPara } from "./textwrap.js";
import { iterationInfo } from "./iteration.js";
import { buildResult } from "./result.js";
import { frontPages, feedbackPages } from "./pdfpages.js";
import { buildHtml } from "./resulthtml.js";
import { uid, newAid, origObject, origString, r4, isRect, fsOf, fsCq, mkQ, mkParams, numbered, totals, core, isEdited, rotOf, toShown, edgeSummary, countMarks, coverTotal, fileBase, testLabel } from "./model.js";

export const SCHEMA = "redpen/v1";

export function downloadFile(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: type || "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------- JSON ---------- */

export function buildExport({ S, pages, fileName, qpName, fileMeta }) {
  const nums = numbered(S), t = totals(S), es = edgeSummary(S), upsc = S.cohort === "upsc";
  const r1 = (v) => Math.round(v * 10) / 10;
  const annotations = S.anns.filter((a) => !a._draft)
    .slice().sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x)
    .map((a) => {
      // A mark on the cover total belongs to no question: it has scope "test_total" and no question key.
      const o = { id: a.id, type: a.type, page: a.page + 1, ...(a.total ? { scope: "test_total" } : { question: a.q }), x: r4(a.x), y: r4(a.y) };
      if (isRect(a) || a.type === "underline" || a.type === "strike" || a.type === "text") {
        o.width = r4(a.w); if (isRect(a)) o.height = r4(a.h);
      }
      if (a.type === "text") { o.text = a.value; o.font_size = fsOf(a); o.align = a.al || "left"; o.rotation = a.rot || 0; if (a.pol) o.polarity = a.pol; }
      if (a.type === "pen") o.points = a.pts;
      // Only a highlight box has a colour the SME chooses. The ink of the other tools is fixed, so no colour is written for them.
      if (a.type === "box") { o.color = a.color; o.polarity = (COLORS[a.color] || COLORS.red).pol; }
      if (a.type === "underline") o.polarity = COLORS.red.pol;
      if (a.type === "box") o.number = nums[a.id];
      if (a.type === "box" || a.type === "underline") o.feedback = a.text;
      if (a.type === "score") o.score = a.value;
      if (a.type === "stamp") o.stamp = a.stamp;
      if (a.sc && a.sc !== 1) o.scale = a.sc;
      if (a.o) o.sprite_rotation = a.o;
      if (a.type === "arrow") { o.rotation = a.rot || 0; o.flip = !!a.flip; }
      if (a.param) o.parameter = a.param;
      if (a.ds) o.ds_ref = a.ds;
      o.source = a.src === "ai" ? (isEdited(a) ? "ai_edited" : "ai") : "reviewer";
      o.annotation_id = a.aid;
      if (a.src === "ai" && a.df) o.derived_from = a.df;
      if (a.src === "ai") { const ao = origObject(a); if (ao) o.ai_original = ao; }
      // Where the mark is. Fractions of the page as opened (origin top-left), the same in the page's own units,
      // and, when the SME turned the page, where it appears on the turned page.
      const rect = isRect(a) || a.type === "underline" || a.type === "strike";
      const pos = rect ? { x: r4(a.x), y: r4(a.y), width: r4(a.w || 0), height: r4(isRect(a) ? a.h || 0 : 0) } : { x: r4(a.x), y: r4(a.y) };
      o.position = pos;
      const pg = pages[a.page];
      if (pg) {
        o.position_px = { x: r1(pos.x * pg.w), y: r1(pos.y * pg.h) };
        if (rect) { o.position_px.width = r1(pos.width * pg.w); o.position_px.height = r1(pos.height * pg.h); }
      }
      const rot = rotOf(S, a.page);
      if (rot) {
        o.page_rotation = rot;
        const p0 = toShown(pos.x, pos.y, rot), p1 = toShown(pos.x + (pos.width || 0), pos.y + (pos.height || 0), rot);
        o.position_as_shown = rect
          ? { x: r4(Math.min(p0[0], p1[0])), y: r4(Math.min(p0[1], p1[1])), width: r4(Math.abs(p1[0] - p0[0])), height: r4(Math.abs(p1[1] - p0[1])) }
          : { x: r4(p0[0]), y: r4(p0[1]) };
      }
      // DS-style bounding box and the shape details. An AI mark nobody changed keeps the exact box DS gave it.
      const gp = pages[a.page], ge = annGeom(a, gp ? gp.w : 595, gp ? gp.h : 842);
      const keepAi = a.src === "ai" && !isEdited(a) && a.ds && Array.isArray(a.ds.bb);
      o.bb = keepAi ? a.ds.bb : ge.bb; o.bb_source = keepAi ? "ai" : "computed";
      if (ge.shape) o.shape = ge.shape;
      if (ge.tone) o.tone = ge.tone;
      o.sequence = a.seq;
      if (a.t) o.created_at = new Date(a.t).toISOString();
      return o;
    });
  const now = new Date();
  const m = S.meta;
  const meta = { ...(m.copyId ? { copyId: m.copyId } : {}), test: m.test, student_name: m.student || "", reviewer: m.reviewer, ...(m.subject ? { subject: m.subject } : {}) };
  if (S.cohort === "upsc") meta.test_code = m.test;
  meta.file_base = fileBase(S, "");
  if (S.cohort === "foundation") { meta.board = m.board; meta.class = m.klass; }
  if (m.paperLink) meta.question_paper_link = m.paperLink;
  if (m.contact) meta.contact = m.contact;          // no input exists for these two; written only if an older saved file carried them
  if (m.testDate) meta.test_date = m.testDate;
  const started = S.startedAt ? new Date(S.startedAt) : null;
  const R = buildResult({ S, pages, fileName, qpName, now });
  const IT = iterationInfo(S, annotations, now.toISOString());
  const hasAi = !!(S.ds || S.aiLoaded);
  // For a DS draft the overall feedback starts as the AI's text. Say whether the SME changed it, so the AI's words are never taken for the SME's.
  const aiSum = (() => { const f = S.ds && S.ds.callback && (S.ds.callback.overallFeedback || []).find((x) => x.key === "summary"); return f && Array.isArray(f.feedback) ? f.feedback.filter(Boolean).join(" ").trim() : ""; })();
  const sumSource = aiSum ? (String(S.overall || "").trim() === aiSum ? "ai" : (String(S.overall || "").trim() ? "ai_edited" : "removed")) : null;
  const ovr = (() => { const { strengths, improvements, ...rest } = R.overall || {}; const d = {}; if ((strengths || []).length) d.strengths = strengths; if ((improvements || []).length) d.improvements = improvements; return R.overall ? { ...rest, ...(sumSource ? { summary_source: sumSource } : {}), ...(Object.keys(d).length ? { ds_draft: d } : {}) } : undefined; })();
  const out = {
    schema: SCHEMA,
    schema_version: "1.5",
    evaluation_id: S.evalId || "",
    file: fileName,
    ...(S.startedAt ? { started_at: S.startedAt } : {}),
    exported_at: now.toISOString(),
    ...(started ? { minutes_spent: Math.max(1, Math.round((now - started) / 60000)) } : {}),
    cohort: S.cohort,
    meta,
    copy: { file: fileName, page_count: pages.length, ...(fileMeta && fileMeta.kind ? { kind: fileMeta.kind } : {}), ...(fileMeta && fileMeta.size ? { size_bytes: fileMeta.size } : {}), ...(fileMeta && fileMeta.sha256 ? { sha256: fileMeta.sha256 } : {}) },
    ...(qpName || m.paperLink ? { question_paper: { ...(qpName ? { name: qpName } : {}), ...(m.paperLink ? { link: m.paperLink } : {}) } } : {}),
    position_units: "position = fractions (0 to 1) of the page as opened, origin top-left; position_px = the same in that page's own units (PDF points, or image pixels); position_as_shown = after the page was turned (see page_rotation)",
    test_total_marks: S.testTotal,
    pages: pages.map((p, i) => { const g = S.ds && S.ds.manifest && (S.ds.manifest.pageGeometry || []).find((x) => x.page === i + 1); return { width: +p.w.toFixed(2), height: +p.h.toFixed(2), rotation: rotOf(S, i), unit: p.kind === "img" ? "px" : "pt", frame: "as_opened", ...(g ? { source_rotation: g.rotation || 0 } : {}) }; }),
    questions: S.questions.map((q) => {
      const mq = S.ds && S.ds.manifest && (S.ds.manifest.questions || []).find((m) => m.questionNumber === q.id);
      // UPSC has no question type and no objective flag to choose, so they are not written for it. Foundation writes what the SME chose.
      const o = { id: q.id, max_marks: q.max, ...(!upsc && q.type ? { question_type: q.type } : {}), marks_obtained: q.attempted ? q.marks : 0, attempted: q.attempted, ...(!upsc ? { objective: !!q.objective } : {}) };
      // Only when a DS draft was opened. These come from DS, not from Red Pen.
      if (mq) { const d = {}; if (mq.qbgQuestionId) d.qbgQuestionId = mq.qbgQuestionId; if (mq.questionRegions) d.question_regions = mq.questionRegions; if (mq.factCheck) d.fact_check = mq.factCheck; if (Object.keys(d).length) o.ds_draft = d; }
      o.annotation_counts = countMarks(S, q.id);
      const mine = S.anns.filter((a) => a.q === q.id && !a._draft);
      o.pages_marked = Array.from(new Set(mine.map((a) => a.page + 1))).sort((a, b) => a - b);
      o.feedback_count = mine.filter((a) => a.type === "box" || (a.type === "underline" && String(a.text || "").trim())).length;
      o.comment = q.comment || "";
      if ((q.edge || []).length) {
        o.special_cases = q.edge.slice();
        o.special_case_details = q.edge.map((k) => ({ case: k, comment: (q.edgeNotes || {})[k] || "", needs_ops_review: !!(EDGE.find((x) => x.k === k) || {}).ops }));
      }
      if (upsc) o.parameters = q.params.map((p) => ({ name: p.name, marks: p.marks, max_marks: PARAM_MAX, feedback: p.feedback || "" }));
      return o;
    }),
    overall_summary: (upsc || S.cohort === "foundation") ? S.overall : undefined,
    totals: {
      marks_obtained: t.got, total_marks: t.max, percent: +t.pct.toFixed(1), remark: t.remark,
      questions_attempted: S.questions.filter((q) => q.attempted).length,
      questions_not_attempted: S.questions.filter((q) => !q.attempted).map((q) => q.id),
    },
    needs_ops_review: es.ops,
    cover_total: (() => { const c = coverTotal(S); return c.ann ? { written: true, value: c.ann.value, matches_total: c.state === "ok", page: c.ann.page + 1, position: { x: r4(c.ann.x), y: r4(c.ann.y) } } : { written: false, expected: c.want }; })(),
    ...(S.review ? { final_check: S.review } : {}),
    annotation_counts: countMarks(S),
    iteration: IT.iteration, iterations: IT.iterations,
    annotations,
    ...(hasAi ? { removed_ai: (S.removedAi || []).slice() } : {}),
    // Canonical, cohort-aware result. The HTML and PDF are built from the same data. Original DS files are kept as they came.
    student: R.student, test: R.test, cohort_details: R.cohort_details,
    result: { marks_obtained: R.cover.marks_obtained, total_marks: R.cover.total_marks, percent: R.cover.percent, remark: R.cover.remark },
    ...(R.parameters ? { parameters_config: R.parameters } : {}), ...(ovr ? { overall: ovr } : {}),
    feedback_index: R.feedback.map((f) => ({ id: f.id, order: f.order, ...(f.number != null ? { number: f.number } : {}), label: f.label, question: f.question, page: f.page, color: f.color, polarity: f.polarity, ...(f.parameter ? { parameter: f.parameter } : {}) })),
    handwritten_index: R.handwritten.map((h) => ({ id: h.id, order: h.order, type: h.type, ...(h.question != null ? { question: h.question } : {}), page: h.page })),
    evaluation: R.evaluation,
    warnings: R.warnings,
    ...(S.ds ? { ds_source: S.ds } : {}),
  };
  return out;
}

const TYPES = ["box", "tick", "cross", "underline", "strike", "score", "stamp", "text", "circle", "pen", "bracket_open", "bracket_close", "arrow"];

// Loads a JSON file into S. asDraft=true marks everything as an AI draft
// (so edits are tracked); false resumes a saved review.
export function applyImport(S, json, asDraft, pageCount, dsSrc) {
  if (!json || !Array.isArray(json.annotations)) return { error: "No annotations in this file." };
  if (Array.isArray(json.questions) && json.questions.length) {
    S.questions = json.questions.map((q, i) => {
      const b = mkQ(q.id || i + 1, q.max_marks || 10);
      b.marks = q.marks_obtained == null ? null : q.marks_obtained;
      b.attempted = q.attempted !== false; b.objective = !!q.objective;
      b.edge = Array.isArray(q.special_cases) ? q.special_cases.slice() : [];
      b.edgeNotes = {}; (Array.isArray(q.special_case_details) ? q.special_case_details : []).forEach((d) => { if (d && d.case && d.comment) b.edgeNotes[d.case] = d.comment; });
      b.type = q.question_type || "";
      b.comment = q.comment || "";
      if (Array.isArray(q.parameters)) {
        b.params = mkParams().map((p) => {
          const f = q.parameters.find((x) => x.name === p.name);
          return f ? { name: p.name, marks: f.marks == null ? null : f.marks, feedback: f.feedback || "" } : p;
        });
      }
      return b;
    });
  }
  if (json.cohort === "foundation" || json.cohort === "upsc") S.cohort = json.cohort;
  if (json.meta) {
    ["copyId", "test", "reviewer", "subject", "board"].forEach((k) => { if (json.meta[k]) S.meta[k] = json.meta[k]; });
    if (json.meta.student_name) S.meta.student = json.meta.student_name;
    if (json.meta.class) S.meta.klass = String(json.meta.class);
    if (json.meta.question_paper_link) S.meta.paperLink = json.meta.question_paper_link;
  }
  if (json.test_total_marks > 0) S.testTotal = json.test_total_marks;
  else if (json.totals && json.totals.total_marks > 0) S.testTotal = json.totals.total_marks;
  if (Array.isArray(json.pages)) {
    json.pages.forEach((p, i) => { const r = ((+p.rotation || 0) % 360 + 360) % 360; if (r && r % 90 === 0) S.rot[i] = r; else delete S.rot[i]; });
  }
  if (json.overall_summary) S.overall = json.overall_summary;
  if (json.evaluation_id) S.evalId = json.evaluation_id;
  if (json.ds_source) S.ds = json.ds_source;
  if (json.meta) { if (json.meta.contact) S.meta.contact = json.meta.contact; if (json.meta.test_date) S.meta.testDate = json.meta.test_date; }
  if (json.started_at) S.startedAt = json.started_at;
  // The manifest the AI draft came from. Every AI annotation remembers it (derived_from), so it can always be traced back.
  const dsx = dsSrc || json.ds_source || S.ds || null, dcb = (dsx && dsx.callback) || {};
  const aiManifestId = dcb.aiAnnotationManifestFileId || dcb.annotationManifestFileId || null;
  const usedAids = new Set(), usedSeq = new Set();
  S.removedAi = !asDraft && Array.isArray(json.removed_ai) ? json.removed_ai.slice() : [];
  S.anns = json.annotations.map((o) => {
    const a = { id: uid(), type: o.type, page: Math.max(0, (o.page || 1) - 1), q: o.scope === "test_total" ? 0 : (o.question || 1), x: o.x || 0, y: o.y || 0, src: asDraft ? "ai" : "reviewer" };
    if (["box", "underline", "strike", "circle", "pen", "text", "bracket_open", "bracket_close"].indexOf(o.type) >= 0) { a.w = o.width || 0.3; a.h = o.height || 0; }
    if (o.color) a.color = COLORS[o.color] || PENC[o.color] ? o.color : "red";
    if (o.type === "text") { a.value = o.text || ""; a.fs = o.font_size || 12; a.al = o.align || "left"; a.rot = o.rotation || 0; if (["negative", "neutral", "positive"].indexOf(o.polarity) >= 0) a.pol = o.polarity; a.color = "red"; }
    if (o.type === "pen") a.pts = o.points || [];
    if (o.type === "circle" || o.type === "pen") a.color = "red";
    if (o.type === "box" || o.type === "underline") { a.text = o.feedback || ""; if (!a.color || o.type === "underline") a.color = "red"; }
    if (o.type === "arrow") { a.rot = o.rotation || 0; a.flip = !!o.flip; }
    if (o.type === "score") a.value = String(o.score == null ? "" : o.score);
    if ((o.type === "bracket_open" || o.type === "bracket_close") && o.sprite_rotation) a.o = ((Math.round(o.sprite_rotation / 90) * 90) % 360 + 360) % 360;
    if (o.parameter) a.param = o.parameter;
    if (o.ds_ref) a.ds = o.ds_ref;
    if (o.scope === "test_total") a.total = true;
    if (o.type === "stamp") a.stamp = o.stamp || "Good";
    if (o.scale) a.sc = o.scale;
    // Identity. A DS draft gets a predictable id from its manifest, so loading the same draft twice gives the same ids.
    const r = o.ds_ref || null;
    if (asDraft) {
      if (r && (r.index != null || (Array.isArray(r.indexes) && r.indexes.length))) {
        const n = Array.isArray(r.indexes) && r.indexes.length ? r.indexes : [r.index];
        a.df = { ...(aiManifestId ? { manifest_file_id: aiManifestId } : {}), ...(r.kind ? { kind: r.kind } : {}), index: n[0], ...(n.length > 1 ? { indexes: n.slice(0, 5000) } : {}) };
        a.aid = "ai-" + (aiManifestId || "x") + "-" + (r.kind === "annotationIndex" ? "a" : "o") + "-" + n[0] + (n.length > 1 ? "+" + (n.length - 1) : "");
      } else if (o.derived_from) a.df = o.derived_from;
      if (!a.aid && o.annotation_id) a.aid = o.annotation_id;
    } else {
      if (o.annotation_id) a.aid = o.annotation_id;
      if (o.derived_from) a.df = o.derived_from;
      // A saved review keeps which marks came from the AI, and what the AI version looked like, so "edited" still shows after reopening.
      if (o.source === "ai" || o.source === "ai_edited") a.src = "ai";
    }
    if (!a.aid || usedAids.has(a.aid)) a.aid = newAid();
    usedAids.add(a.aid);
    // When the mark was first drawn, and its place in the creation order. Both survive saving and reopening.
    if (!asDraft && o.created_at && !isNaN(Date.parse(o.created_at))) a.t = Date.parse(o.created_at);
    if (Number.isInteger(o.sequence) && o.sequence > 0 && !usedSeq.has(o.sequence)) { a.seq = o.sequence; usedSeq.add(o.sequence); }
    if (asDraft) a.orig = core(a);
    else if (a.src === "ai") a.orig = o.ai_original ? origString(o.ai_original) : (o.source === "ai" ? core(a) : "edited");
    return a;
  }).filter((a) => TYPES.indexOf(a.type) >= 0);
  // Marks without a stored sequence (older files, DS drafts) are numbered after the others, in file order; then the list is kept in creation order.
  { let mx = 0; S.anns.forEach((a) => { if (a.seq > mx) mx = a.seq; }); S.anns.forEach((a) => { if (!a.seq) a.seq = ++mx; }); S.anns.sort((a, b) => a.seq - b.seq); S.seqNext = mx + 1; }
  S.aiLoaded = !!asDraft;
  return { pageMismatch: json.pages && pageCount && json.pages.length !== pageCount ? json.pages.length : 0 };
}

/* ---------- drawing the marks on a page ---------- */

function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

const POLHEX = { negative: COLORS.red.hex, neutral: COLORS.yellow.hex, positive: COLORS.green.hex };
function drawSpr(ctx, key, a, x, y, u) {
  const sp = SPR[key], im = SPRIMG[key];
  if (!sp || !im || !im.complete) return;
  const w = sp.cq * (a.sc || 1) * u, h = (w * sp.h) / sp.w;
  ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
}

const wrapLines = wrapPara;   // same line breaking as the screen, long words included (see textwrap.js)

// Draws the marks on a page canvas that is already turned (W x H as shown). Marks are stored on the page as opened,
// so each point goes through toShown(). The marks themselves stay upright. Sizes follow the opened width, as on screen.
function drawAnns(ctx, W, H, pi, S, nums, skipBoxes, rot) {
  rot = rot || 0;
  const Wo = rot % 180 !== 0 ? H : W, u = Wo / 100;
  const P = (fx, fy) => { const s = toShown(fx, fy, rot); return [s[0] * W, s[1] * H]; };
  ctx.textBaseline = "middle"; ctx.textAlign = "center";
  S.anns.filter((a) => a.page === pi && !a._draft).forEach((a) => {
    const [x, y] = P(a.x, a.y), col = COLORS[a.color] || COLORS.red;
    if (a.type === "box" && skipBoxes) return;
    if (a.type === "box") {
      const c = col.hex, q = P(a.x + a.w, a.y + a.h), bx = Math.min(x, q[0]), by = Math.min(y, q[1]), bw = Math.abs(q[0] - x), bh = Math.abs(q[1] - y);
      ctx.fillStyle = hexA(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = u * 0.28;
      ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(bx, by, u * 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = `700 ${u * 1.9}px 'Reddit Sans',sans-serif`; ctx.fillText(String(nums[a.id] || ""), bx, by + u * 0.05);
    } else if (a.type === "tick" || a.type === "cross") { drawSpr(ctx, a.type, a, x, y, u); }
    else if (a.type === "arrow") {
      // Turns with the page: its own direction plus the turn of the page. The picture points left; a flip points it right.
      ctx.save(); ctx.translate(x, y); ctx.rotate(((((a.rot || 0) + rot) % 360) * Math.PI) / 180); if (a.flip) ctx.scale(-1, 1);
      drawSpr(ctx, "arrow", a, 0, 0, u); ctx.restore();
    }
    else if (a.type === "score") {
      const k = a.sc || 1;
      ctx.font = `700 ${u * 3.4 * k}px Kalam,cursive`;
      const txt = a.value || "0", tw = ctx.measureText(txt).width;
      ctx.strokeStyle = RED; ctx.lineWidth = u * 0.45 * k; ctx.beginPath();
      ctx.ellipse(x, y, Math.max(tw / 2 + u * 1.6 * k, u * 3.2 * k), u * 2.4 * k, -0.14, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = RED; ctx.fillText(txt, x, y);
    } else if (a.type === "stamp" && SPRIMG[a.stamp]) { drawSpr(ctx, a.stamp, a, x, y, u); }
    else if (a.type === "stamp") {
      ctx.font = `400 ${u * 3.5}px Kalam,cursive`; ctx.fillStyle = RED; ctx.fillText(a.stamp, x, y);
      const tw = ctx.measureText(a.stamp).width;
      ctx.strokeStyle = RED; ctx.lineWidth = u * 0.25; ctx.beginPath(); ctx.moveTo(x - tw / 2, y + u * 2.1); ctx.lineTo(x + tw / 2, y + u * 2.1); ctx.stroke();
    } else if (a.type === "text") {
      const fpx = u * fsCq(a), maxW = (a.w || 0.4) * Wo, al = a.al || "left";
      ctx.textBaseline = "top"; ctx.textAlign = al; ctx.fillStyle = RED; ctx.font = `400 ${fpx}px Kalam,cursive`;
      const lines = [];
      String(a.value || "").split("\n").forEach((par) => { (par.trim() ? wrapLines(ctx, par, maxW) : [""]).forEach((l) => lines.push(l)); });
      // The box grows away from its corner on the answer, like on screen.
      const ox = rot === 90 || rot === 180 ? -maxW : 0, oy = rot === 180 || rot === 270 ? -lines.length * fpx : 0;
      ctx.save(); ctx.translate(x + ox, y + oy); ctx.rotate(((a.rot || 0) * Math.PI) / 180);
      const tx = al === "left" ? 0 : al === "center" ? maxW / 2 : maxW;
      if (a.pol && POLHEX[a.pol]) { ctx.fillStyle = POLHEX[a.pol]; ctx.beginPath(); ctx.arc(u * 0.8, -u * 1.1, u * 0.7, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = u * 0.15; ctx.stroke(); ctx.fillStyle = RED; }
      lines.forEach((l, k) => ctx.fillText(l, tx, k * fpx));
      ctx.restore(); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    } else if (a.type === "bracket_open" || a.type === "bracket_close") {
      // The picture is stretched to the box as shown, so an opening bracket never turns into a closing one.
      const q = P(a.x + a.w, a.y + a.h), im = SPRIMG[a.type];
      if (im && im.complete && im.naturalWidth) {
        // Turned with the page: it keeps the turn it had when it was put down (a.o), so it lines up with the answer.
        const so = rot % 180 !== 0, po = ((a.o || 0) % 180) !== 0, sw = Math.abs(q[0] - x), sh = Math.abs(q[1] - y);
        const iw = so === po ? sw : sh, ih = so === po ? sh : sw;
        ctx.save(); ctx.translate((x + q[0]) / 2, (y + q[1]) / 2); ctx.rotate((((((a.o || 0) + rot) % 360) + 360) % 360) * Math.PI / 180);
        ctx.drawImage(im, -iw / 2, -ih / 2, iw, ih); ctx.restore();
      }
    } else if (a.type === "circle") {
      const q = P(a.x + a.w, a.y + a.h);
      ctx.strokeStyle = RED; ctx.lineWidth = u * 0.4; ctx.beginPath();
      ctx.ellipse((x + q[0]) / 2, (y + q[1]) / 2, Math.abs(q[0] - x) / 2, Math.abs(q[1] - y) / 2, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (a.type === "pen") {
      ctx.strokeStyle = RED; ctx.lineWidth = u * 0.45; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.beginPath();
      (a.pts || []).forEach((q, k) => { const s = P(a.x + q[0] * a.w, a.y + q[1] * a.h); if (k === 0) ctx.moveTo(s[0], s[1]); else ctx.lineTo(s[0], s[1]); });
      ctx.stroke();
    } else if (a.type === "underline" || a.type === "strike") {
      const q = P(a.x + a.w, a.y);
      ctx.strokeStyle = RED; ctx.lineWidth = u * (a.type === "strike" ? 0.4 : 0.36); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(q[0], q[1]); ctx.stroke();
    }
  });
}

// Draws every page with its marks burned in, turned to the way the SME set it.
// Returns [{ canvas, w, h }] in the orientation shown on screen.
export async function renderPages({ S, pages, W, onPage, only, skipBoxes, split }) {
  await Promise.all([document.fonts.load("400 24px Kalam"), document.fonts.load("700 24px Kalam"), document.fonts.load("700 24px 'Reddit Sans'")]);
  await Promise.all(Object.values(SPRIMG).map((im) => (im.decode ? im.decode().catch(() => {}) : null)));
  const nums = numbered(S), out = [];
  for (let i = 0; i < pages.length; i++) {
    if (only && only.indexOf(i) < 0) continue;
    const p = pages[i], H = Math.round((W * p.h) / p.w);
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    if (p.kind === "img") ctx.drawImage(p.img, 0, 0, W, H);
    else { const vp = p.page.getViewport({ scale: W / p.w }); await p.page.render({ canvasContext: ctx, canvas: c, viewport: vp }).promise; }
    const rot = rotOf(S, i);
    let cv = c;
    if (rot) {
      const odd = rot % 180 !== 0, c2 = document.createElement("canvas");
      c2.width = odd ? H : W; c2.height = odd ? W : H;
      const x2 = c2.getContext("2d");
      if (rot === 90) x2.translate(H, 0); else if (rot === 180) x2.translate(W, H); else x2.translate(0, W);
      x2.rotate((rot * Math.PI) / 180); x2.drawImage(c, 0, 0);
      cv = c2;
    }
    // Turn the page first, then draw the marks on the turned page so they stay upright.
    const cx = cv.getContext("2d"); cx.setTransform(1, 0, 0, 1, 0, 0);
    let marks = null;
    if (split) {
      // The page stays clean and the marks go on a transparent layer, so "Hide feedback" can hide them.
      if (S.anns.some((a) => a.page === i && !a._draft && a.type !== "box")) {
        marks = document.createElement("canvas"); marks.width = cv.width; marks.height = cv.height;
        drawAnns(marks.getContext("2d"), cv.width, cv.height, i, S, nums, true, rot);
      }
    } else drawAnns(cx, cv.width, cv.height, i, S, nums, skipBoxes, rot);
    out.push({ canvas: cv, marks, w: cv.width, h: cv.height });
    if (onPage) onPage(cv, i);
  }
  return out;
}

/* ---------- PDF ---------- */

// Returns a PDF Blob: cover (and, for UPSC, parameter-wise marks and overall feedback), the copy with its marks burned in,
// then one consolidated feedback section whose numbers and colours match the highlights.
export async function exportPdf({ S, pages, fileName, qpName }) {
  const W = 1400, PT = 595, doc = await PDFDocument.create();
  await Promise.all([document.fonts.load("400 24px Kalam"), document.fonts.load("700 24px Kalam"), document.fonts.load("400 24px 'Reddit Sans'"), document.fonts.load("600 24px 'Reddit Sans'"), document.fonts.load("700 24px 'Reddit Sans'")]);
  const R = buildResult({ S, pages, fileName, qpName });
  const rendered = await renderPages({ S, pages, W });
  const embed = async (cv, q) => {
    const b64 = cv.toDataURL("image/jpeg", q).split(",")[1];
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
    return doc.embedJpg(bytes);
  };
  const front = frontPages(R);
  for (const cv of front) { const img = await embed(cv, 0.92), pg = doc.addPage([PT, 842]); pg.drawImage(img, { x: 0, y: 0, width: PT, height: 842 }); }
  for (const r of rendered) {
    const img = await embed(r.canvas, 0.9), h = (PT * r.h) / r.w;
    const pg = doc.addPage([PT, h]);
    pg.drawImage(img, { x: 0, y: 0, width: PT, height: h });
  }
  for (const cv of feedbackPages(R, front.length + rendered.length)) { const img = await embed(cv, 0.92), pg = doc.addPage([PT, 842]); pg.drawImage(img, { x: 0, y: 0, width: PT, height: 842 }); }
  const out = await doc.save();
  return new Blob([out], { type: "application/pdf" });
}

/* ---------- HTML ---------- */

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nl = (s) => esc(s).replace(/\n/g, "<br>");

// Returns an HTML string: the student-facing Result Experience, built from the canonical result.
export async function exportHtml({ S, pages, fileName, qpName }) {
  const R = buildResult({ S, pages, fileName, qpName });
  const rendered = await renderPages({ S, pages, W: 1100, split: true });
  return buildHtml({ R, S, rendered });
}
