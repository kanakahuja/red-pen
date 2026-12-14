# Red Pen: annotation JSON and position data, for the Data Science team

Red Pen JSON `redpen/v1`, `schema_version` 1.5. Prepared 2026-12-11.

**What this is.** A description of the data Red Pen really writes: what the SME does, what Red Pen computes from it, and how every mark's position is captured. It is documentation only. Each field named here was checked in the code and in JSON produced by the code. Fields Red Pen cannot capture are listed in section 8 and are not written.

**About DS production files.** The `callback_payload.json` and `manifest.json` used so far come from production and were used as **reference only**: to learn DS's layout and to test "Open AI draft". They do not define what Red Pen contains. Some Red Pen fields exist only because an AI (DS) draft was opened; they are written only then, are grouped (`ds_source`, `ds_draft`, `derived_from`, `ai_original`, `ds_ref`, `removed_ai`), and are not Red Pen data. Everything else in this report is Red Pen's own.

**Files that go with this report.**
- `docs/12-REPRESENTATIVE-EXAMPLE.json`: a full Redpen JSON for a made-up UPSC copy (illustrative values).
- `docs/12-REPRESENTATIVE-EXAMPLE-DS-FILES.json`: the same example in DS layout (manifest and callback).
- `docs/11-SAMPLE-REDPEN-EXPORT.json`: a made-up Foundation copy.
- `docs/13-FIELD-AUDIT.md`: every field, where it comes from, who reads it, what was decided.
- `docs/10-RESULT-DATA-SCHEMA.md`: the schema reference and version history.

## 1. Overview

Red Pen is a browser tool in which an SME marks a student's answer copy and gives marks. It has no backend. The SME's work is saved as one JSON file. The same data also produces an annotated PDF, an HTML result for the student, and, on request, a manifest and callback in DS layout.

Rule for every field: **Red Pen writes a field only if it can capture it from the SME or compute it from what the SME did.** A field Red Pen does not have is left out. It is not written as `null`, an empty string or a placeholder. (Checked: the exported JSON and the generated DS files contain no `null` values.)

Letters used below: **A** = captured from the SME in the screen (a click, a drag, typing, a choice); **B** = computed by Red Pen from A.

## 2. Red Pen JSON

`?` means the field is written only when Red Pen has a value. Full example: `docs/12-REPRESENTATIVE-EXAMPLE.json`.

| Group | Fields | Class |
|---|---|---|
| Identity | `schema` (`redpen/v1`), `schema_version` (`1.5`), `evaluation_id`, `file`, `started_at`, `exported_at`, `minutes_spent` | B |
| Setup | `cohort` (`foundation` or `upsc`), `meta` (`test`, `student_name`, `reviewer`, `subject`, `board` and `class` for Foundation, `test_code` for UPSC, `copyId`, `file_base`, `question_paper_link?`), `test_total_marks`, `question_paper?` | A |
| Copy | `copy` (`file`, `page_count`, `kind?`, `size_bytes?`, `sha256?`: a fingerprint of the PDF, used to check the same PDF is reopened) | A/B |
| Pages | `pages[]` (`width`, `height`, `unit` `pt`, `frame` `as_opened`, `rotation`) | B |
| Questions | `questions[]` (`id`, `max_marks`, `marks_obtained`, `attempted`, `comment`, counts, `pages_marked[]`, `question_type?` and `objective?` for Foundation, `parameters[]` for UPSC: `name`, `marks`, `max_marks`, `feedback`) | A/B |
| Overall | `overall_summary`, `overall` (`status`, `summary`) | A |
| Totals | `totals`, `result`, `cover_total` (is the total written on the cover page), `annotation_counts` | B |
| Final check | `final_check?`: what the SME was shown and confirmed at the end (written once the SME has done the final check) | B |
| Iteration | `iteration` (`iteration_id`, `iteration_no`, `actor`, `manifest_file_id`, `manifest_fingerprint`, `saved_at`...), `iterations[]` | B |
| Marks | `annotations[]` (see sections 3 and 4) | A/B |
| Lists | `feedback_index[]` (numbered boxes and underlines with a comment), `handwritten_index[]` (other marks), `student`, `test`, `cohort_details`, `evaluation`, `warnings[]` | B |

Iteration: `manifest_file_id` looks like `redpen-20260115T090000-1f3a9c2e`. The same marks give the same id, and any change gives a new one. With an AI draft, the AI draft is iteration 1 and the SME's review is iteration 2; without one, the SME's review is iteration 1.

**Every mark** carries: `annotation_id` (permanent: never changes when the file is saved and reopened), `id` (valid for one session only; do not use as a key), `type`, `page` (1-based), `question`, `source`, `sequence`, `created_at?`, and its position fields (section 3). `sequence` is the creation order inside the evaluation: 1, 2, 3 ... A mark keeps its number for life, a number is never reused, and it survives saving and reopening. `created_at` is the time the SME first drew the mark; it also survives saving and reopening. A mark that belongs to no question (the total written on the cover page) has `scope: "test_total"` and no `question` key. `source` is `reviewer` (the SME's own mark); `ai` and `ai_edited` exist only for marks that came from an opened AI draft.

**When an AI draft was opened** the file also carries `ds_source` (the two DS files, unchanged), `questions[].ds_draft`, `evaluation.ds_draft`, `overall.ds_draft` and, on AI marks, `derived_from`, `ai_original`, `ds_ref`; and `removed_ai[]` (AI marks the SME deleted, with when and why: `deleted`, `empty`, `not_attempted` or `cleared`). For an AI draft the overall feedback starts as the AI's text, and `overall.summary_source` says whether the SME left it (`ai`), changed it (`ai_edited`) or removed it (`removed`).

## 3. How Red Pen captures position and coordinates

This is the part DS will read most. Everything here was read from the drawing code (`app.js`, `export.js`, `geometry.js`) and then checked by drawing every mark with real pointer gestures (section 3.4).

### 3.1 The frame

- Every position is a **fraction (0 to 1) of the page as opened by pdf.js**, which already applies the PDF's own `/Rotate`. Origin is the **top-left** corner; `x` grows to the right and `y` grows downward.
- The screen position is turned into that fraction at the moment of the click: `(pointer x - page left) / page width on screen`, and the same for `y`. So **zoom and screen size are never stored**, and a mark drawn at 100% and one drawn at 130% on the same spot have the same `x`, `y`.
- Values are rounded to 4 decimals. `position_px` is the same position in the page's own units (PDF points, or image pixels): `fraction * pages[].width` and `* pages[].height`.
- A page turn (`pages[].rotation`) can only come from an older saved file; the turn buttons were removed from the app. If a page was turned, the pointer position is converted back to the as-opened frame before it is stored, and `position_as_shown` and `page_rotation` say where the mark appears on the turned page.
- Not confirmed: whether DS boxes for pages with rotation 90, 180 or 270 are in this same frame (open question 1).

### 3.2 What `x` and `y` mean, per tool

| Tool (type) | Gesture | Stored by the app | `x`, `y` mean | `bb` is |
|---|---|---|---|---|
| Highlight (`box`) | drag a rectangle; then write the feedback and pick a colour | `x`, `y`, `width`, `height` | top-left of the rectangle | the rectangle |
| Circle (`circle`) | drag a rectangle | `x`, `y`, `width`, `height` | top-left | the rectangle |
| Underline (`underline`) | drag along the text; the comment is optional | `x`, `y`, `width` (no height) | `x`: left end; `y`: where the drag started (vertical movement is ignored) | `[[x, y-0.001], [x+width, y+0.001]]` (fixed thickness 0.002) |
| Strike (`strike`) | drag along the text | `x`, `y`, `width` | as underline | as underline |
| Tick, Cross (`tick`, `cross`) | click | `x`, `y`, `scale?` | the **centre** of the picture | box of the picture around the centre; its size is `scale` times the default |
| Stamp (`stamp`) | pick a stamp, click (one per question) | `x`, `y`, `stamp`, `scale?` | centre | as tick |
| Score (`score`) | click, then type the marks (the question's marks are pre-filled) | `x`, `y`, `score`, `scale?` | centre of the circled number | estimated (see 3.3) |
| Text (`text`) | click, then type; choose a polarity | `x`, `y`, `width`, `text`, `font_size`, `align`, `rotation`, `polarity` | **top-left** of the text box; the width is 0.4 of the page; within 0.4 of the right edge it shrinks (never below 0.15) and `x` is moved left so the box fits; no height is stored | estimated from the text length and font size (see 3.3) |
| Arrow (`arrow`) | click | `x`, `y`, `rotation`, `flip`, `scale?` | centre | the box around the turned picture |
| Opening / closing bracket (`bracket_open`, `bracket_close`) | click (a standard-size bracket centred on the click) or drag a rectangle | `x`, `y`, `width`, `height`, `sprite_rotation?` | top-left of the box | the box; the picture is stretched to it |
| Pen (`pen`) | free draw | `x`, `y`, `width`, `height`, `points` | top-left of the **extent of the drawn path** | the extent of the path |

Moving or resizing a mark afterwards changes the same fields, and keeps them inside the page. Marks that are too small are discarded when released (a box, circle or bracket narrower than 0.006 or lower than 0.01; an underline or strike narrower than 0.02; a pen stroke with fewer than 3 points, or whose extent is below 0.006 in both directions).

Details that DS needs:
- **Arrow:** `rotation` is in degrees, clockwise, on the page as opened; 0 means pointing **left** (the picture as drawn). `flip: true` mirrors it so it points right. `shape.endpoints.tail` and `.head` are the two ends as page fractions; `head` is the pointed end. Checked against the real picture: its head is on the left.
- **Bracket:** `sprite_rotation` is 0, 90, 180 or 270 and is left out when 0. It is how the picture was turned when it was put down, so it stood upright on the page the SME saw.
- **Pen:** `points` are **relative to the stroke's own box** (0 to 1 inside `x, y, width, height`), not to the page. `shape.path` is the same stroke as page fractions and is the one to use. At most about 250 points are kept per stroke. Stroke width is a constant (0.0045 of the page width); pressure and timing are not captured.
- **Score and tick sizes** follow the page width (a tick is about 7.5% of the page width at `scale` 1).

### 3.3 The box (`bb`) and `shape`

`bb = [[x0, y0], [x1, y1]]` in the same fractions, written for every mark. `bb_source` is `computed` for every mark the SME drew. For an AI mark nobody changed it is `ai` and `bb` is exactly the box DS gave. `shape` carries what a box cannot: `centre`, `scale`, `rotationDeg`, `flip`, `endpoints`, `line {x0, x1, y}`, `path`, `spriteRotationDeg`, font details.
**Sizes that are estimates:** for `score`, `text` and a stamp drawn as words, the real size depends on the words and the font, so `bb` is an estimate and `shape.approximate` is `true`. The `bb` height of an underline or strike is a fixed thickness. These are the only places where the `bb` is not exact.

### 3.4 What was checked

For all 13 types a real pointer gesture was made at known page fractions, with the app showing the page at 100% zoom. The expected values were calculated from the gesture, not read from the app. All 13 types stored what the table in 3.2 says (within 0.004 of a page, about 3 screen pixels). The page was then zoomed from 100% to 130% (the page grew from 826 to 1074 pixels on screen): the same marks were at the same page fractions, and a tick clicked at the same fraction at the new zoom was stored with the same `x`, `y`. Then each type was saved, reopened and saved again: page, question, position, size, shape, text, `created_at` and `sequence` came back unchanged. Counts are in section 9.

### 3.5 How a mark is redrawn

From the page size (`pages[].width`, `height`) and the mark's `page`, `x`, `y`, `width`, `height`, plus `scale`, `rotation`, `flip`, `sprite_rotation` and `shape.path` where they apply; or, more simply, from `bb` and `shape`. A mark is placed on the page as opened. If an older file turned the page, the mark is turned with it.

## 4. Annotation types

All 13 are written in the same way: the common fields in section 2, then these.

| `type` | Extra fields | Notes |
|---|---|---|
| `box` | `width`, `height`, `color`, `polarity`, `tone`, `feedback`, `number` | The only mark whose colour the SME chooses. `feedback` is required. |
| `text` | `width`, `text`, `font_size` (new texts start at 9), `align`, `rotation`, `polarity`, `tone` | Polarity must be chosen before a new text can be finished. |
| `underline` | `width`, `feedback?`, `polarity`, `tone`, `shape.line` | The comment is optional. Polarity and tone are fixed to `negative`: there is no choice (section 6). |
| `strike` | `width`, `shape.line` | |
| `circle` | `width`, `height`, `tone` | Tone is fixed to `negative`. |
| `tick`, `cross` | `scale?`, `shape` | |
| `stamp` | `stamp`, `scale?`, `shape` | One per question, only for attempted subjective questions. |
| `score` | `score` (text, for example `3` or `7/20`), `scale?`, `shape` | The cover total has `scope: "test_total"`. |
| `bracket_open`, `bracket_close` | `width`, `height`, `sprite_rotation?`, `shape` | |
| `arrow` | `rotation`, `flip`, `scale?`, `shape` (with `endpoints`) | |
| `pen` | `width`, `height`, `points`, `shape` (with `path`) | |

Overall feedback is the free text `overall_summary` (also `overall.summary`). The SME's written feedback on a question is `questions[].comment` (the note for special cases) and, for UPSC, `parameters[].feedback`.

Real output for one of each kind (illustrative values, real structure):

```json
{
  "id": "76fm7zt",
  "type": "text",
  "page": 1,
  "question": 1,
  "x": 0.66,
  "y": 0.4,
  "width": 0.3,
  "text": "Wrong: it is a fixed exchange rate that conflicts with free capital flow.",
  "font_size": 9,
  "align": "left",
  "rotation": 0,
  "polarity": "negative",
  "source": "reviewer",
  "annotation_id": "a-0d31f5e0bc68",
  "position": {
    "x": 0.66,
    "y": 0.4
  },
  "position_px": {
    "x": 392.9,
    "y": 336.8
  },
  "bb": [
    [
      0.66,
      0.4
    ],
    [
      0.96,
      0.4707
    ]
  ],
  "bb_source": "computed",
  "shape": {
    "fontSize": 9,
    "align": "left",
    "rotationDeg": 0,
    "lines": 4,
    "approximate": true
  },
  "tone": "negative",
  "sequence": 2,
  "created_at": "2026-01-15T09:06:00.000Z"
}
```

```json
{
  "id": "q4t0yji",
  "type": "arrow",
  "page": 1,
  "question": 1,
  "x": 0.4,
  "y": 0.84,
  "scale": 1.2,
  "rotation": 90,
  "flip": false,
  "source": "reviewer",
  "annotation_id": "a-0900cfb0e726",
  "position": {
    "x": 0.4,
    "y": 0.84
  },
  "position_px": {
    "x": 238.1,
    "y": 707.2
  },
  "bb": [
    [
      0.3832,
      0.7976
    ],
    [
      0.4168,
      0.8824
    ]
  ],
  "bb_source": "computed",
  "shape": {
    "centre": [
      0.4,
      0.84
    ],
    "scale": 1.2,
    "rotationDeg": 90,
    "flip": false,
    "pointsToward": "head",
    "endpoints": {
      "tail": [
        0.4,
        0.8824
      ],
      "head": [
        0.4,
        0.7976
      ]
    }
  },
  "sequence": 12,
  "created_at": "2026-01-15T09:16:00.000Z"
}
```

```json
{
  "id": "lycmt9m",
  "type": "pen",
  "page": 1,
  "question": 1,
  "x": 0.18,
  "y": 0.88,
  "width": 0.25,
  "height": 0.04,
  "points": [
    [
      0,
      0.8
    ],
    [
      0.3,
      0.1
    ],
    [
      0.6,
      0.9
    ],
    [
      1,
      0.2
    ]
  ],
  "source": "reviewer",
  "annotation_id": "a-5d1dc71170c8",
  "position": {
    "x": 0.18,
    "y": 0.88,
    "width": 0.25,
    "height": 0.04
  },
  "position_px": {
    "x": 107.2,
    "y": 740.9,
    "width": 148.8,
    "height": 33.7
  },
  "bb": [
    [
      0.18,
      0.884
    ],
    [
      0.43,
      0.916
    ]
  ],
  "bb_source": "computed",
  "shape": {
    "path": [
      [
        0.18,
        0.912
      ],
      [
        0.255,
        0.884
      ],
      [
        0.33,
        0.916
      ],
      [
        0.43,
        0.888
      ]
    ],
    "stroke": {
      "width": 0.0045,
      "unit": "page_width_fraction"
    }
  },
  "sequence": 13,
  "created_at": "2026-01-15T09:17:00.000Z"
}
```

## 5. Polarity

| DS expectation | Red Pen colour | Value stored | Shown to the SME as |
|---|---|---|---|
| Red, negative or incorrect | red | `negative` | "Mistake" |
| Yellow, needs improvement | yellow | `neutral` | "Improve" |
| Green, positive or correct | green | `positive` | "Correct" |

Red Pen stores the **word** (`negative`, `neutral`, `positive`) as its own field; it is not worked out from how the mark looks. The value `needs_improvement` does not exist (open question 2).

- **Highlight box:** the SME picks a colour. The file has `color` and the matching `polarity` and `tone`.
- **Text:** the SME must choose one of the three. It is stored in `polarity` and `tone` and shown as a dot beside the text. The text itself is always red. Old texts saved before polarity existed have none.
- **Underline and circle:** the ink is fixed red and the tool offers no choice. The file says `tone: "negative"` for them. That is a fixed default, **not an SME judgement**.
- **Tick, cross, strike, score, stamp, brackets, arrow, pen:** no polarity and no tone.

The three texts in the example differ only in `polarity`, `tone` and `text`: negative `"Wrong: it is a fixed exchange rate that conflicts with free capital flow."`, neutral `"Explain how a rate cut causes outflows and rupee pressure."`, positive `"Good link between inflation targeting and RBI autonomy."`.

## 6. Example

`docs/12-REPRESENTATIVE-EXAMPLE.json` was produced by the real exporter from a made-up two-page UPSC copy. **All values are illustrative**: the student, reviewer, ids, marks, texts and times are invented. It contains question 1 and 2 with their marks and parameter marks; a highlight box with feedback; three text marks, one per polarity (negative, neutral, positive); an underline with a comment; a strike; a circle; a tick and a cross; an opening and a closing bracket; an arrow; a freehand stroke; a stamp; question scores; the cover total; and a `final_check`. It has no AI-draft fields. The same example in DS layout is `docs/12-REPRESENTATIVE-EXAMPLE-DS-FILES.json`; both files parse as JSON and are accepted by the importer.

There is no "question region" in the example because Red Pen has no tool to draw one (section 8).

## 7. Open Questions for DS

Only things Red Pen needs from DS.

1. **Coordinate frame for rotated pages.** Are DS `bb` values measured on the page as displayed (after the PDF's `/Rotate`), or on the stored page? How is DS's `rotation` computed: the PDF's own `/Rotate`, or a detected scan orientation? Red Pen assumes the displayed page and does not apply `rotation` again. This is not proven for pages with rotation 90, 180 or 270.
2. **Polarity values.** Red Pen writes `negative`, `neutral`, `positive` (yellow = `neutral`). Does DS want `needs_improvement`, or is `neutral` fine? Will DS accept `neutral` as a `tone` on `ops`?
3. **New op types and `shape`.** Does DS accept `bracket_open`, `bracket_close`, `arrow`, `pen`, `stamp`, `strike`, `cross`, and the `shape` object (angle, endpoints, stroke path in page fractions, orientation)? Is a path in page fractions enough, or does DS need pressure and timing?
4. **AI and SME separation.** Red Pen keeps the AI manifest untouched, writes a separate SME manifest, and marks each mark `ai`, `ai_edited` or `sme`. Is that the intended model, or does DS expect AI marks only in `annotationIndex` and SME marks only in `ops`?
5. **Versioning and ids.** Is manifest `schemaVersion` 1.1 and callback `manifestVersion` / `annotationSchemaVersion` 2 right? Who assigns `manifestFileId`: Red Pen (`redpen-<start time>-<8 hex>`) or DS? Should `annotationManifestFileId` change when an SME saves?
6. **Metadata for the Golden Dataset.** What else does DS need per mark or per evaluation? Today Red Pen records the reviewer once per evaluation (not per mark), when each mark was drawn, the order, and which AI marks were deleted (with a reason code set by Red Pen, not typed by the SME).
7. **Underline tone and pieces.** DS can mark an underline positive. Red Pen underlines are always red, so a positive DS underline arrives as negative. Should Red Pen offer a tone for underlines? Does DS need the many small underline pieces, or one underline per line (what Red Pen writes)?
8. **New iteration.** When does a second evaluation pass on the same copy start a new iteration? Red Pen has no action for it today: reopening a saved file continues the same iteration.
9. **Delivery.** Red Pen writes the manifest and the callback as two separate downloads. Is that acceptable, or should it be one zip, or an upload?

## 8. What Red Pen does not and cannot capture

Not captured, therefore not written:
- Student id, test id, test date and student contact: the app has no input for them.
- Model answers: Red Pen has none. (The student's HTML result page saves its own separate reaction and rating files; they are not part of the Redpen JSON.)
- A question region or highlight of the whole question: Red Pen has no tool to draw one. The Highlight tool marks a part of the answer and gives feedback; it is not a question region.
- A `parameter` (introduction, content...) on an individual mark: the app has no input that sets it. It exists only on marks that came from an AI draft.
- SME-written strengths and improvements for the whole copy: no input exists.
- Which SME made each mark (only one reviewer name per evaluation), reasons for deleting an AI mark, a new iteration.
- The PDF's own rotation value for copies that did not come from DS: Red Pen does not record it.
- Pen pressure or timing; exact sizes of text, score and word-only stamps (estimated, section 3.3).

Known behaviours to be aware of:
- Two marks of the same type on exactly the same spot are treated as one when a file is reopened (the importer says so in a warning). Marks that differ in position, size or words are never merged.
- When a DS draft is opened, DS's many small underline pieces are joined into one underline per text line, and a tick or cross is resized to the box DS gave.
- Page-turn fields (`pages[].rotation`, `page_rotation`, `position_as_shown`) exist only for older files; the turn buttons were removed.
- The generated callback does not copy the AI's rating, strengths, improvements, model, language or warnings. The student PDF and HTML result still print the AI's strengths and improvements when a DS draft was opened (a decision for Product, not changed).
- The Foundation callback layout is not confirmed by DS.

## 9. Test results and what was not verified

All checks ran in headless Chrome against the real app code. Numbers are checks passed of checks run:

| Suite | Passed |
|---|---|
| Identity and AI/SME separation (DS draft, edit, delete, save, reopen) | 39 of 39 |
| Iteration and manifest ids | 16 of 16 |
| DS manifest and callback generation, and reading them back | 37 of 37 |
| Full validation (geometry, boxes, types, polarity, brackets, arrows, strokes, reconstruction, compatibility) | 96 of 96 |
| Position and gesture tests (all 13 types, zoom, save and reopen) | 27 of 27 |
| Removed fields, AI-only fields, old versions, `created_at` and `sequence`, no nulls | 41 of 41 |
| Full regression (every tool, both cohorts, PDF, HTML, JSON, DS files, import) | 119 of 119 |

Not verified: a real iPad and Apple Pencil; real answer-copy PDFs (all tests used generated PDFs); any browser except Chrome; real DS pages with rotation 90, 180 or 270; and real saved files of schema 1.1 and 1.2 (none was available, so they were built by removing the later fields from a 1.3 sample).

## 10. Next steps

1. DS answers the nine questions above, starting with 1 (frame) and 4 (AI/SME model).
2. With a real DS PDF that has rotated pages, overlay the boxes to settle question 1.
3. Product decides: strengths and improvements in the student result, an underline tone, a "new iteration" action, and whether to add inputs for test date, contact, student and test id.
4. Then freeze the schema and test on real answer copies and a real iPad with Pencil.
