// App-wide settings and constants.

export const CONFIG = {
  name: "Redpen",
  // Optional. If set, "Submit" POSTs the review JSON here (JSON body).
  // Leave empty to download the JSON instead.
  submitUrl: "",
  submitHeaders: {},
};

// Limits for importing a saved evaluation (JSON + the PDF of the same copy).
export const IMPORT_LIMITS = {
  jsonBytes: 10 * 1048576,        // the JSON file
  pdfBytes: 150 * 1048576,        // the PDF file
  pdfPages: 300,
  annotations: 5000,              // marks in one file
  questions: 200,
  text: 10000,                    // one feedback or note
  overall: 20000,                 // overall feedback
  penPoints: 3000,                // points in one pen stroke
  maxMarks: 1000,                 // one question, or the test total
};

export const STAMPS = ["Good", "Very Good", "Incomplete", "Irrelevant", "Needs more detail"];

// Teams. The SME picks one for every copy; it decides which fields appear.
export const TEAMS = { foundation: "Foundation", upsc: "UPSC" };
export const BOARDS = ["CBSE", "ICSE"];
export const CLASSES = ["9", "10"];
// Subject dropdown per team. "Others" lets the SME type a subject that is not listed.
export const SUBJECTS = {
  foundation: ["Physics", "Chemistry", "Biology", "SST", "Math", "English"],
  upsc: [
    "Modern History", "Art and Culture, Ancient and Medieval India", "Ancient and Medieval India",
    "World History & Post-Independence", "Geography", "Society", "Polity and constitution", "Governance",
    "International Relation", "Social Justice", "Economics Development", "Science and Technology",
    "Environment", "Disaster Management", "Internal Security", "Ethics",
  ],
};
export const OTHER_SUBJECT = "__other";

// Question types for Foundation. obj = objective (full marks or zero, no stamp). "Others" lets the SME type one.
export const QTYPES = [
  { k: "Diagram" }, { k: "Long Answer" }, { k: "MCQ", obj: true }, { k: "Numerical" }, { k: "Short Answer" },
  { k: "True/False", obj: true }, { k: "Fill in the blank", obj: true }, { k: "One word", obj: true },
  { k: "Matching", obj: true }, { k: "Language" }, { k: "Assertion Reason", obj: true },
  { k: "Comprehensive" }, { k: "Case Study" },
];
export const OTHER_TYPE = "__other_type";
// Every UPSC question is subjective.
export const SUBJECTIVE = "Subjective";

// UPSC parameters (five in the sample API response). Each is marked out of PARAM_MAX.
export const PARAM_NAMES = ["Introduction", "Content", "Conclusion", "Language", "Presentation"];
export const PARAM_MAX = 5;

// Special cases from the Foundation edge-case rules (docs/09-FOUNDATION-EVALUATION-RULES.md).
// "ops" = flag the copy for Ops review. These are notes for the data, not blockers.
export const EDGE = [
  { k: "Not legible", ops: false, rule: "Mark what you can read and note “Not legible” for the rest. Do not give zero for the whole answer unless most of it cannot be read." },
  { k: "Written elsewhere (margin or extra sheet)", ops: false, rule: "Find the answer and mark it where it is written, as if it were in the right place." },
  { k: "Crossed out and rewritten", ops: false, rule: "Mark only the final answer that is not crossed out. Ignore the crossed-out part. Do not average the two." },
  { k: "Question copied as answer", ops: false, rule: "Give zero. There is no answer content." },
  { k: "Handwriting not good", ops: false, rule: "Mark what you can read. Do not cut marks only for handwriting. Note what was hard to read." },
  { k: "Answer incomplete (stopped halfway)", ops: false, rule: "Give marks for the part that is written. Note where the answer stops." },
  { k: "Photo or scan quality poor", ops: false, rule: "Mark what you can see. Note what is blurred, cut or dark." },
  { k: "No margin in the copy", ops: false, rule: "The copy has no margin, so marks and feedback have no fixed place. Mark on the answer itself and note it." },
  { k: "Cover page not in the copy", ops: false, rule: "The copy has no cover page. Mark the answers as usual and note that the cover page is missing." },
  { k: "Other", ops: false, rule: "Not in the list? Tick this and describe the special case in the comment." },
];

export const COLORS = {
  red:    { label: "Mistake",     hex: "#F04438", pol: "negative" },
  yellow: { label: "Improve",     hex: "#EAAA2E", pol: "neutral" },
  green:  { label: "Correct",     hex: "#16B364", pol: "positive" },
};

export const RED = "#BF2734";
export const PENC = { red: "#BF2734", green: "#1B7938" };

// Hand-drawn sprites. cq = display width in % of page width.
const sp = (file, w, h, cq) => ({ src: "assets/sprites/" + file, w, h, cq });
export const SPR = {
  "tick":       sp("tick.png", 152, 100, 7.5),
  "cross":      sp("cross.png", 142, 112, 7.1),
  "Very Good":  sp("very-good.png", 162, 132, 9.3),
  "Good":       sp("good.png", 130, 98, 7.5),
  "Incomplete": sp("incomplete.png", 252, 110, 14.5),
  "Irrelevant": sp("irrelevant.png", 220, 106, 12.7),
  "arrow":      sp("arrow.svg", 68, 19, 10),
  "bracket_open":  sp("bracket-open.svg", 9, 31, 0),
  "bracket_close": sp("bracket-close.svg", 9, 31, 0),
};
export const SPRIMG = {};
if (typeof Image !== "undefined") {
  Object.keys(SPR).forEach((k) => { const im = new Image(); im.src = SPR[k].src; SPRIMG[k] = im; });
}

export const TOOLS = [
  { id: "select",    ic: "↖", label: "Select",    hint: "Click a mark to edit. Drag to move." },
  { id: "box",       ic: "▭", label: "Highlight", hint: "Drag over the answer to highlight it, then write your feedback." },
  { id: "tick",      ic: `<img src="${SPR.tick.src}" alt="">`,  label: "Tick",  hint: "Click to place a tick." },
  { id: "cross",     ic: `<img src="${SPR.cross.src}" alt="">`, label: "Cross", hint: "Click to place a cross." },
  { id: "underline", ic: "<span class='u'>U</span>", label: "Underline", hint: "Drag along text. Select it to add a comment." },
  { id: "strike",    ic: "<span class='s'>S</span>", label: "Strike",    hint: "Drag across text to strike it." },
  { id: "score",     ic: "⓪", label: "Score",     hint: "Click, then enter the marks." },
  { id: "stamp",     ic: "✎", label: "Stamp",     hint: "Pick a stamp, then click. One per question." },
  { id: "text",      ic: "<span class='aa'>Aa</span>", label: "Write", hint: "Click and type. Enter adds a line." },
  { id: "circle",    ic: "◯", label: "Circle",    hint: "Drag around a word." },
  { id: "arrow",        ic: `<img src="${SPR.arrow.src}" alt="">`, label: "Arrow", hint: "Click to place an arrow. Select it to turn or flip it." },
  { id: "bracket_open",  ic: `<img src="${SPR.bracket_open.src}" alt="">`,  label: "Opening bracket", hint: "Click to place, or drag to size it." },
  { id: "bracket_close", ic: `<img src="${SPR.bracket_close.src}" alt="">`, label: "Closing bracket", hint: "Click to place, or drag to size it." },
  { id: "pen",       ic: "✒", label: "Pen",       hint: "Draw freely." },
  { id: "eraser",    ic: "🗑", label: "Delete",    hint: "Click a mark to delete it." },
];

// Tools a team does not use. A hidden tool is left out of the tool rail only. Marks already made with it
// (for example a strike that came from a DS draft) still open, show and export as before.
// Size (in the same units as the Size box) a new text mark starts with. Marks that are already saved keep their own size.
export const TEXT_FS_DEFAULT = 9;

export const HIDDEN_TOOLS = { upsc: ["pen", "strike"], foundation: ["arrow", "bracket_open", "bracket_close"] };
export const toolsFor = (team) => TOOLS.filter((t) => (HIDDEN_TOOLS[team] || []).indexOf(t.id) < 0);
