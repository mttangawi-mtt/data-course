#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""تدقيق محتوى «تصوير البيانات»: اكتمال الحقول، التكرار، صحة الإجابات،
أنواع المرئيات، واتساق أرقام بيانات المختبر الواحدة (12 طلبًا، 547 ر.س).
الاستخدام: python3 qa/audit.py  (يخرج برمز 1 عند وجود مشكلة)
"""
import json
import pathlib
import re
import sys
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ["foundations.json", "excel.json", "powerbi.json", "viz.json"]
VISUAL_TYPES = {"table", "flow", "chart", "compare", "sheet", "map", "pivot", "powerbi", "dashboard", "lab"}
CHART_KINDS = {"bar", "line", "area", "scatter", "bubble", "hist", "pie", "donut", "stacked", "heatmap", "dots", "gestalt", "palettes", "marks"}
LAB_KINDS = {"filter", "pivot", "slicerTable", "slicerDash", "axis"}
# أرقام قديمة خاطئة لا يجب أن تظهر (مجاميع قبل تصحيح بيانات المختبر)
STALE = ["245", "173", "129", "161", "211"]

problems = []
lessons = []
for name in FILES:
    lessons += json.loads((ROOT / "content" / name).read_text(encoding="utf-8"))

ids = [l["id"] for l in lessons]
if len(ids) != len(set(ids)):
    problems.append("معرّفات دروس مكررة")

for field in ("title", "task"):
    prompts = [l["task"]["prompt"] if field == "task" else l["title"] for l in lessons]
    dup = [p for p, c in Counter(prompts).items() if c > 1]
    if dup:
        problems.append(f"تكرار في {field}: {dup}")
quiz_qs = [l["quiz"]["q"] for l in lessons]
if len(quiz_qs) != len(set(quiz_qs)):
    problems.append("أسئلة اختبار مكررة")

for l in lessons:
    lid = l["id"]
    for key in ("title", "enTitle", "unit", "mins", "goal", "concept", "why", "how", "limits", "visual", "task", "quiz", "en"):
        if key not in l or l[key] in ("", [], None):
            problems.append(f"{lid}: حقل ناقص {key}")
    if len(l["concept"]) != 2:
        problems.append(f"{lid}: المفهوم ليس فقرتين")
    if len(l["how"]) != 4:
        problems.append(f"{lid}: خطوات التطبيق ليست أربعًا")
    words = sum(len(p.split()) for p in l["concept"])
    if not 70 <= words <= 190:
        problems.append(f"{lid}: طول المفهوم {words} كلمة خارج النطاق القصير")
    v = l["visual"]
    if v["type"] not in VISUAL_TYPES:
        problems.append(f"{lid}: نوع مرئية غير معروف {v['type']}")
    if not v.get("caption") or not v.get("verdict"):
        problems.append(f"{lid}: مرئية بلا تعليق أو خلاصة")
    if v["type"] == "chart" and v.get("kind") not in CHART_KINDS:
        problems.append(f"{lid}: نوع رسم غير معروف {v.get('kind')}")
    if v["type"] == "compare":
        for side in ("a", "b"):
            if v[side].get("kind") not in CHART_KINDS:
                problems.append(f"{lid}: رسم مقارنة غير معروف")
    if v["type"] == "lab" and v.get("kind") not in LAB_KINDS:
        problems.append(f"{lid}: مختبر غير معروف {v.get('kind')}")
    if v["type"] in ("table", "sheet", "pivot"):
        width = len(v["head"])
        for row in v["rows"]:
            if len(row) != width:
                problems.append(f"{lid}: صف جدول بعرض مختلف {row}")
    t = l["task"]
    if t["kind"] == "choice":
        if not (0 <= t["answer"] < len(t["options"])):
            problems.append(f"{lid}: إجابة مهمة خارج الخيارات")
        if len(set(t["options"])) != len(t["options"]):
            problems.append(f"{lid}: خيارات مهمة مكررة")
    if not t.get("feedback") or not t.get("model"):
        problems.append(f"{lid}: مهمة بلا تغذية راجعة أو إجابة نموذجية")
    q = l["quiz"]
    if len(q["options"]) != 4 or not (0 <= q["answer"] < 4):
        problems.append(f"{lid}: اختبار ليس أربعة خيارات بإجابة صالحة")
    if len(set(q["options"])) != 4:
        problems.append(f"{lid}: خيارات اختبار مكررة")
    en = l["en"]
    for key in ("goal", "concept", "why", "how", "limits", "visualCaption", "task", "quizQ", "quizOptions", "quizWhy"):
        if key not in en or en[key] in ("", [], None):
            problems.append(f"{lid}: حقل إنجليزي ناقص {key}")
    blob = json.dumps(l, ensure_ascii=False)
    if "SQL" in blob:
        problems.append(f"{lid}: ذكر SQL داخل المحتوى")
    if "http://" in blob or "https://" in blob:
        problems.append(f"{lid}: رابط خارجي/تسليم داخل الدرس")
    for stale in STALE:
        if re.search(rf"(?<![0-9]){stale}(?![0-9])", blob):
            problems.append(f"{lid}: رقم قديم غير متسق {stale}")
    if "  " in blob.replace("\\n", " "):
        pass  # مسافات مزدوجة داخل JSON المنسق طبيعية؛ تُفحص نصيًا أدناه
    for text in l["concept"] + [l["why"], l["limits"], l["goal"]]:
        if "  " in text or "سوف تستطيع أن أن" in text:
            problems.append(f"{lid}: خلل صياغي في نص عربي")

print(f"الدروس: {len(lessons)}")
print("أنواع المرئيات:", dict(Counter(l['visual']['type'] for l in lessons)))
print("المختبرات:", [l['id'] + ':' + l['visual']['kind'] for l in lessons if l['visual']['type'] == 'lab'])
if problems:
    print(f"\nمشاكل ({len(problems)}):")
    for p in problems:
        print(" -", p)
    sys.exit(1)
print("لا مشاكل: اكتمال، لا تكرار، إجابات صالحة، لا SQL، لا روابط تسليم، أرقام متسقة.")
