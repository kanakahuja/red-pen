// Evaluation iterations and the annotation manifest each one points to.
//   iteration 1 = the AI draft (its manifest is the DS file, kept untouched in ds_source)
//   iteration 2 = the SME review in Redpen (parent = the AI iteration). Without an AI draft, the SME review is iteration 1.
// Everything here is worked out from data that is already saved (evaluation id, start time, ds_source, the marks),
// so it is the same after saving and reopening, and nothing extra can get lost.

// A small, fast fingerprint (not a security hash). Same marks give the same text, any change gives a different one.
export function fingerprint(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

const stamp = (iso) => String(iso || "").replace(/[-:]/g, "").replace(/\.\d+Z?$/, "").replace(/Z$/, "").slice(0, 15) || "00000000T000000";

export function iterationInfo(S, annotations, exportedAt) {
  const cb = (S.ds && S.ds.callback) || {}, mf = (S.ds && S.ds.manifest) || {};
  const aiId = cb.aiAnnotationManifestFileId || cb.annotationManifestFileId || null;
  const no = aiId ? 2 : 1;
  const evalId = S.evalId || "RP-unsaved";
  // The fingerprint covers what was marked, not when, and not the session-local `id` (annotation_id is the permanent one).
  // So saving twice, or saving, reopening and saving again, without changes gives the same manifest id.
  const body = annotations.map((o) => { const { id, created_at, sequence, ...rest } = o; return rest; });
  const fp = fingerprint(JSON.stringify(body));
  const manifestId = "redpen-" + stamp(S.startedAt || exportedAt) + "-" + fp.slice(0, 8);
  const smeId = "it-" + evalId + "-" + no;
  const aiIter = aiId ? { iteration_id: "it-" + aiId, iteration_no: 1, actor: "ai", manifest_file_id: aiId, found_in: "ds_source.manifest" } : null;
  // Only what Red Pen knows. The AI parts (mapping id, parents) exist only when a DS draft was opened and are left out otherwise.
  const sme = {
    iteration_id: smeId, iteration_no: no, actor: "sme", ...(S.evalId ? { evaluation_id: S.evalId } : {}),
    ...(mf.testStudentMappingId ? { test_student_mapping_id: mf.testStudentMappingId } : {}),
    manifest_file_id: manifestId, manifest_fingerprint: fp,
    ...(aiIter ? { parent_iteration_id: aiIter.iteration_id, parent_manifest_file_id: aiId, ai_manifest_file_id: aiId } : {}),
    ...(S.startedAt ? { created_at: S.startedAt } : {}), saved_at: exportedAt, found_in: "annotations",
  };
  return { iteration: sme, iterations: aiIter ? [aiIter, { ...sme }] : [{ ...sme }] };
}
