/* اختبار عرض DOM مصغّر: يشغّل script.js على DOM وهمي، ويفتح كل درس
   بالعربية والإنجليزية، ويتحقق أن المحتوى والمرئية والمهمة ظهرت بلا أخطاء.
   الاستخدام: node qa/dom-test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function makeEl() {
  return {
    innerHTML: "", textContent: "", placeholder: "", value: "", hidden: true,
    dataset: {}, style: {}, classList: { toggle() {}, add() {}, remove() {} },
    setAttribute() {}, addEventListener() {}, querySelectorAll: () => [],
    onclick: null,
  };
}
const els = {};
const sandbox = {
  console, URLSearchParams,
  localStorage: { getItem: () => null, setItem() {} },
  location: { search: "" },
  document: {
    documentElement: { lang: "ar", dir: "rtl", dataset: {} },
    getElementById: (id) => (els[id] = els[id] || makeEl()),
    querySelectorAll: () => [],
  },
  window: { scrollTo() {}, scrollY: 0 },
};
sandbox.window.document = sandbox.document;
vm.createContext(sandbox);
const code = fs.readFileSync(path.join(__dirname, "..", "script.js"), "utf8");
vm.runInContext(code, sandbox);

const run = (src) => vm.runInContext(src, sandbox);
let failures = 0;
const total = run("allLessons().length");
console.log("lessons:", total);
if (!els.main.innerHTML.includes("courseCard")) { console.log("FAIL home render"); failures++; }

for (const lang of ["ar", "en"]) {
  run(`prefs.lang = "${lang}"; applyPrefs();`);
  const ids = run("allLessons().map(l => l.id)");
  for (const id of ids) {
    // الدرس مراحل: مرحلة واحدة ظاهرة، ونجمع المراحل الست للتحقق من اكتمال المحتوى
    let html = "";
    for (let stage = 0; stage < 6; stage++) {
      run(`stageState = { id: "${id}", index: ${stage} }; openLesson("${id}")`);
      const stageHtml = els.main.innerHTML;
      const marker = lang === "ar" ? `المرحلة ${stage + 1} من 6` : `Stage ${stage + 1} of 6`;
      if (!stageHtml.includes(marker) || !stageHtml.includes("stageDot")) {
        console.log(`FAIL ${lang} ${id} stage ${stage + 1}: no stage progress`); failures++;
      }
      if (stage < 5 && !stageHtml.includes("stageNextBtn")) {
        console.log(`FAIL ${lang} ${id} stage ${stage + 1}: no next-stage button`); failures++;
      }
      if (stage > 0 && !stageHtml.includes("stagePrevBtn")) {
        console.log(`FAIL ${lang} ${id} stage ${stage + 1}: no prev-stage button`); failures++;
      }
      // مرحلة واحدة فقط: المهمة في 5 والاختبار في 6، لا يجتمعان
      if (stageHtml.includes(id + "-task") && stageHtml.includes(id + "-quiz")) {
        console.log(`FAIL ${lang} ${id} stage ${stage + 1}: task+quiz on one page`); failures++;
      }
      html += stageHtml;
    }
    const checks = {
      title: html.includes("<h1>"),
      goal: lang === "ar" ? html.includes("سوف تستطيع") : html.includes("you can"),
      task: html.includes('data-choice') || html.includes("write-"),
      quiz: html.includes(id + "-quiz"),
      doneBtn: html.includes("doneBtn"),
      noUndefined: !html.includes("undefined") && !html.includes("NaN"),
      noSQL: !html.includes("SQL"),
    };
    const bad = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k);
    if (bad.length) { console.log(`FAIL ${lang} ${id}: ${bad.join(",")}`); failures++; }
  }
}
// المختبرات: كل حالة زر تُعيد العرض بلا أخطاء
run('prefs.lang = "ar"; applyPrefs();');
for (const [id, key, val] of [
  ["excel-4", "city", "مكة"], ["excel-7", "dim", "المنتج"], ["excel-7", "agg", "العدد"],
  ["excel-11", "month", "مارس"], ["pbi-9", "month", "فبراير"], ["viz-13", "base", "من 88 (مقطوع)"],
]) {
  run(`labState["${id}"] = labState["${id}"] || {}; labState["${id}"]["${key}"] = "${val}"; stageState = { id: "${id}", index: 2 }; openLesson("${id}", true);`);
  if (!els.main.innerHTML.includes('class="lab"')) { console.log(`FAIL lab ${id}: lab not on example stage`); failures++; }
  if (els.main.innerHTML.includes("undefined") || els.main.innerHTML.includes("NaN")) {
    console.log(`FAIL lab ${id} ${key}=${val}`); failures++;
  }
}
console.log(failures ? `DOM TEST FAILED: ${failures}` : "DOM TEST OK: home + all lessons ar/en stepped (6 stages, one at a time) + labs render clean");
process.exit(failures ? 1 : 0);
