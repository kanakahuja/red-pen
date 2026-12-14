# Redpen

Mark student answer copies like a teacher: boxes with feedback, ticks, crosses, underlines, strike-through, circled scores, stamps, handwritten text, circle, pen, opening and closing brackets, and arrows. Output is a JSON file (golden dataset), an annotated PDF and an HTML copy of the evaluation.

Static site. No build step, no backend, no CDN: everything is in `public/`.

## Run locally

```
python3 scripts/serve.py 3000     # serves public/ with the same headers as production
```

Open http://localhost:3000. Click **Demo** to try without a file.

## Deploy (Vercel)

1. Push this folder to a Git repo.
2. Vercel → New Project → import the repo. Framework: **Other**. Leave build command empty.
3. `vercel.json` sets the output folder (`public`), security headers and caching.
4. Turn on **Deployment Protection** (Vercel SSO or password). Copies contain student data.

## Settings

`public/js/config.js`

| Key | Purpose |
|---|---|
| `submitUrl` | If set, **Submit** POSTs the review JSON to this URL. If empty, Submit offers JSON, PDF and HTML downloads. |
| `submitHeaders` | Extra headers for that request (e.g. an auth token). |

If `submitUrl` is on another origin, it must allow CORS and be reachable under the CSP `connect-src` in `vercel.json`.

## How it works

- Pages are drawn on canvas (PDF via pdf.js, photos as images). Annotations are stored per page in coordinates relative to page size, so they survive zoom and export.
- Work autosaves in the browser (`localStorage`) per file. The JSON export is the source of truth. Closing with unsaved changes shows a warning.
- **Open saved JSON** resumes a review. **Open AI draft** loads an AI-evaluated JSON and marks what the reviewer edited or added.

### Setting up a test (the setup page)

The app opens on a setup page with three steps. The tools, question strip and side panel stay hidden until the evaluation starts.

1. **Question paper.** Upload a PDF or photo, or paste a link (or skip). It then stays open on the left for the rest of the setup and the evaluation.
2. **Test details**, filled in once while the question paper is in view: reviewer name, team (Foundation or UPSC), subject (a dropdown for the team, with "Others" to type one), paper name (for UPSC there is no paper name, so it asks for the **test code**), board and class (Foundation only), number of questions, total marks, and for each question its max marks and (Foundation only) its type: Diagram, Long Answer, MCQ, Numerical, Short Answer, True/False, Fill in the blank, One word, Matching, Language, Assertion Reason, Comprehensive, Case Study, or Others (type a name and tick Objective if it is all-or-nothing). "Same type for all" fills every question at once. MCQ, True/False, Fill in the blank, One word, Matching and Assertion Reason are objective: full marks or zero, no stamp. In UPSC every question is subjective, so no type is asked. Back keeps what was typed. **The team decides the fields**: Foundation shows total and question marks; UPSC adds five parameters (marks out of 5 and feedback each) and an overall summary.
3. **Answer copy.** Type the **student's name**, choose the student's PDF or photos, then press **Start evaluation**. The name is asked for every copy, and the screen shows how the files will be named.

For the next copy of the same test, **New copy** goes straight to step 3. The test details and the question paper are kept (use Change to edit them), and the marks start clean. **Copy details** in the header edits the details during an evaluation. Not attempted is set per copy, in the question strip.

### Submit, final check and export

**Export is hidden until the SME presses Submit and finishes the final check.** If something is missing, Submit lists what to fix, and each line takes the SME there. Otherwise the check has three short steps, each with one tick:

1. **Marks.** First, the **total for the whole test goes on the cover page of the copy**: one button writes it (for example 12/20) as a circled mark on page 1, which the SME can move or resize afterwards. Continue and Export wait for it, and the check offers to update it if the marks change later. Then the total, and one row per question with its marks and number of marks on the copy. Rows that need a second look are flagged: no feedback box, marks and box colours differ, a circled score that differs from the marks, marks that start on an earlier page than the question before, an objective question with part marks, a not-attempted question that has marks. Total marks that do not match the questions are shown above the table. The total for the whole test (for example 10 out of 20) is shown first, and the tick asks whether it is fair for this copy.
2. **Pages.** A thumbnail of every page as it will be saved, with its mark count and flags: turned, no marks, not scrolled to. Tap a page to go to it.
3. **Guidelines.** Four short points and one tick: no bonus or extra marks (the data trains AI models), every question has marks and feedback (not attempted questions are marked Not attempted), special cases get a note, and is the total for the whole test fair for this copy. Then Save HTML, Save PDF and Save JSON appear, with **Start next copy**.

All three ticks are needed. Any later change to marks, notes or the copy hides Export again until the next check. **More** keeps Open saved JSON, Open AI draft and Clear all.

Only these stop Submit or a download (marks adding up to more than the test total is one of them: no extra marks): a question that is neither marked nor set to not attempted, marks outside 0 to the maximum or not in steps of 0.5, a box without a comment, or missing test details. Everything else is a note the SME can read and ignore.

### Marking one question at a time

The strip at the top is where the SME works. Pick a question (Q1, Q2…), highlight the answer and write the feedback on the copy, type the marks in the **Marks** box of that strip, then press **Next question** (or Enter in the Marks box). After the last question the button becomes **Finish and check**. **Not attempted** sits in the same strip. Keys: `]` next question, `[` previous, `1` to `9` jump to that question.

Each chip shows how many marks are on that question, and the side panel lists every question with its marks, so the SME can see what is done. The side panel also holds the extra details of the current question (UPSC parameters, special cases) (the UPSC Overall feedback box sits at the top of the side panel, above the questions). Special cases (poor handwriting, not legible, written elsewhere, and more, or **Other**) are ticked in the side panel. A ticked case moves to the top and opens its own comment box, so the SME can say what and where. There is also a note box for each question. To move one mark to another question, open it and change **Question** in its popover. The final check warns when every mark on the copy is on a single question.

If a marks value is not possible (for example 3 on a 1-mark question), a red message under the box says what is wrong and what to enter: "3 is more than the 1 mark for this question. Enter a number from 0 to 1." The wrong value stays in the box, Next question waits until it is fixed, and Submit lists it. UPSC parameter marks give the same kind of message. Each wrong value that was typed is saved in the JSON.

### Turning pages and resizing

There are no page-turn buttons (they were removed). A page turn already saved in an imported JSON is still shown and exported. In that case, only the page turns. Marks stay on the same part of the answer, move to where that part now appears, and stay upright and readable (ticks, scores, text and badges are never turned; boxes, circles, pens and underlines follow the page's direction; opening and closing brackets are pictures that turn with the page and keep their identity). Stored positions are always on the page as opened, so turning again and again never shifts anything. The same holds in the PDF and the HTML copy. The turn is saved in the JSON, PDF and HTML. Select a tick, cross, stamp or circled score and drag its corner handle to make it bigger or smaller. Text size is set in its popover.

### Question paper

The **Question paper** opens beside the copy as soon as the SME starts. Upload a PDF or image in Copy details, or paste a link. Drag the edge between the paper and the copy (or use the left and right arrow keys on it) to change how much of each shows; the width is remembered. Use the **− 100% +** buttons in its header to zoom (click the percentage to reset, or pinch / Ctrl + scroll over it); the same panel is used in every step. Links that the browser cannot read (for example Drive pages) open in a new tab with **Open link**. The Question paper button in the header opens or closes it, or asks for a file if there is none yet.

## iPad and tablets

- Touch screens get bigger buttons, handles and colour dots (44px targets, 22px handles with a larger touch area). Desktop is unchanged.
- Portrait tablets stack the tools, the copy and the marks panel. The marks panel folds away with the arrow at the end of its tab row.
- Pinch with two fingers to zoom the copy. The marks stay on the same part of the answer at every zoom and turn.
- Until a Pencil (or pen) is used, a finger can draw. After that a finger only scrolls, zooms and edits marks that are already there; the Pencil marks. A second finger while drawing is a pinch, not a mark.

## The HTML copy, the PDF and the JSON

All three come from one canonical result (see `docs/10-RESULT-DATA-SCHEMA.md`).

- **HTML (`.evaluated.html`)** is the student Result Experience: cover (name, circled marks, remark, question table), for UPSC the parameter-wise marks and overall feedback pages, then the evaluated copy. Each numbered box is tied to its feedback by id (same number and colour). Feedback opens one card at a time: the first highlight from the top opens first and the next opens as the student scrolls; a tap on a badge opens or closes that card. **Hide Feedback / Show Feedback** hides boxes, cards and the handwritten marks. Thumbs up/down (down opens reasons and a comment), **Report** on a highlight and on the whole evaluation, a star rating, and **Your answers / Model answers** tabs. Reactions stay on the device and can be saved with **Save my responses**. Ticks, crosses, underlines, circled scores, strikes and stamps are drawn on the page and do not open a card. Turned pages keep their marks upright and in place. Printing shows every card.
- **PDF (`.annotated.pdf`)** is the cover (and for UPSC the parameter-wise and overall pages), the copy with its marks, then a consolidated feedback section: every highlight number and colour with its question, page and text. Foundation has no parameter or overall pages.
- **JSON (`.redpen.json`)** keeps the earlier fields and adds the canonical result and warnings. Only what Red Pen can capture or compute is written: a field is left out, not set to null, when Red Pen does not have it. Values that exist only because an AI draft was opened are written only then, and are grouped (`ds_source`, `ds_draft`, `derived_from`, `removed_ai`). The DS callback and manifest, when used, are stored unchanged in `ds_source`. The field list and the decision for each field are in `docs/13-FIELD-AUDIT.md`; the report for the Data Science team is `docs/12-DS-HANDOVER-REPORT.md`.
- **DS files (Export > Save DS files)** writes `<name>.manifest.json` and `<name>.callback.json` in the DS layout (manifest `schemaVersion` 1.1) for the SME's marks, with the iteration and the manifest ids. Nothing the AI said is repeated in them.
- **Open AI draft** accepts one Redpen JSON, or the two DS files together (callback and manifest, pick both).

## Saved file names

Downloads are named **`testcode_studentname`** for both teams, using the UPSC test code or the Foundation paper name: for example `SD2630_Siddharth-Jain.redpen.json`, `.annotated.pdf` and `.evaluated.html`. Spaces become hyphens and characters that are not allowed in file names are dropped.

## JSON format (`redpen/v1`, schema_version 1.5, see docs/10-RESULT-DATA-SCHEMA.md)

```
{ schema, schema_version, evaluation_id, file, started_at, exported_at, minutes_spent,
  cohort, meta{copyId,test,student_name,test_code?,file_base,reviewer,subject,board?,class?,question_paper_link?},
  copy{file,page_count,kind?,size_bytes?,sha256?}, question_paper?{name?,link?}, position_units,
  test_total_marks, annotation_counts{total,box_red,box_yellow,box_green,tick,cross,underline,strike,score,stamp,text,circle,pen,bracket_open,bracket_close,arrow},
  pages[{width,height,rotation,unit,frame,source_rotation?}],
  questions[{id,max_marks,question_type?,marks_obtained,attempted,objective?,comment,pages_marked[],feedback_count,
             annotation_counts{...same keys},special_cases?,parameters?[{name,marks,max_marks,feedback}],ds_draft?{qbgQuestionId?,question_regions?,fact_check?}}],
  overall_summary?, totals{marks_obtained,total_marks,percent,remark,questions_attempted,questions_not_attempted[]},
  needs_ops_review, cover_total{written,value,matches_total,page,position},
  final_check?{completed_at,checks[],total_confirmed,cover_total_written,no_bonus_marks_confirmed,warnings_shown[],warnings[{message,kind,question,page}],
              question_flags[],page_flags[],pages_viewed[],pages_not_viewed[],input_errors[{question,typed,problem,at}]},
  iteration{iteration_id,iteration_no,actor,manifest_file_id,manifest_fingerprint,saved_at,...}, iterations[],
  annotations[{id,annotation_id,type,page,question?,scope?,x,y,width?,height?,position,position_px,bb,bb_source,shape?,tone?,
               position_as_shown?,page_rotation?,sequence,created_at?,color? (box only),polarity?,number?,feedback?,score?,stamp?,text?,
               font_size?,align?,rotation?,flip?,sprite_rotation?,points?,scale?,source,derived_from?,ai_original?,ds_ref?,parameter?}],
  removed_ai? (only with an AI draft), student, test, cohort_details, result, parameters_config? (UPSC), overall{status,summary,summary_source?,ds_draft?},
  feedback_index[], handwritten_index[], evaluation{id,timestamp,platform,evaluator?,source,file,file_base,...,ds_draft?}, warnings[], ds_source? }
```

A name followed by `?` is written only when Red Pen has the value. `ds_draft`, `ds_source`, `derived_from`, `ai_original`, `ds_ref`, `removed_ai`, `parameter` and `source_rotation` exist only when an AI draft was opened. Older files (schema 1.1 to 1.4) still open.

**Where each mark is.** `position` is `{x, y, width, height}` as fractions (0 to 1) of the page as it was opened, origin top-left (ticks, crosses, stamps and scores have only `x`, `y`). `position_px` is the same in the page's own units (PDF points, or image pixels), matching `pages[].width/height`. If the SME turned the page, `page_rotation` and `position_as_shown` give where the mark appears on the turned page. The older top-level `x`, `y`, `width`, `height` are kept. `page` is 1-based.

**Import a saved evaluation.** On the Answer copy step, **Import** takes two files together: the JSON saved from Redpen and the PDF of the same copy. Both are checked before anything changes. The JSON must be `redpen/v1`, marks must be within each question's maximum (steps of 0.5), marks must sit on real pages, and positions are kept inside the page; limits are in `IMPORT_LIMITS` (`js/config.js`). Anything cut, moved, left out or kept once (duplicates, unsupported mark types, very long text) is listed in the dialog before you press Import. **The PDF must be the one the marks were made on.** Since schema 1.3 the JSON records `copy.sha256` (a fingerprint of the PDF bytes); on import the same fingerprint must match, plus page count and every page size. An older JSON has no fingerprint, so only page count and sizes can be checked and the reviewer must tick a confirmation. A wrong PDF is refused and nothing is imported. After importing, you land in the normal editing view with every mark, the marks and notes of each question, the special cases and the overall feedback, all editable. Importing the same files again starts from the files, never adds to an earlier import. Copies made on photos (not a PDF) are not imported this way: open the copy, then More > Resume.

**Overall feedback (Foundation).** Once every question is marked, the Marks tab shows an Overall feedback box. The final check has its own step for it (Marks, Overall feedback, Pages, Guidelines) and cannot be passed while it is empty. It is saved as `overall_summary` and `overall` (`status` is `submitted` or `pending`) and shows in the HTML and PDF result as its own page. If it is still pending, the student sees no empty section. UPSC keeps its own summary box and is unchanged.

**What else is recorded.** `evaluation_id` identifies the evaluation. `started_at`, `exported_at` and `minutes_spent` show how long it took. Each question has `question_type`, the SME's `comment` (the note for special cases), the pages its marks are on and how many feedback boxes it has. Each mark has `sequence` (its place in the order the SME drew the marks in this evaluation: 1, 2, 3 ..., never reused, and kept when the file is saved and reopened) and `created_at` (when the SME first drew it; AI marks have none). `final_check` records everything the SME was shown and confirmed at the end: the total and the cover total written, no bonus marks, every warning on screen (as text and as data), the flags on each question and page, the pages viewed and not viewed, and the wrong marks values typed (with the message shown). It lets the reviewer's choices be audited. `cover_total` says whether the total was written on the cover page; that mark is in `annotations` with `scope: "test_total"` and no `question`, and is not counted in `annotation_counts`. `totals.questions_not_attempted` lists the unattempted questions.

- `type`: box, tick, cross, underline, strike, score, stamp, text, circle, pen, bracket_open, bracket_close, arrow.
- Text (`text`) has `polarity`: `negative` (red dot, incorrect), `neutral` (yellow dot, needs improvement), `positive` (green dot, correct). A new text mark cannot be finished (Done) without one, and the final check lists any new text that still has none. Texts saved before this rule (no polarity) open as before; they get `polarity: null` in the JSON and need one only when the SME presses Done on them. It is its own field; the text colour is always the red pen colour. A new text starts at size 9 (`TEXT_FS_DEFAULT` in `config.js`); saved texts keep their own `font_size`. In the Text popup the words and the polarity come first; size, align and rotate are under "Advanced formatting". The popup moves off the mark being edited when there is room (below, above, then beside). In the exported PDF the text is drawn onto the page like every other mark (it is not selectable PDF text); the editable text lives in the JSON.
- Arrows (`arrow`) have `x`, `y` (the centre), `scale` (size, the picture keeps its proportions), `rotation` (degrees, 0 = pointing left as drawn, clockwise, on the page as opened) and `flip` (mirrored, pointing right). On screen and in the exports the arrow is turned by its `rotation` plus the turn of the page, so it keeps pointing at the same part of the answer.
- Brackets (`bracket_open`, `bracket_close`) have `x`, `y`, `width`, `height` like a box (fractions of the page as opened). `sprite_rotation` (0, 90, 180 or 270, left out when 0) is how the picture was turned when it was put down, so it stood upright on the page as the SME saw it; the picture is turned with the page after that.
- `polarity` (box/underline): negative = red, neutral = yellow, positive = green.
- `source`: `reviewer`, `ai`, or `ai_edited`.
- `cohort` is `foundation` or `upsc`. `parameters` and `overall_summary` appear only for UPSC. `board` and `class` appear only for Foundation.
- `rotation` is 0, 90, 180 or 270 degrees clockwise.
- `special_cases` lists the cases the SME ticked (see `docs/09-FOUNDATION-EVALUATION-RULES.md`): not legible, written elsewhere, crossed out, read another way, diagram or unit missing, question copied, handwriting not good, answer incomplete, different question answered, another language, poor photo or scan, page missing, marking scheme unclear, something else. `needs_ops_review` is true when one that needs review is ticked.
- `annotation_counts` is the number of marks on the whole copy, and on each question inside `questions`.
- Older files without the new fields still open.

## Project layout

```
public/
  index.html
  css/styles.css
  js/config.js    settings, tools, stamps, colours
  js/model.js     pure data helpers and the checks before a download
  js/export.js    JSON, import, annotated PDF, HTML
  js/result.js    the canonical result all exports use
  js/ds.js        reads the DS callback and manifest
  js/resulthtml.js, js/pdfpages.js   the HTML and PDF pages
  js/app.js       UI and interaction
  vendor/         pdf.js 5.x (legacy build), pdf-lib. Self-hosted.
  assets/         sprites (tick, cross, stamps), favicon
scripts/serve.py  local static server with production headers
vercel.json
```

## Notes

- Fonts (Kalam, Reddit Sans) load from Google Fonts. To self-host, add the font files and update `index.html` and the CSP in `vercel.json`.
- Browsers: current Chrome, Edge, Safari, Firefox.
- Sprites are PNG. For sharper output at large zoom, replace them with SVG.
