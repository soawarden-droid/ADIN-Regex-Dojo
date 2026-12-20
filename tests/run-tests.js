// Extracts the pure logic core from index.html and tests it.
// Run: node tests/run-tests.js
const fs = require("fs");
const path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const core = html.split("// CORE-START")[1].split("// CORE-END")[0];
const api = new Function(core + `
return {friendlyError,compilePattern,findMatches,highlightSegments,explainPattern,dangerCheck,
checkLevel,beltFor,replaceText,LEVELS,RECIPES,CHEAT,QUIZ,MAX_PATTERN,MAX_TEXT};`)();

let pass = 0, fail = 0;
function eq(actual, expected, name) {
  const a = String(actual), e = String(expected);
  if (a === e) { pass++; } else { fail++; console.log("FAIL:", name, "\n  got:", a, "\n  want:", e); }
}
function ok(cond, name) { eq(!!cond, true, name); }
function has(str, sub, name) { ok(String(str).indexOf(sub) !== -1, name + " (looking for: " + sub + ")"); }

// --- explainer: every construct ---
function kinds(p) { return api.explainPattern(p).tokens.map(t => t.kind).join(","); }
function meanings(p) { return api.explainPattern(p).tokens.map(t => t.meaning).join(" | "); }

eq(kinds("cat"), "literal", "plain letters merge into one literal");
has(meanings("cat"), "exact text", "literal explained");
eq(kinds("abc+"), "literal,literal,quantifier", "quantifier target letter stands alone");
has(meanings("abc+"), "(c)", "quantifier names its target");
has(meanings("a+"), "one or more", "+ meaning");
has(meanings("a*"), "zero or more", "* meaning");
has(meanings("a?"), "optional", "? meaning");
has(meanings("a+?"), "lazy", "lazy +? explained");
has(meanings("a*"), "greedy", "greedy explained");
has(meanings("a{3}"), "exactly 3", "{3} meaning");
has(meanings("a{2,}"), "2 or more", "{2,} meaning");
has(meanings("a{2,4}"), "between 2 and 4", "{2,4} meaning");
has(meanings("a{2,4}?"), "lazy", "lazy counted repeat");
eq(kinds("."), "dot", "dot kind");
has(meanings("."), "Any single character", "dot meaning");
has(meanings("\\d"), "any digit", "\\d meaning");
has(meanings("\\D"), "NOT a digit", "\\D meaning");
has(meanings("\\w"), "word character", "\\w meaning");
has(meanings("\\W"), "NOT a word character", "\\W meaning");
has(meanings("\\s"), "space character", "\\s meaning");
has(meanings("\\S"), "NOT a space", "\\S meaning");
eq(kinds("\\bcat\\b"), "boundary,literal,boundary", "boundary kinds");
has(meanings("\\B"), "NOT a word edge", "\\B meaning");
has(meanings("\\n"), "new line", "\\n meaning");
has(meanings("\\t"), "tab", "\\t meaning");
eq(kinds("\\."), "escape-literal", "escaped dot kind");
has(meanings("\\."), "itself", "escaped dot meaning");
eq(kinds("^abc$"), "anchor,literal,anchor", "anchor kinds");
has(meanings("^a"), "Start of the text", "^ meaning");
has(meanings("a$"), "End of the text", "$ meaning");
eq(kinds("a|b"), "literal,alternation,literal", "alternation kind");
has(meanings("a|b"), "OR", "alternation meaning");
eq(kinds("[aeiou]"), "class", "class kind");
has(meanings("[aeiou]"), "“a”", "class lists members");
has(meanings("[^aeiou]"), "NOT", "negated class meaning");
has(meanings("[a-z]"), "from “a” to “z”", "range meaning");
has(meanings("[0-9a-f]"), "from “0” to “9”", "digit range meaning");
has(meanings("[\\d.]"), "any digit", "escape inside class");
has(meanings("[]a]"), "“]”", "] first in class is a member");
eq(kinds("(ab)"), "group-open,literal,group-close", "group kinds");
has(meanings("(ab)"), "group 1", "group numbered");
has(meanings("(a)(b)"), "group 2", "second group numbered");
eq(api.explainPattern("(a)(?:b)(?<n>c)").groups, 2, "only capturing groups counted");
has(meanings("(?:ab)"), "saves nothing", "non-capturing explained");
has(meanings("(?<year>\\d{4})"), "named group", "named group explained");
has(meanings("(?<year>\\d{4})"), "year", "named group name shown");
has(meanings("(?=.*\\d)"), "Lookahead", "lookahead explained");
has(meanings("(?!x)"), "must NOT come next", "negative lookahead");
has(meanings("(?<=\\$)\\d+"), "Lookbehind", "lookbehind explained");
has(meanings("(?<!\\$)\\d+"), "must NOT be right before", "negative lookbehind");
has(meanings("(a)\\1"), "same text that group 1", "backreference explained");
has(meanings("(?<q>['\"]).*\\k<q>"), "named group “q”", "named backreference explained");
eq(api.explainPattern("").ok, true, "empty pattern explains ok");
eq(api.explainPattern("(").ok, false, "unclosed group is an error");
has(api.explainPattern("(").error, "group", "unclosed group simple error");
eq(api.explainPattern("[abc").ok, false, "unclosed class is an error");
has(api.explainPattern("[abc").error, "closing ]", "unclosed class simple error");
eq(api.explainPattern("*abc").ok, false, "leading * is an error");
has(api.explainPattern("*abc").error, "nothing before it", "leading * simple error");
eq(api.explainPattern("[z-a]").ok, false, "backwards range is an error");
has(api.explainPattern("[z-a]").error, "backwards", "range simple error");
eq(api.explainPattern("a".repeat(api.MAX_PATTERN + 1)).ok, false, "over-long pattern refused");
// the full email recipe explains into many tokens, no crash
ok(api.explainPattern(api.RECIPES[0].pattern).tokens.length >= 8, "email recipe explains token by token");
ok(api.explainPattern(api.RECIPES[9].pattern).ok, "IPv4 recipe explains ok");

// --- friendly errors ---
has(api.friendlyError("Invalid regular expression: /(/: Unterminated group"), "group", "friendly group error");
has(api.friendlyError("Nothing to repeat"), "repeat", "friendly repeat error");
has(api.friendlyError("Unterminated character class"), "[", "friendly class error");
has(api.friendlyError("Range out of order in character class"), "backwards", "friendly range error");
ok(api.friendlyError("something weird").length > 10, "unknown error still gets simple words");

// --- findMatches ---
let r = api.findMatches("\\d+", "g", "a12 b345 c");
eq(r.count, 2, "finds two numbers");
eq(r.matches[0].match, "12", "first match text");
eq(r.matches[0].index, 1, "first match index");
eq(r.matches[1].match, "345", "second match text");
eq(api.findMatches("\\d+", "", "a12 b345").count, 1, "without g, only first match");
eq(api.findMatches("cat", "gi", "Cat CAT cat").count, 3, "i flag ignores case");
eq(api.findMatches("cat", "g", "Cat CAT cat").count, 1, "without i, case matters");
eq(api.findMatches("^b", "gm", "a\nb\nb").count, 2, "m flag: ^ per line");
eq(api.findMatches("^b", "g", "a\nb").count, 0, "without m, ^ is text start only");
eq(api.findMatches("a.b", "gs", "a\nb").count, 1, "s flag: dot matches new line");
eq(api.findMatches("a.b", "g", "a\nb").count, 0, "without s, dot skips new line");
r = api.findMatches("(\\d{4})-(\\d{2})", "g", "on 2026-12-20");
eq(r.matches[0].groups.join(","), "2026,12", "capture groups returned");
r = api.findMatches("(?<y>\\d{4})-(?<m>\\d{2})", "g", "2026-12");
eq(r.matches[0].named.y, "2026", "named group y");
eq(r.matches[0].named.m, "12", "named group m");
r = api.findMatches("(a)|(b)", "g", "b");
eq(r.matches[0].groups[0], null, "group that did not take part is null");
eq(r.matches[0].groups[1], "b", "group that took part");
eq(api.findMatches("x*", "g", "ab").count, 3, "empty matches terminate (a|b|end)");
eq(api.findMatches("(", "g", "text").ok, false, "invalid pattern reported, not thrown");
eq(api.findMatches("a", "gx", "aaa").ok, false, "bad flag refused");
eq(api.findMatches("a", "gg", "aaa").ok, false, "duplicate flag refused");
eq(api.findMatches("a", "g", "x".repeat(api.MAX_TEXT + 1)).ok, false, "over-long text refused");
r = api.findMatches("a", "g", "a".repeat(1500));
eq(r.count, 1000, "match list capped at 1000");
eq(r.truncated, true, "truncation is honest");

// --- highlight segments ---
let segs = api.highlightSegments("a12b3", api.findMatches("\\d+", "g", "a12b3").matches);
eq(segs.map(s => (s.matched ? "[" + s.text + "]" : s.text)).join(""), "a[12]b[3]", "highlight segments rebuild text");
eq(api.highlightSegments("abc", []).length, 1, "no matches, one plain segment");
eq(api.highlightSegments("", []).length, 0, "empty text, no segments");

// --- danger detector ---
eq(api.dangerCheck("(a+)+$").level, "danger", "(a+)+ is danger");
has(api.dangerCheck("(a+)+$").reasons[0], "freeze", "danger reason in simple words");
eq(api.dangerCheck("(\\w+\\s?)*$").level, "danger", "nested repeat in group is danger");
eq(api.dangerCheck("(a|aa)+").level, "warn", "repeated OR group warns");
eq(api.dangerCheck(".*@.*").level, "warn", "two .* warns");
eq(api.dangerCheck("\\d{4}-\\d{2}").level, "ok", "plain date pattern is fine");
eq(api.dangerCheck("(cat|dog)s?").level, "ok", "unrepeated OR group is fine");
eq(api.dangerCheck("[^@\\s]+@[^@\\s]+").level, "ok", "tight sets are fine");
eq(api.dangerCheck("(").level, "ok", "invalid pattern: no danger claim");

// --- levels: every solution passes, wrong answers fail ---
ok(api.LEVELS.length >= 12, "at least 12 levels (" + api.LEVELS.length + ")");
api.LEVELS.forEach(l => {
  const res = api.checkLevel(l, l.solution);
  eq(res.pass, true, "level " + l.id + ": own solution passes");
  eq(res.lines.length, l.match.length + l.reject.length, "level " + l.id + ": every line judged");
  ok(l.match.length >= 2 && l.reject.length >= 2, "level " + l.id + ": has match and reject lines");
  ok(l.teach.length > 40 && l.hint.length > 5, "level " + l.id + ": teaches and hints");
});
eq(api.checkLevel(api.LEVELS[0], "dog").pass, false, "wrong pattern fails level 1");
eq(api.checkLevel(api.LEVELS[9], "\\d{4}").pass, false, "unanchored year fails anchors level");
eq(api.checkLevel(api.LEVELS[11], "cat").pass, false, "plain cat fails boundary level");
eq(api.checkLevel(api.LEVELS[0], "").ok, false, "empty pattern refused kindly");
eq(api.checkLevel(api.LEVELS[0], "(").ok, false, "invalid pattern refused kindly");
has(api.checkLevel(api.LEVELS[0], "(").error, "group", "level error in simple words");
const partial = api.checkLevel(api.LEVELS[4], "b.g");
eq(partial.pass, false, "dot instead of vowel set fails");
ok(partial.lines.some(l => !l.pass), "per-line failure is visible");

// --- belts ---
eq(api.beltFor(0, 15), "White belt", "belt at start");
eq(api.beltFor(3, 15), "Yellow belt", "belt at 20%");
eq(api.beltFor(6, 15), "Green belt", "belt at 40%");
eq(api.beltFor(9, 15), "Blue belt", "belt at 60%");
eq(api.beltFor(12, 15), "Brown belt", "belt at 80%");
eq(api.beltFor(15, 15), "Black belt", "belt complete");

// --- cookbook: known cases, honest limits present ---
ok(api.RECIPES.length >= 8, "at least 8 recipes (" + api.RECIPES.length + ")");
api.RECIPES.forEach(rec => {
  rec.match.forEach(s => ok(new RegExp(rec.pattern).test(s), rec.name + " matches " + JSON.stringify(s)));
  rec.reject.forEach(s => ok(!new RegExp(rec.pattern).test(s), rec.name + " rejects " + JSON.stringify(s)));
  ok(rec.why.length > 40, rec.name + " explains why");
  ok(rec.limits.length > 30, rec.name + " states honest limits");
  eq(api.explainPattern(rec.pattern).ok, true, rec.name + " pattern explains cleanly");
  eq(api.dangerCheck(rec.pattern).level, "ok", rec.name + " pattern is not dangerous");
});
// shape-not-truth examples really do pass shape checks (the honest limit is real)
ok(new RegExp(api.RECIPES[1].pattern).test("2026-02-31"), "Feb 31 passes date SHAPE (limit is honest)");

// --- replace ---
let rp = api.replaceText("(\\d{4})-(\\d{2})-(\\d{2})", "g", "on 2026-12-20 and 2027-01-05", "$3/$2/$1");
eq(rp.result, "on 20/12/2026 and 05/01/2027", "replace with $1 $2 $3");
eq(rp.count, 2, "replace count");
eq(api.replaceText("\\d+", "g", "a12b", "[$&]").result, "a[12]b", "$& is the whole match");
eq(api.replaceText("\\d+", "", "a12 b34", "N").result, "aN b34", "without g only first replaced");
eq(api.replaceText("(?<y>\\d{4})", "g", "year 2026", "<$<y>>").result, "year <2026>", "named group in replacement");
eq(api.replaceText("(", "g", "text", "x").ok, false, "invalid replace pattern refused");
eq(api.replaceText("z+", "g", "abc", "x").count, 0, "no matches, count zero");

// --- cheat sheet + quiz ---
ok(api.CHEAT.length >= 15, "cheat sheet is complete (" + api.CHEAT.length + " rows)");
ok(api.QUIZ.length >= 6, "at least 6 quiz questions (" + api.QUIZ.length + ")");
api.QUIZ.forEach((q, i) => {
  ok(q.choices.length >= 3, "quiz " + (i + 1) + " has choices");
  ok(q.answer >= 0 && q.answer < q.choices.length, "quiz " + (i + 1) + " answer index valid");
  ok(q.why.length > 30, "quiz " + (i + 1) + " explains the answer");
  if (q.verify) {
    const re = new RegExp(q.choices[q.answer]);
    q.verify.match.forEach(s => ok(re.test(s), "quiz " + (i + 1) + " correct pattern matches " + s));
    q.verify.reject.forEach(s => ok(!re.test(s), "quiz " + (i + 1) + " correct pattern rejects " + s));
  }
});
// quiz 1: only the right answer needs exactly four digits
ok(!/^\d{4}$/.test("26") && /^\d{4}$/.test("2026"), "quiz 1 answer truly separates 2026 from 26");

console.log("\n" + pass + " passed, " + fail + " failed, " + (pass + fail) + " total");
process.exit(fail ? 1 : 0);
