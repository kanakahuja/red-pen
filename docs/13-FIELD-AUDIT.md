# Field audit (13)
Written before any code change. It lists every field Red Pen writes, where it comes from, who reads it, and what was decided.
## Method
Field lists were taken from real output: an SME-only Foundation evaluation with all 13 mark types, and a UPSC evaluation with a DS draft opened, for the Redpen JSON, the internal result block and the generated DS manifest and callback. Readers were found by searching the code (`export.js`, `importer.js`, `result.js`, `resulthtml.js`, `pdfpages.js`, `dsout.js`, `iteration.js`, `app.js`). The DS files in the repository come from production and were used as reference only.
## Classes
- **A** captured from the SME in the UI.
- **B** computed from A (or a format constant written by Red Pen).
- **C** pass-through from an opened AI draft; exists only when a DS draft was opened.
- **D** not capturable in Red Pen: always null or empty, a hard-coded value, or a value Red Pen has no way to know.
Rows with two classes (for example `A/D`) mean the field is captured for one cohort or type and hard-coded for another.
## Summary
| Class | Rows |
|---|---|
| A (only) | 20 |
| B (only) | 35 |
| C (only) | 25 |
| D (only) | 20 |
| mixed (A/B, B/C, A/D, ...) | 15 |
| **total rows** | **115** |

| Action | Rows |
|---|---|
| keep | 60 |
| change | 16 |
| remove | 12 |
| pass-through | 20 |
| needs decision | 7 |

## Rows

### Redpen JSON

| Path | Class | Produced by | Read by today | Action | Note |
|---|---|---|---|---|---|
| schema, schema_version | B | buildExport (format constants) | importer (schema check) | keep | 1.5 after this change |
| evaluation_id | B | app.js: made when the review starts | importer, iteration.js | keep |  |
| file | A | name of the opened copy | importer (warning only) | keep |  |
| started_at, exported_at, minutes_spent | B | start time and save time | nobody reads minutes_spent | keep |  |
| cohort | A | setup screen (Foundation / UPSC) | importer, all exports | keep |  |
| meta.student_name, meta.reviewer, meta.subject, meta.test | A | setup screen | importer, result.js | keep |  |
| meta.board, meta.class | A | setup screen (Foundation only) | importer, result.js | keep |  |
| meta.test_code | B | same value as meta.test (UPSC) | nobody | keep |  |
| meta.copyId | B | file name of the copy | importer | keep |  |
| meta.file_base | B | name used for the downloads | nobody | keep |  |
| meta.question_paper_link | A | link typed in setup (optional) | importer, app | keep | written only if typed |
| meta.contact, meta.test_date | D | no input exists in the app; value exists only if an older saved file carried it | importer, result.js cover rows | needs decision | today written only if present; never written for a new evaluation |
| copy.file, copy.page_count | A/B | the opened file | importer | keep |  |
| copy.kind, copy.size_bytes, copy.sha256 | B | computed from the opened file; null when hashing is not available | importer (sha256) | change | omit when not available, never null |
| question_paper.name, question_paper.link | A | question paper added in setup | nobody reads the block | change | omit the block when no paper was added (today {name:'', link:''}) |
| position_units | B | a sentence describing the coordinates | nobody | keep |  |
| test_total_marks | A | setup screen | importer | keep |  |
| pages[].width, pages[].height | B | size of the page (PDF points or image pixels) | importer (copy match) | keep | position field: not touched |
| pages[].unit, pages[].frame | B | constants: pt, as_opened | nobody | keep | position field: not touched |
| pages[].rotation | D | reviewer page turn; the turn buttons were removed, so it is 0 for new work | importer, drawing code, position_as_shown | needs decision | leftover of a removed feature; old files still carry turns |
| pages[].source_rotation | C | DS pageGeometry rotation | nobody (kept for DS) | pass-through | only when a DS draft was opened |
| questions[].id, max_marks, marks_obtained, attempted | A | setup and the marks strip | importer, exports | keep |  |
| questions[].question_type | A/D | Foundation: chosen in setup. UPSC: hard-coded 'Subjective' | importer; resulthtml.js shows it in the result table | change | omit in the JSON for UPSC and when empty; the HTML result table keeps showing 'Subjective' (needs decision) |
| questions[].objective | A/D | Foundation: chosen in setup. UPSC: hard-coded false | importer | change | omit in the JSON for UPSC |
| questions[].comment, special_cases[], special_case_details[] | A | typed or ticked by the SME | importer | keep |  |
| questions[].pages_marked, feedback_count, annotation_counts | B | counted from the marks | nobody | keep |  |
| questions[].parameters[] | A | UPSC marks and feedback per parameter, typed by the SME | importer, pdfpages.js, dsout.js | keep |  |
| questions[].qbgQuestionId | C | DS manifest | dsout.js | pass-through | grouped under questions[].ds_draft |
| questions[].question_regions[] | C | DS manifest; no tool in Red Pen can draw one | dsout.js | pass-through | grouped under questions[].ds_draft |
| questions[].fact_check | C | DS manifest | dsout.js | pass-through | grouped under questions[].ds_draft |
| overall_summary | A | overall feedback typed by the SME | importer, exports | keep |  |
| totals.* | B | computed from the marks | nobody (HTML and PDF use the result block) | keep |  |
| needs_ops_review | B | computed from the special cases | nobody | keep |  |
| cover_total.* | B | computed: is the total written on the cover | importer (cover total), exports | keep |  |
| final_check | B | record of what the SME confirmed in the final check; null when it was not done | nobody | change | omit when absent |
| annotation_counts | B | counted | nobody | keep |  |
| iteration.iteration_id, iteration_no, actor, evaluation_id, manifest_file_id, manifest_fingerprint, created_at, saved_at, found_in | B | iteration.js | dsout.js | keep |  |
| iteration.test_student_mapping_id, parent_iteration_id, parent_manifest_file_id, ai_manifest_file_id | C | DS draft | dsout.js | pass-through | omit (not null) when no DS draft was opened |
| iterations[] | B/C | the AI entry (C) and the SME entry (B) | nobody | keep | AI entry only when a DS draft was opened |
| removed_ai[] | C | AI marks the SME deleted | dsout.js | pass-through | written only when an AI draft was opened |
| student.name | A | setup | exports | keep |  |
| student.id | D | no input; always null | resulthtml.js passes it to a reaction record as null | remove |  |
| student.contact | D | no input; always null | result.js cover row (only if set) | change |  |
| test.id | D | no input; always null | resulthtml.js passes it to a reaction record as null | remove |  |
| test.date | D | no input; always null | result.js cover row (only if set) | change |  |
| test.name / test.code | A / D | Foundation uses name, UPSC uses code; the other one is null | resulthtml.js, pdfpages.js (read either) | change | write only the one that applies |
| test.subject, total_marks, question_count | A/B | setup, computed | nobody | keep |  |
| cohort_details.* | A/B | course (constant for Foundation), class, board, test_code | nobody | keep |  |
| cohort_details.contact | D | no input; always null | nobody | change |  |
| result.* | B | computed from the marks | nobody | keep |  |
| parameters_config | B | UPSC parameter names and max; null for Foundation | nobody | change | omit for Foundation |
| overall.status, overall.summary | B/A | summary typed by the SME | importer, exports | keep |  |
| overall.strengths[], overall.improvements[] | C | taken from the DS callback; Red Pen has no input for them | resulthtml.js and pdfpages.js print them in the result | pass-through | JSON: moved under overall.ds_draft, only with a DS draft. PDF and HTML still print them: needs decision |
| feedback_index[], handwritten_index[] | B | numbered lists made from the marks | nobody | keep |  |
| evaluation.id, timestamp, started_at, file, file_base, source, evaluator, platform | A/B | evaluator = reviewer name; platform is the constant 'redpen-web' | nobody | keep |  |
| evaluation.question_paper | A | question paper name; empty string when none | nobody | change | omit when empty |
| evaluation.language, evaluation.model | C | DS callback meta; null when no DS draft | nobody | pass-through | grouped under evaluation.ds_draft, only with a DS draft |
| model_answers | D | always null; Red Pen has no model answers | nobody | remove |  |
| feedback_interactions[] | D | always []; the HTML result page saves its own separate file | nobody | remove |  |
| overall_rating | D | always null; the HTML result page saves its own separate file | nobody | remove |  |
| data_gaps[] | D | a list of fields Red Pen does not have | nobody | remove | the same information goes into the docs |
| warnings[] | B | notes made while building the result | nobody | keep |  |
| ds_source | C | the DS callback and manifest, exactly as received | importer, dsout.js, iteration.js | pass-through | omit (not null) when no DS draft |

### Redpen JSON annotations[]

| Path | Class | Produced by | Read by today | Action | Note |
|---|---|---|---|---|---|
| id | B | session-local id | importer (duplicate check) | keep | documented as session-local |
| annotation_id | B | permanent id | importer, dsout.js | keep |  |
| type, page, question, scope | A | tool used, page and question the SME was on | importer, exports | keep |  |
| x, y, width, height | A | the drag or click (see docs/12 section 3) | importer, exports | keep | position field: not touched |
| position, position_px, bb, bb_source, shape, scale, rotation, flip, points, sprite_rotation | A/B | stored and computed geometry | importer, dsout.js | keep | position fields: not touched |
| text, font_size, align, rotation (text) | A | typed or chosen by the SME | importer | keep |  |
| polarity (box, text) | A | colour chip (box) or the required choice (text) | importer, result.js | keep |  |
| tone | B | computed from polarity or colour | dsout.js | keep |  |
| polarity / tone (underline), tone (circle) | D | fixed 'negative': the tool offers no choice | result.js feedback_index (underline), dsout.js | needs decision | left unchanged |
| color (box) | A | colour chip | importer | keep |  |
| color (text, underline, circle, pen) | D | always the constant 'red' (fixed ink) | importer forces it back to red anyway | remove |  |
| feedback, number | A/B | feedback typed by the SME; the box number is computed | importer, result.js | keep |  |
| score, stamp | A | typed or chosen | importer | keep |  |
| parameter | C | only set when a DS draft carried it; there is no input in the app that sets it | result.js, dsout.js | pass-through | not a field an SME can set |
| source | B | ai, ai_edited or reviewer | importer, dsout.js | keep |  |
| derived_from | C | origin of an AI mark; null for SME marks | dsout.js | pass-through | omit (not null) for SME marks |
| ai_original | C | what the AI version looked like | importer | pass-through |  |
| ds_ref | C | where a mark came from in the DS file | result.js, importer | pass-through |  |
| sequence | B | position in the working list; changes on reopen | dsout.js (no) | change | fix: stable creation order |
| created_at | B | time the SME drew the mark; lost on reopen | nobody | change | fix: survive save and reopen |

### Result block (used by PDF and HTML)

| Path | Class | Produced by | Read by today | Action | Note |
|---|---|---|---|---|---|
| cover.fields[], cover.marks_obtained, total_marks, percent, remark, cover_total_written | B | built from the setup and the marks | resulthtml.js, pdfpages.js | keep |  |
| questions[].number, pages, feedback_ids, handwritten_count, marks_on_copy, notes, status | B | counted | resulthtml.js, pdfpages.js | keep |  |
| questions[].question_type = 'Subjective', questions[].objective = false (UPSC) | D | hard-coded for UPSC | resulthtml.js shows 'Subjective' | needs decision | kept in the result block; removed from the JSON only |
| feedback[].* and handwritten[].* | B | built from the marks | exports | keep | feedback[].parameter and ds_ref are C |
| pages[].page, width, height, rotation | B |  | exports | keep |  |
| student.id, test.id, test.date, student.contact, cohort_details.contact | D | null | resulthtml.js passes test.id to its reaction record as null | change |  |
| overall.strengths, overall.improvements | C | DS callback | resulthtml.js, pdfpages.js | needs decision | still printed in the student PDF and HTML |
| model_answers, feedback_interactions, overall_rating, data_gaps | D |  | nobody | remove |  |
| evaluation.language, evaluation.model | C | DS callback | nobody | pass-through |  |
| HTML reaction record test_id (a separate file written by the HTML page) | D | always null | DS may read that file | needs decision | outside the Redpen JSON; left unchanged |

### Generated DS manifest

| Path | Class | Produced by | Read by today | Action | Note |
|---|---|---|---|---|---|
| schemaVersion, pageCount, generator.* | B | constants and counts | DS | keep |  |
| testStudentMappingId | C | DS manifest; null otherwise | DS | pass-through | omit when no DS draft |
| iteration.* (see Redpen JSON) | B/C | iteration.js | DS | keep | C parts omitted when absent |
| pageGeometry[].page, width, height, unit, frame, reviewerRotation | B |  | DS | keep |  |
| pageGeometry[].rotation | C | DS rotation; written as 0 when there is no DS draft, which is a guess | DS | change | write only when it came from a DS draft |
| questions[].questionNumber, pages | B |  | DS | keep |  |
| questions[].qbgQuestionId | C | DS; null otherwise | DS | pass-through | omit when none |
| questions[].questionRegions, factCheck | C | DS; [] otherwise | DS | pass-through | omit when none |
| questions[].annotationIndex[], ops[], testLevelOps[] | A/B | the SME's marks | DS | keep | omit testLevelOps when empty |
| removedAi[] | C |  | DS | pass-through | only when a DS draft was opened |

### Generated DS callback

| Path | Class | Produced by | Read by today | Action | Note |
|---|---|---|---|---|---|
| userScore, subjectivequestionsResult[].questionNumber, userScore, totalScore, rating[] | A/B | the SME's marks | DS | keep |  |
| subjectivequestionsResult[].qbgQuestionId | C | DS; null otherwise | DS | pass-through | omit when none |
| subjectivequestionsResult[].status | D | 'Finished' or 'NotAttempted': DS words that Red Pen guessed | DS | change | replace by attempted (true/false), which Red Pen knows |
| overallFeedback[summary] | A | SME's summary | DS | keep |  |
| overallFeedback[strengths, improvements] | C | carried the AI's text as if it were the SME's | DS | remove | only the SME's own text may be written |
| overallRating[], overallRatingSource | C | AI's test-level rating | DS | remove | DS already has it in its own callback |
| isTeacherEvaluationCurl | D | copied from the AI callback or false: Red Pen does not know | DS | remove |  |
| meta.model, meta.language, meta.warnings | C | AI callback meta | DS | remove | not Red Pen data |
| meta.program, totalPages, reviewer, evaluator | A/B |  | DS | keep |  |
| aiAnnotationManifestFileId, parentManifestFileId | C | DS draft; null otherwise | DS | pass-through | omit when none |
| annotationManifestFileId, iterationId, iterationNo, evaluationId, manifestVersion, annotationSchemaVersion | B |  | DS | keep |  |
| Foundation layout of the callback (key names) | D | guessed from the UPSC layout | DS | needs decision | left unchanged |

## Decision lists

**Safe to remove** (no reader, or the reader is handled in the same change): `model_answers`, `feedback_interactions`, `overall_rating`, `data_gaps`, `student.id`, `test.id`; null `student.contact`, `test.date`, `cohort_details.contact`; `color` on text, underline, circle and pen; in the generated callback `overallRating`, `overallRatingSource`, `isTeacherEvaluationCurl`, `meta.model`, `meta.language`, `meta.warnings`, and the AI's `strengths` and `improvements`.

**Change** (the field stays, the placeholder goes): null or empty values are left out instead of written (`copy.*` when not available, `question_paper`, `final_check`, `parameters_config` for Foundation, `test.name` or `test.code`, `evaluation.question_paper`, `derived_from` on SME marks, null iteration parents); hard-coded UPSC `question_type` and `objective` are left out of the JSON; callback `status` becomes `attempted`; manifest `pageGeometry[].rotation` is written only when it came from a DS draft; `created_at` and `sequence` are made stable.

**Keep as optional pass-through** (only with an opened AI draft, grouped so they are not mistaken for Red Pen data): `questions[].ds_draft` (`qbgQuestionId`, `question_regions`, `fact_check`), `evaluation.ds_draft` (`language`, `model`), `overall.ds_draft` (`strengths`, `improvements`), `ds_source`, `pages[].source_rotation`, `derived_from`, `ai_original`, `ds_ref`, annotation `parameter`, `removed_ai`, `iteration` parent fields.

**Needs decision** (left unchanged): page turn fields (`pages[].rotation`, `page_rotation`, `position_as_shown`); `meta.contact` and `meta.test_date` (no input exists; add one or drop the cover rows); fixed `negative` tone on underline and circle; the UPSC `Subjective` text in the HTML result table; AI `strengths` and `improvements` still printed in the student PDF and HTML result; `test_id: null` in the HTML reaction record file; the Foundation callback layout.

## Outcome (written after the changes were made and tested)

**Removed from the Redpen JSON and the result block:** `model_answers`, `feedback_interactions`, `overall_rating`, `data_gaps`, `student.id`, `test.id`; `student.contact`, `test.date`, `cohort_details.contact` (written only if an older saved file carried them); `color` on text, underline, circle and pen; UPSC `question_type` and `objective` (JSON only; the HTML result still shows "Subjective").

**Left out instead of written as null or empty:** `final_check` before the final check, `parameters_config` for Foundation, `question_paper` when none, `copy.kind` / `size_bytes` / `sha256` when unknown, `started_at`, `minutes_spent`, `meta.copyId` and `meta.subject` when empty, `test.subject` when empty, `test.name` or `test.code` (only the one that applies), `evaluation.question_paper`, `derived_from` on SME marks, iteration parent and mapping ids without an AI draft, `removed_ai` without an AI draft, `ds_source` without a DS draft.

**Grouped as AI-draft data, written only with an opened AI draft:** `questions[].ds_draft`, `evaluation.ds_draft`, `overall.ds_draft`, `ds_source`, `derived_from`, `ai_original`, `ds_ref`, `parameter`, `pages[].source_rotation`, iteration parents, `removed_ai`.

**Generated DS files:** removed `overallRating`, `overallRatingSource`, `isTeacherEvaluationCurl`, `meta.model`, `meta.language`, `meta.warnings` and the AI's `strengths` and `improvements`; `status` replaced by `attempted`; `pageGeometry[].rotation`, `testStudentMappingId`, `qbgQuestionId`, `questionRegions`, `factCheck`, `aiAnnotationManifestFileId`, `parentManifestFileId`, `removedAi` and `testLevelOps` are written only when they have a value.

**Fixed:** `created_at` and `sequence` now survive save, reopen and save (before: 16 of 16 and 0 of 16 for `created_at`; every `sequence` changed). `sequence` is the creation order within the evaluation, never reused.

### Found while verifying (not in the first audit)

1. **Null placeholders the first pass missed:** `question: null` on the cover total, `number: null` on underlines in `feedback_index`, `question: null` in `handwritten_index`, `derived_from.annotation_id: null`, and nulls inside `removed_ai` records. All are now left out. A rule check (no `null` anywhere in the Redpen JSON or the generated DS files) now runs in the tests.
2. **The AI's overall summary was written to the generated callback as if it were the SME's.** For a DS draft the overall feedback starts as the AI's text. New field `overall.summary_source` (`ai`, `ai_edited`, `removed`) records whether the SME changed it, and the callback carries the summary only when the SME did.
3. **`parameter` on a mark cannot be set by an SME** (the app has no input for it). It is class C. The first version of the handover report listed it as an SME field; that was wrong and is corrected.
4. **Invalid values were turned into fake ones on import** (an unknown `index` became `0`). Now the key is left out.

### Still open (needs decision, left unchanged)

Page-turn fields (`pages[].rotation`, `page_rotation`, `position_as_shown`); `meta.contact` and `meta.test_date` (no input); the fixed `negative` tone on underline and circle; the `Subjective` text in the HTML result table for UPSC; the AI's strengths and improvements still printed in the student PDF and HTML result; `test_id: null` in the HTML reaction record file; the Foundation callback layout.
