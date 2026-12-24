// How long words stay on the screen. Used when the film is written, and again when it is played.
export const TITLE = 5.2, REST = .9;
// Counts words the way eyes do: long names take longer, and writing without spaces is counted by its letters.
export const words = s => { const wide = (String(s).match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/gu) || []).length; return String(s).trim().split(/\s+/).filter(Boolean).reduce((n, w) => n + Math.max(1, w.length / 9), 0) + wide * .4; };
export const readTime = text => words(text) * .37 + 1.5;
export const quoteTime = q => words(q.text) * .43 + words(q.by || '') * .2 + 2.4;
// The narrator sets the pace when there is one. A line also waits for what the tree is doing: c.hold = {line: seconds}
export const lineTime = (c, k, said = 0) => Math.max(said ? said + 1.1 : 0, readTime(c.lines[k]), c.hold?.[k] || 0) + (c.linger?.[k] || 0);
export const quoteStay = (q, said = 0) => Math.max(quoteTime(q), said ? said + 3.4 : 0);
export const quotesOf = c => c.quotes || (c.quote ? [{ after: c.lines.length - 1, ...c.quote }] : []);
export const quoteKey = (c, i) => c.id + '-q' + (i || '');
export const chapterTime = (c, said = () => 0) => TITLE + c.lines.reduce((s, l, k) => s + lineTime(c, k, said(c.id + '-' + k)) + REST, 0) + quotesOf(c).reduce((s, q, i) => s + quoteStay(q, said(quoteKey(c, i))) + 1, 0) + 2;
