// Smoke test: runs the page's whole script against a minimal DOM stub.
// Catches syntax errors and crashes in first paint. It does NOT replace
// opening the page in a real browser.
// Run: node tests/smoke.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const script = html.split("<script>")[1].split("</script>")[0];

function makeEl(id) {
  return {
    id, value: id === "pg-pattern" ? "\\b\\w+@\\w+\\.\\w+\\b" :
      id === "pg-text" ? "mail zain@example.com" :
      id === "ex-pattern" ? "^(\\d{4})-(\\d{2})$" :
      id === "rp-pattern" ? "(\\d{4})-(\\d{2})" :
      id === "rp-replacement" ? "$2/$1" :
      id === "rp-text" ? "on 2026-12-20" : "",
    textContent: "", innerHTML: "", className: "msg",
    style: {}, classList: { add() {}, remove() {} },
    addEventListener() {}, scrollIntoView() {},
    getAttribute() { return "0"; }
  };
}
const els = {};
const sandbox = {
  console,
  localStorage: { getItem: () => null, setItem() {} },
  document: {
    getElementById: id => (els[id] = els[id] || makeEl(id)),
    querySelectorAll: () => []
  }
};
vm.createContext(sandbox);
vm.runInContext(script, sandbox);

const checks = [
  ["playground highlighted the email", els["pg-preview"].innerHTML.includes("<mark")],
  ["playground counted 1 match", els["pg-count"].textContent.startsWith("1 match")],
  ["explainer rendered rows", els["ex-out"].innerHTML.includes("group 1")],
  ["levels rendered", els["lv-list"].innerHTML.includes("Level 1")],
  ["level panel rendered", els["lv-panel"].innerHTML.includes("Your task")],
  ["cookbook rendered", els["cook-cards"].innerHTML.includes("Email")],
  ["replace produced result", els["rp-out"].textContent === "on 12/2026-20"],
  ["cheat sheet rendered", els["cheat-out"].innerHTML.includes("word edge")],
  ["quiz rendered", els["quiz-out"].innerHTML.includes("2026 but NOT 26")]
];
let fail = 0;
checks.forEach(([name, ok]) => { console.log((ok ? "ok  " : "FAIL") + " " + name); if (!ok) fail++; });
console.log(fail ? "\nSMOKE FAILED" : "\nSMOKE OK (" + checks.length + " checks, zero errors)");
process.exit(fail ? 1 : 0);
