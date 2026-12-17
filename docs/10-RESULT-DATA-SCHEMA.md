# Result data schema (Redpen JSON 1.5) and DS mapping

Examples: `docs/11-SAMPLE-REDPEN-EXPORT.json` (Foundation) and `docs/12-REPRESENTATIVE-EXAMPLE.json` (UPSC). Both were produced by the real exporter; every value in them is illustrative. The same UPSC example written in DS layout is `docs/12-REPRESENTATIVE-EXAMPLE-DS-FILES.json`.
Which field is captured, computed, passed through or not capturable, and who reads it, is in `docs/13-FIELD-AUDIT.md`. The report for the Data Science team is `docs/12-DS-HANDOVER-REPORT.md`.

One evaluation is read once into a canonical result (`public/js/result.js`, `redpen.result/v1`). The JSON, the HTML and the PDF all use it.

## The rule

Red Pen writes a field only if it can capture it from the SME or compute it from what the SME did. A field it does not have is **left out**, not written as `null`, `""` or a placeholder. Values that exist only because an AI (DS) draft was opened are written only then, and are grouped so they cannot be mistaken for Red Pen data:

| Where | Group |
|---|---|
| whole file | `ds_source` (the DS callback and manifest exactly as received) |
| question | `questions[].ds_draft` (`qbgQuestionId`, `question_regions`, `fact_check`) |
| evaluation | `evaluation.ds_draft` (`language`, `model`) |
| overall feedback | `overall.ds_draft` (`strengths`, `improvements`) |
| annotation | `derived_from`, `ai_original`, `ds_ref`, `parameter` |
| page | `source_rotation` |
| iteration | `parent_iteration_id`, `parent_manifest_file_id`, `ai_manifest_file_id`, `test_student_mapping_id` |
| file | `removed_ai` |

`parameter` on an annotation can only come from a DS draft: the app has no input that sets it.

## Files in the code

| File | Job |
|---|---|
| `js/ds.js` | Reads the DS callback and manifest into the Redpen shape (an AI draft). Notes anything odd as a warning. |
| `js/result.js` | Builds the canonical result: cover, questions, feedback list, marks, pages, evaluation, warnings. |
| `js/geometry.js` | `bb`, `shape` and `tone` of every mark, from its stored position and size. |
| `js/iteration.js` | The iteration record and the manifest id (a fingerprint of the marks). |
| `js/dsout.js` | Writes the SME's work as a DS manifest and callback. |
| `js/resulthtml.js`, `js/pdfpages.js` | The HTML Result Experience and the PDF pages, from the canonical result. |
| `js/export.js` | `buildExport` (JSON), `exportPdf`, `exportHtml`, `applyImport`. |
| `js/importer.js` | Import of a saved evaluation: `validateJson` and `matchCopy` (PDF fingerprint, page count, page sizes). |

## Redpen JSON (`schema: redpen/v1`, `schema_version: 1.5`)

`?` = written only when Red Pen has the value.

```
schema, schema_version, evaluation_id, file, started_at?, exported_at, minutes_spent?, cohort
meta            { copyId?, test, student_name, reviewer, subject?, file_base, test_code? (UPSC), board?, class? (Foundation), question_paper_link? }
copy            { file, page_count, kind?, size_bytes?, sha256? }
question_paper? { name?, link? }
position_units, test_total_marks
pages[]         { width, height, rotation, unit ("pt" for a PDF page, "px" for a photo), frame, source_rotation? }
questions[]     { id, max_marks, question_type? (Foundation), marks_obtained, attempted, objective? (Foundation), annotation_counts, pages_marked[],
                  feedback_count, comment, special_cases?[], special_case_details?[], parameters?[{name,marks,max_marks,feedback}] (UPSC), ds_draft? }
overall_summary?, totals, needs_ops_review, cover_total, final_check? (only after the final check), annotation_counts
iteration, iterations[]           see below
annotations[]                      see below
removed_ai[]?                      only when an AI draft was opened
student { name }, test { name (Foundation) | code (UPSC), subject?, total_marks, question_count }, cohort_details, result
parameters_config? (UPSC), overall { status, summary, summary_source?, ds_draft? }
feedback_index[], handwritten_index[], evaluation { id, timestamp, started_at?, platform, evaluator?, source, file, file_base, question_paper?, ds_draft? }
warnings[], ds_source?
```

`student.contact`, `test.date`, `meta.contact` and `meta.test_date` have no input in the app. They are written only if an older saved file carried them. There is no `student.id`, `test.id`, `model_answers`, `feedback_interactions`, `overall_rating` or `data_gaps`.

### annotations[]

| Field | Meaning |
|---|---|
| `id` | Session-local. Regenerated whenever the file is opened. Do not use it as a key. |
| `annotation_id` | The permanent id of the mark. AI marks from DS get `ai-<manifest id>-a-<index>` or `-o-<index>`; SME marks get `a-` and 12 hex characters. |
| `type`, `page` (1-based), `question`, `scope` | Tool, page and question. A mark on the cover total has `scope: "test_total"` and **no** `question`. |
| `x`, `y`, `width?`, `height?` | Position and size, fractions of the page as opened. See `docs/12`, section 3. |
| `position`, `position_px`, `position_as_shown?`, `page_rotation?` | The same geometry in fractions, in page units, and (only for a page turned in an older file) as shown. |
| `bb`, `bb_source` | `[[x0,y0],[x1,y1]]`. `ai` = the exact box DS gave an unedited AI mark; `computed` otherwise. |
| `shape?` | Centre, scale, turn, endpoints, line, stroke path, font details. |
| `tone?`, `polarity?` | `negative`, `neutral`, `positive`. See `docs/12`, section 6. On a `text` mark the reviewer picks it in UPSC only; Foundation text marks carry no `polarity` or `tone`. |
| `color?` | Only on a highlight box (`red`, `yellow`, `green`). The other tools have fixed ink and write no colour. |
| `feedback?`, `number?`, `text?`, `font_size?`, `align?`, `rotation?`, `flip?`, `sprite_rotation?`, `points?`, `scale?`, `score?`, `stamp?` | Type-specific values. |
| `source` | `reviewer`, `ai` (unchanged AI mark) or `ai_edited`. |
| `derived_from?`, `ai_original?`, `ds_ref?`, `parameter?` | Only for AI marks. |
| `sequence` | Creation order within the evaluation: 1, 2, 3 ... A mark keeps its number; a number is never reused. Marks without one (older files, DS drafts) are numbered in file order. |
| `created_at?` | When the SME first drew the mark. Kept when the file is saved and reopened. AI marks have none. |

### Iteration

`iteration`: `iteration_id`, `iteration_no`, `actor` (`sme`), `evaluation_id?`, `manifest_file_id`, `manifest_fingerprint`, `created_at?`, `saved_at`, `found_in`, and with an AI draft `test_student_mapping_id?`, `parent_iteration_id`, `parent_manifest_file_id`, `ai_manifest_file_id`. With an AI draft the AI draft is iteration 1 and the SME review is iteration 2; without one the SME review is iteration 1.
`manifest_file_id` is `redpen-<start time>-<8 hex>`. The same marks always give the same id. The fingerprint is a fast non-cryptographic fingerprint of the marks (not of `id`, `created_at` or `sequence`).
`iterations[]` lists the AI iteration (only with an AI draft, `found_in: ds_source.manifest`) and the SME iteration.

### Overall feedback

`overall_summary` is the SME's text. With a DS draft it starts as the AI's summary; `overall.summary_source` says `ai` (unchanged), `ai_edited` or `removed`. Red Pen has no input for strengths or improvements; `overall.ds_draft` carries DS's lists, and the PDF and HTML result still print them.

### Versions

| Version | Added |
|---|---|
| 1.1 | The first version: the fields that 1.2 builds on (marks with positions, questions, totals). No real 1.1 or 1.2 file was available; they were checked with files built by removing the later fields from a 1.3 sample. |
| 1.2 | `student`, `test`, `cohort_details`, `result`, `parameters_config`, `overall`, `feedback_index`, `handwritten_index`, `evaluation`, `warnings`, `ds_source`. |
| 1.3 | `copy.sha256`, `copy.size_bytes`, `copy.kind` (the PDF fingerprint used by Import). |
| 1.4 | `annotation_id`, `source` provenance (`derived_from`, `ai_original`, `removed_ai`), `bb`, `bb_source`, `shape`, `tone`, `iteration`, `iterations`, `pages[].unit`, `pages[].frame`. |
| 1.5 | Fields Red Pen cannot capture are no longer written (see `docs/13-FIELD-AUDIT.md`); no null or empty placeholders; AI-draft fields grouped under `ds_draft`; `created_at` and `sequence` survive save and reopen; `overall.summary_source`; colour only on highlight boxes. |

Every version from 1.1 to 1.5 is accepted by the importer (checked with a 1.3 sample, a 1.4 export and files built from them with the later fields removed). Anything the importer drops or changes is listed in `warnings`.

## Writing DS files (`Export > Save DS files`)

`js/dsout.js` writes `<name>.manifest.json` (`schemaVersion` 1.1) and `<name>.callback.json` from the same data as the JSON.

| Redpen | DS manifest |
|---|---|
| `box` | `questions[].annotationIndex[]` (`type` = tone, `feedbackPoint`) |
| `text` | `ops[]` type `comment` (`text`, `tone`, `shape`) |
| `score` | `ops[]` type `circled_score` (number, `maxMarks` = the question's maximum) |
| `underline`, `strike`, `circle`, `tick`, `cross`, `stamp`, `pen`, `bracket_open`, `bracket_close`, `arrow` | `ops[]` with the same type name; geometry in `bb` and `shape` |
| cover total | `testLevelOps[]` with `scope: "test_total"` |
| `removed_ai` | `removedAi[]` |
| `ds_draft` (DS question id, regions, fact check) | `qbgQuestionId`, `questionRegions`, `factCheck`, only with an AI draft |

The callback has `userScore`, per question `questionNumber`, `userScore`, `totalScore`, `attempted` and, for UPSC, the five parameter ratings; the SME's `overallFeedback` summary (only if the SME wrote or changed it); `meta` (`program`, `totalPages`, `reviewer`, `evaluator`); `annotationManifestFileId`, `iterationId`, `iterationNo`, `evaluationId`, `manifestVersion` 2, `annotationSchemaVersion` 2; and with an AI draft `aiAnnotationManifestFileId` and `parentManifestFileId`. The AI's rating, strengths, improvements, model, language and warnings are not copied. The Foundation callback layout is not confirmed by DS.

## Reading DS files (`js/ds.js`)

### Callback (`callback_payload.json`)

| DS field | Where it goes |
|---|---|
| `userScore` | recomputed from the questions; the original stays in `ds_source` |
| `overallRating[]` | UPSC: per question `parameters[]` come from each question's `rating`; the test-level list stays in `ds_source` |
| `overallFeedback` key `summary` | `overall_summary` (the SME can edit it) |
| `overallFeedback` keys `strengths`, `improvements` | `overall.ds_draft` |
| `subjectivequestionsResult[]` | `questions[]` (marks, parameters) |
| `.qbgQuestionId` | `questions[].ds_draft.qbgQuestionId` and `ds_ref` |
| `meta.model`, `meta.language` | `evaluation.ds_draft` |
| `meta.program` | `cohort` (`UPSC` is upsc, anything else is foundation) |
| `meta.totalPages` | checked against the manifest page count |
| `meta.warnings[]` | `warnings[]` (`ds_callback_warning`) |
| the manifest ids, versions, `isTeacherEvaluationCurl` | kept in `ds_source.callback` |

### Manifest (`manifest.json`)

| DS field | Where it goes |
|---|---|
| `pageGeometry[]` | `pages[]` width and height; the rotation is kept as `source_rotation` and is **not** applied again (pdf.js already opens the page with it, and the DS boxes line up with the page as opened; DS has not confirmed this) |
| `questions[].questionRegions`, `factCheck` | `questions[].ds_draft` |
| `annotationIndex[]` | type 1 box: `bb` becomes x, y, width, height; `positive/negative/neutral` becomes green/red/yellow; `feedbackPoint` becomes feedback; `parameter` becomes `parameter` |
| `ops[]` `circled_score`, `tick`, `cross` | score, tick, cross (size set from the DS box) |
| `ops[]` `comment` | text; its `tone` becomes the polarity |
| `ops[]` `underline` | underline (neighbouring pieces on one line are joined; `ds_ref.indexes` lists every original op). A DS underline's positive tone is not kept: Red Pen underlines are always red. |
| `ops[]` `circle`, `strike`, and the new types `stamp`, `pen`, `bracket_*`, `arrow` | the same marks (the new types are read from `shape`) |
| other `ops[]` types | not drawn; `warnings[]` says so; the original stays in `ds_source` |

## Warnings raised

`ds_box_without_feedback`, `ds_annotation_type_unknown`, `ds_op_type_unknown`, `ds_parameter_unknown`, `ds_question_not_in_manifest`, `ds_question_not_in_callback`, `ds_page_count_mismatch`, `ds_program_missing`, `ds_callback_warning`, `box_without_feedback`, `marks_missing`, `question_without_marks_on_copy`, `student_name_missing`, `totals_differ`.

## Adding a cohort or an annotation type

- New cohort: add its fields to `cohort_details` and the cover fields in `result.js`, and its pages in `pdfpages.js` / `resulthtml.js`. Common parts need no change.
- New annotation type: add it to the type lists in `export.js` and `importer.js`, to `geometry.js` (so it gets a `bb`) and to `dsout.js`.
- New DS annotation or op type: add one branch in `ds.js`. Until then it is kept in `ds_source` and flagged in `warnings`.

A picture-by-picture explanation of `x`, `y`, `width`, `height` and `bb` for every mark, and of where the question type is stored, is in `docs/14-MARK-COORDINATES.html`.
