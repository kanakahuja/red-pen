// Where every mark is and how big it is, in the DS way: bb = [[x0,y0],[x1,y1]] as fractions (0 to 1) of the page as opened,
// origin top-left. `shape` carries what a box cannot say: centre, turn, endpoints, stroke path.
// Sizes follow the drawing code in export.js (drawAnns), so what the data says is what the SME saw.
// Marks whose size depends on the written words (score, text, text stamps) are estimated; those say shape.approximate = true.
import { SPR, COLORS } from "./config.js";
import { fsCq, fsOf, r4 } from "./model.js";

const rad = (d) => (d * Math.PI) / 180;
const rect = (x0, y0, x1, y1) => [[r4(Math.min(x0, x1)), r4(Math.min(y0, y1))], [r4(Math.max(x0, x1)), r4(Math.max(y0, y1))]];
const around = (cx, cy, hw, hh) => rect(cx - hw, cy - hh, cx + hw, cy + hh);

export function annGeom(a, Wp, Hp) {
  const u = Wp / 100, out = { bb: null, shape: null, tone: null };
  const cx = a.x, cy = a.y;
  const sprite = (key) => { const sp = SPR[key]; if (!sp) return null; const w = sp.cq * (a.sc || 1) * u, h = (w * sp.h) / sp.w; return { w, h }; };
  switch (a.type) {
    case "box": case "circle": case "bracket_open": case "bracket_close":
      out.bb = rect(a.x, a.y, a.x + a.w, a.y + a.h);
      if (a.type === "box") out.tone = (COLORS[a.color] || COLORS.red).pol;
      if (a.type === "circle") out.tone = COLORS.red.pol;
      if (a.type !== "box" && a.type !== "circle") out.shape = { spriteRotationDeg: a.o || 0, stretchedToBox: true };
      break;
    case "tick": case "cross": {
      const s = sprite(a.type); out.bb = around(cx, cy, s.w / 2 / Wp, s.h / 2 / Hp); out.shape = { centre: [r4(cx), r4(cy)], scale: a.sc || 1 }; break;
    }
    case "stamp": {
      const s = sprite(a.stamp);
      if (s) { out.bb = around(cx, cy, s.w / 2 / Wp, s.h / 2 / Hp); out.shape = { centre: [r4(cx), r4(cy)], scale: a.sc || 1 }; }
      else { const tw = String(a.stamp || "").length * 3.5 * 0.55 * u; out.bb = around(cx, cy, tw / 2 / Wp, (2.2 * u) / Hp); out.shape = { centre: [r4(cx), r4(cy)], scale: 1, approximate: true }; }
      break;
    }
    case "score": {
      const k = a.sc || 1, tw = String(a.value || "0").length * 3.4 * k * u * 0.55, rx = Math.max(tw / 2 + 1.6 * k * u, 3.2 * k * u), ry = 2.4 * k * u;
      out.bb = around(cx, cy, rx / Wp, ry / Hp); out.shape = { centre: [r4(cx), r4(cy)], scale: k, approximate: true }; break;
    }
    case "underline": case "strike":
      out.bb = rect(a.x, a.y - 0.001, a.x + a.w, a.y + 0.001); out.shape = { line: { x0: r4(a.x), x1: r4(a.x + a.w), y: r4(a.y) } };
      if (a.type === "underline") out.tone = COLORS.red.pol;
      break;
    case "text": {
      const fpx = fsCq(a) * u, maxW = (a.w || 0.4) * Wp;
      const lines = String(a.value || "").split("\n").reduce((n, p) => n + Math.max(1, Math.ceil((p.length * 0.55 * fpx) / maxW)), 0);
      out.bb = rect(a.x, a.y, a.x + (a.w || 0.4), a.y + (lines * fpx) / Hp);
      out.shape = { fontSize: fsOf(a), align: a.al || "left", rotationDeg: a.rot || 0, lines, approximate: true };
      if (a.pol) out.tone = a.pol;
      break;
    }
    case "pen": {
      const path = (a.pts || []).map((q) => [r4(a.x + q[0] * a.w), r4(a.y + q[1] * a.h)]);
      const xs = path.map((p) => p[0]), ys = path.map((p) => p[1]);
      out.bb = path.length ? rect(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)) : rect(a.x, a.y, a.x + a.w, a.y + a.h);
      out.shape = { path, stroke: { width: r4(0.0045), unit: "page_width_fraction" } };
      break;
    }
    case "arrow": {
      // The picture points left. A flip points it right. Then it is turned clockwise by rot (degrees) on the page as opened.
      const s = sprite("arrow"), th = rad(a.rot || 0), c = Math.cos(th), sn = Math.sin(th), hx = (a.flip ? 1 : -1) * (s.w / 2);
      const head = [cx + (hx * c) / Wp, cy + (hx * sn) / Hp], tail = [cx - (hx * c) / Wp, cy - (hx * sn) / Hp];
      const hw = s.w / 2, hh = s.h / 2, ex = (Math.abs(hw * c) + Math.abs(hh * sn)) / Wp, ey = (Math.abs(hw * sn) + Math.abs(hh * c)) / Hp;
      out.bb = around(cx, cy, ex, ey);
      out.shape = { centre: [r4(cx), r4(cy)], scale: a.sc || 1, rotationDeg: a.rot || 0, flip: !!a.flip, pointsToward: "head", endpoints: { tail: [r4(tail[0]), r4(tail[1])], head: [r4(head[0]), r4(head[1])] } };
      break;
    }
    default: out.bb = rect(a.x, a.y, a.x + (a.w || 0), a.y + (a.h || 0));
  }
  return out;
}
