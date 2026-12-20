# ADIN Regex Dojo

Regex looks like magic symbols, so beginners copy patterns they do not understand —
and then break them, or ship a pattern that freezes on real text. Regex Dojo teaches
it properly: level by level, in simple words, with live feedback and real tasks.

![ADIN Regex Dojo](screenshot.png)

## What is inside

1. **Playground** — type a pattern (flags `g i m s`) and test text; matches highlight
   live, with a match list showing start index, capture groups and named groups.
   Invalid patterns get a simple-words error, and dangerous shapes like `(a+)+`
   get a plain warning before they can freeze anything.
2. **Explain my pattern** — a real token-by-token parser (not a lookup table) that
   explains literals, `.`, `\d \w \s` and their negations, character classes with
   ranges and negation, anchors, all quantifiers including lazy forms, capturing /
   non-capturing / named groups, alternation, escapes, `\b`, lookahead and
   lookbehind, and backreferences — in simple words.
3. **15 levels** — exact text → dot → digits → word/space → classes → negation →
   `+` → `?` → counted repeats → anchors → groups/OR → word edges → capture groups →
   lookahead → a real email-shape task. Each level teaches one idea, then checks your
   pattern line by line (must match / must NOT match), with a hint and an answer you
   can reveal. Progress and belt rank (white → black) are saved in `localStorage`.
4. **Real-task cookbook** — 10 recipes (email, date, time, phone, hex color, URL,
   password strength, numbers with commas, hashtag, IPv4), each with why it works,
   honest limits ("checks shape, not truth"), and one-tap *try it* / *explain it*.
5. **Replace tool** — pattern + replacement with `$1` and `$&` support, live result.
6. **Cheat sheet** — the whole language on one screen.
7. **Quiz** — 8 questions with instant answers and explanations; the pattern-choice
   answers are verified by actually running them in the test suite.

## How to use

Open `index.html` in any browser. That is all — one file, fully offline, no build,
no account. Nothing you type leaves the page. Works on phones.

## Tests

```
node tests/run-tests.js   # 318 assertions, all passing
node tests/smoke.js       # runs the whole page script against a DOM stub (9 checks)
```

The pure logic core lives in `index.html` between `// CORE-START` and `// CORE-END`
markers; the tests extract and exercise it directly: explainer tokens for every
construct, every level's solution passing and wrong answers failing, every cookbook
pattern against known match/reject cases, replace logic, the danger detector, match
finding with groups/named groups/flags, and invalid-pattern handling.

## Honest status and limits

- JavaScript regex flavor (what browsers and Node run). Other languages differ in
  small ways (for example, `\d` in some languages also matches non-English digits).
- The danger detector is a teaching heuristic, not a proof: it flags the classic
  catastrophic shapes (nested unbounded repeats, repeated OR-groups, multiple `.*`)
  but cannot catch every slow pattern. Input caps (pattern ≤ 500 chars, text ≤
  20,000 chars, match list ≤ 1,000) bound the damage in the playground.
- Cookbook patterns check the *shape* of text, never truth — each recipe says so.
  An email or date that passes still may not exist.
- The smoke test uses a DOM stub, not a real browser; the screenshot is a preview
  rendered from the app's real computed matches and explanations, in the app's own
  colors. Open the page to see the live thing.
- Progress is stored only in your browser's `localStorage` on that device.

## License

MIT — see [LICENSE](LICENSE).

Built by ADIN — https://adin-company.netlify.app
