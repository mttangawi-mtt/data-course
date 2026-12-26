#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""بناء موقع «تصوير البيانات»: يدمج content/*.json داخل engine.js
وينتج script.js النهائي الذي يقرأه index.html.
الاستخدام: python3 build.py   (من داخل مجلد الموقع)
لا تعدّل script.js يدويًا؛ عدّل المحتوى في content/ أو المحرك في engine.js ثم أعد البناء.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent

# المسارات الأربعة بالترتيب التعليمي المقصود: ما البيانات؟ ثم Excel
# ثم Power BI من الصفر ثم تصوير البيانات ولوحة المعلومات. لا SQL.
COURSES = [
    {
        "id": "foundations",
        "file": "foundations.json",
        "title": "ما البيانات؟",
        "en": "What is data?",
        "desc": "ما البيانات ومن أين تأتي، وخرائط Google بوصفها بيانات تُعرَض، وشكل الجدول وأنواعه وجودته، حتى سؤال ما قبل الرسم.",
        "enDesc": "What data is and where it comes from, Google Maps as displayed data, table shape, types and quality, up to the pre-chart question.",
    },
    {
        "id": "excel",
        "file": "excel.json",
        "title": "Excel والجداول المحورية",
        "en": "Excel and pivot tables",
        "desc": "بناء جدول نظيف، والفرز والفلتر والصيغ، ثم الجدول المحوري ورسمه والمقسمات، حتى لوحة صغيرة وحدود Excel.",
        "enDesc": "Clean tables, sort, filter and formulas, then pivot tables, pivot charts and slicers, up to a small dashboard and Excel's limits.",
    },
    {
        "id": "powerbi",
        "file": "powerbi.json",
        "title": "Power BI من الصفر",
        "en": "Power BI from zero",
        "desc": "ما Power BI أصلًا وأجزاؤه، والاتصال بالمصادر والتنظيف والعلاقات والمقاييس، ثم تقرير تفاعلي ولوحة معلومات منشورة.",
        "enDesc": "What Power BI actually is and its parts, connecting, cleaning, relationships and measures, then an interactive published dashboard.",
    },
    {
        "id": "viz",
        "file": "viz.json",
        "title": "تصوير البيانات ولوحة المعلومات",
        "en": "Data visualization and dashboards",
        "desc": "العلامات والقنوات والإدراك واللون واختيار الرسم والتفاعل والسرد والصدق وإمكانية الوصول، حتى تقييم لوحتك.",
        "enDesc": "Marks and channels, perception, color, chart choice, interaction, storytelling, honesty and accessibility, up to evaluating your dashboard.",
    },
]


def main() -> None:
    courses = []
    total = 0
    for meta in COURSES:
        lessons = json.loads((ROOT / "content" / meta["file"]).read_text(encoding="utf-8"))
        ids = [lesson["id"] for lesson in lessons]
        if len(ids) != len(set(ids)):
            raise SystemExit(f"معرّفات مكررة في {meta['file']}")
        total += len(lessons)
        courses.append({k: v for k, v in meta.items() if k != "file"} | {"lessons": lessons})
        print(f"{meta['title']}: {len(lessons)} درسًا")
    data = {"courses": courses}
    engine = (ROOT / "engine.js").read_text(encoding="utf-8")
    if "/*__DATA__*/null" not in engine:
        raise SystemExit("لم أجد موضع حقن البيانات في engine.js")
    script = engine.replace(
        "/*__DATA__*/null",
        json.dumps(data, ensure_ascii=False, separators=(",", ":")),
        1,
    )
    (ROOT / "script.js").write_text(script, encoding="utf-8")
    print(f"تم البناء: {total} درسًا في {len(courses)} مسارات -> script.js")


if __name__ == "__main__":
    main()
