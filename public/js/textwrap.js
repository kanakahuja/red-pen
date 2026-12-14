// Breaks one paragraph into lines that fit a width, the way the screen does it (CSS: white-space: pre-wrap; overflow-wrap: anywhere):
// at spaces, and a word that is wider than the whole line is broken wherever it overflows. Used by every canvas text drawing
// (marks burned onto the pages for the PDF and the HTML result, and the PDF's own feedback pages), so a long word can never run
// past the box the SME drew (for example across a bracket).
// `ctx` is a canvas 2d context with the font already set.
const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
// Letters with their marks stay together (Hindi vowel signs, accents, emoji), so a break never splits one.
const chars = (w) => (seg ? Array.from(seg.segment(w), (s) => s.segment) : Array.from(w));

// Emoji and Chinese / Japanese characters may be broken between any two of them (the browser does it without needing the line to overflow).
// Everything else is kept together as one piece. If the browser cannot do the character classes, a whole word is one piece.
let pieceRe = null;
try {
  const ID = "\\p{Extended_Pictographic}|\\p{Script=Han}|\\p{Script=Hiragana}|\\p{Script=Katakana}";
  pieceRe = new RegExp("(?:\\p{Extended_Pictographic}(?:\\u200d\\p{Extended_Pictographic}|[\\ufe0f\\u{1F3FB}-\\u{1F3FF}])*|\\p{Script=Han}|\\p{Script=Hiragana}|\\p{Script=Katakana}|(?:(?!" + ID + ")[\\s\\S])+)", "gu");
} catch (e) { pieceRe = null; }
const pieces = (w) => (pieceRe ? w.match(pieceRe) || [w] : [w]);

export function wrapPara(ctx, text, maxW) {
  const lines = []; let cur = "";
  const wide = (s) => ctx.measureText(s).width > maxW;
  const breakWord = (w) => { let piece = ""; chars(w).forEach((ch) => { if (piece && wide(piece + ch)) { lines.push(piece); piece = ch; } else piece += ch; }); return piece; };
  String(text).split(/\s+/).filter(Boolean).forEach((word, wi) => {
    pieces(word).forEach((p, pi) => {
      const sp = pi === 0 && wi > 0;                      // a space is only ever before the first piece of a word
      const t = cur ? cur + (sp ? " " : "") + p : p;
      if (!wide(t)) { cur = t; return; }
      if (cur) { lines.push(cur); cur = ""; }
      cur = wide(p) ? breakWord(p) : p;
    });
  });
  if (cur) lines.push(cur);
  return lines;
}
