// Writes what an SME did in Redpen as DS-format files: an annotation manifest and a grader callback.
// Built from the Redpen export (buildExport), so the files, the JSON, the PDF and the HTML all say the same thing.
//   manifest  = schemaVersion "1.1": the DS 1.0 layout (pageGeometry, questions[].annotationIndex / ops, bb, tone) plus what is new.
//   callback  = the scores, the SME's feedback and the manifest references.
// Only what Red Pen has is written. Anything that exists only because a DS draft was opened (DS question id, question regions, fact check,
// the AI manifest id, the DS page rotation) is written only then, and is never filled with a guess. The AI files are never changed.

const OPNAME = { text: "comment", score: "circled_score" };           // Redpen name -> DS name
const who = (s) => (s === "reviewer" ? "sme" : s);                    // ai | ai_edited | sme
const pkey = (p) => (p ? String(p).toLowerCase() : null);              // DS writes the parameter as a lower-case key ("content")
const num = (v) => (/^-?\d+(\.\d+)?$/.test(String(v).trim()) ? Number(v) : v);
const df = (d) => ({ ...(d.manifest_file_id ? { manifestFileId: d.manifest_file_id } : {}), ...(d.kind ? { kind: d.kind } : {}), ...(d.index != null ? { index: d.index } : {}), ...(d.indexes ? { indexes: d.indexes } : {}) });

function common(o, index) { return { annotationId: o.annotation_id, index, page: o.page, bb: o.bb, type: OPNAME[o.type] || o.type }; }
function tail(r, o) {
  if (o.shape) r.shape = o.shape;
  r.bbSource = o.bb_source || "computed"; r.source = who(o.source);
  if (o.derived_from) r.derivedFrom = df(o.derived_from);
  if (o.created_at) r.createdAt = o.created_at;
  if (o.sequence != null) r.sequence = o.sequence;
  return r;
}

export function toDs(J) {
  const mf = (J.ds_source && J.ds_source.manifest) || null, cb = (J.ds_source && J.ds_source.callback) || null;
  const it = J.iteration || {};
  let nBox = 0, nOp = 0;
  const questions = J.questions.map((q) => {
    const d = q.ds_draft || {};
    const mine = J.annotations.filter((o) => o.scope !== "test_total" && o.question === q.id);
    const annotationIndex = mine.filter((o) => o.type === "box").map((o) => {
      const r = { annotationId: o.annotation_id, index: ++nBox, page: o.page, bb: o.bb, type: o.tone || o.polarity || "neutral", feedbackPoint: o.feedback || "" };
      if (o.parameter) r.parameter = pkey(o.parameter);
      if (o.number != null) r.number = o.number;
      return tail(r, o);
    });
    const ops = mine.filter((o) => o.type !== "box").map((o) => {
      const r = common(o, ++nOp);
      if (o.tone) r.tone = o.tone;
      if (o.type === "text") r.text = o.text || "";
      if (o.type === "score") { r.score = num(o.score); r.maxMarks = q.max_marks; }
      if (o.type === "underline" && o.feedback) r.comment = o.feedback;
      if (o.type === "stamp") r.stamp = o.stamp;
      if (o.parameter) r.parameter = pkey(o.parameter);
      return tail(r, o);
    });
    const out = { questionNumber: q.id, ...(d.qbgQuestionId ? { qbgQuestionId: d.qbgQuestionId } : {}), pages: q.pages_marked || [], annotationIndex, ops };
    if (d.question_regions) out.questionRegions = d.question_regions;
    if (d.fact_check) out.factCheck = d.fact_check;
    return out;
  });
  const testLevelOps = J.annotations.filter((o) => o.scope === "test_total").map((o) => {
    const r = common(o, ++nOp); r.scope = "test_total"; if (o.type === "score") r.score = num(o.score);
    return tail(r, o);
  });
  const manifest = {
    schemaVersion: "1.1",
    ...(it.test_student_mapping_id ? { testStudentMappingId: it.test_student_mapping_id } : {}),
    pageCount: J.pages.length,
    iteration: it,
    generator: { name: "redpen", schema: J.schema, schemaVersion: J.schema_version },
    // rotation is DS's own page rotation: written only when a DS draft gave it. reviewerRotation is the page turn made in Red Pen.
    pageGeometry: J.pages.map((p, i) => ({ page: i + 1, width: p.width, height: p.height, ...(p.source_rotation != null ? { rotation: p.source_rotation } : {}), reviewerRotation: p.rotation || 0, unit: p.unit || "pt", frame: p.frame || "as_opened" })),
    questions,
    ...(testLevelOps.length ? { testLevelOps } : {}),
    ...(J.removed_ai ? { removedAi: J.removed_ai.map((r) => ({ annotationId: r.annotation_id, ...(r.derived_from ? { derivedFrom: df(r.derived_from) } : {}), type: r.type, page: r.page, question: r.question, removedAt: r.removed_at, reason: r.reason, ...(r.ai_original ? { aiOriginal: r.ai_original } : {}) })) } : {}),
  };

  // ----- callback: the SME's marks and feedback, and the references. Nothing the AI said is repeated here.
  const dsLabel = new Map(); ((cb && cb.overallRating) || []).forEach((r) => dsLabel.set(r.key, r.label));
  // The SME's summary only. If it is still the AI's text, unchanged, it is not written (DS already has it in its own callback).
  const sum = J.overall && J.overall.summary_source === "ai" ? "" : ((J.overall && J.overall.summary) || J.overall_summary || "");
  const callback = {
    userScore: J.totals.marks_obtained,
    ...(String(sum).trim() ? { overallFeedback: [{ key: "summary", label: "Overall summary", feedback: [sum] }] } : {}),
    subjectivequestionsResult: J.questions.map((q) => {
      const o = { ...(q.ds_draft && q.ds_draft.qbgQuestionId ? { qbgQuestionId: q.ds_draft.qbgQuestionId } : {}), questionNumber: q.id, userScore: q.marks_obtained, totalScore: q.max_marks, attempted: q.attempted };
      if (q.parameters) o.rating = q.parameters.map((p) => { const key = String(p.name).toLowerCase(); return { key, ...(dsLabel.get(key) ? { label: dsLabel.get(key) } : {}), score: p.marks, maxScore: p.max_marks, feedback: p.feedback ? [p.feedback] : [] }; });
      return o;
    }),
    meta: { program: J.cohort === "upsc" ? "UPSC" : "Foundation", totalPages: J.pages.length, ...(J.meta && J.meta.reviewer ? { reviewer: J.meta.reviewer } : {}), evaluator: "redpen_reviewer" },
    ...(it.ai_manifest_file_id ? { aiAnnotationManifestFileId: it.ai_manifest_file_id } : {}),
    annotationManifestFileId: it.manifest_file_id,
    ...(it.parent_manifest_file_id ? { parentManifestFileId: it.parent_manifest_file_id } : {}),
    iterationId: it.iteration_id, iterationNo: it.iteration_no, ...(J.evaluation_id ? { evaluationId: J.evaluation_id } : {}),
    manifestVersion: 2, annotationSchemaVersion: 2,
  };
  const base = (J.meta && J.meta.file_base) || "redpen";
  return { manifest, callback, names: { manifest: base + ".manifest.json", callback: base + ".callback.json" } };
}
