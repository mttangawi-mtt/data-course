/* ==========================================================================
   تصوير البيانات v3 — engine.js (يُدمج مع DATA في script.js وقت البناء)
   ملاحظات للبشر والذكاء الاصطناعي:
   - المحتوى التعليمي الأصلي في content/*.json؛ عدّل الدرس ببحث id مثل
     "excel-6" ثم شغّل build.py. لا تعدّل script.js مباشرة.
   - مفاتيح localStorage لا تتغير أبدًا حتى لا يضيع تقدم المستخدمين:
       data-viz-course-prefs / data-viz-course-progress
     التقدم بالإكمال فقط، لا XP.
   - المسار: ما البيانات؟ ← Excel ← Power BI من الصفر ← تصوير البيانات
     ولوحة المعلومات.
   - المرئيات مرسومة بالكود (خريطة، ورقة Excel، جدول محوري، نافذة
     Power BI، لوحة معلومات، رسوم SVG) وهي مخططات تعليمية لا لقطات شاشة.
   - مختبرات تفاعلية داخل الدرس: فلتر، بناء جدول محوري، مقسمات، محور.
   - Vanilla JS فقط، بلا مكتبات.
   ========================================================================== */
"use strict";
const DATA = /*__DATA__*/null;
const PREF_KEY = "data-viz-course-prefs";
const LS_KEY = "data-viz-course-progress";
const I18N = {
  ar:{brand:"تصوير البيانات",search:"ابحث عن درس…",heroT:"من البيانات الخام إلى لوحة معلومات تُقرأ في ثوانٍ",
    heroP:"أربعة مسارات بالترتيب: ما البيانات ومن أين تأتي، ثم Excel والجداول المحورية، ثم Power BI من الصفر، ثم تصوير البيانات وبناء لوحة المعلومات. كل درس فيه مثال مرسوم أو مختبر تفاعلي، ومهمة صغيرة واحدة، واختبار قصير.",
    lessons:"درس",mins:"دقيقة",goal:"بعد هذا الدرس سوف تستطيع أن",concept:"المفهوم",why:"لماذا يهم؟",
    how:"كيف تطبّقه",limits:"انتبه",example:"مثال تراه بعينك",
    task:"مهمة صغيرة",quiz:"اختبر فهمك",show:"عرض الإجابة",check:"تحقق",
    correct:"صحيح. ",wrong:"ليست الإجابة الأقوى. ",model:"إجابة نموذجية: ",
    done:"أنهيت الدرس ✓ — التالي",markDone:"أنهيت الدرس — التالي",prev:"الدرس السابق",next:"الدرس التالي",
    home:"الرئيسية",progress:"تقدمك الكلي",cert:"أكملت هذا المسار",certReady:"أنهيت كل دروس هذا المسار. انتقل إلى المسار التالي أو راجع ما تريد.",
    writePh:"اكتب إجابتك بجملة أو جملتين…",noResults:"لا نتائج مطابقة.",stage:"المرحلة",of:"من",stagePrev:"المرحلة السابقة",stageNext:"المرحلة التالية",stages:["المفهوم","أكمل المفهوم","مثال تراه بعينك","كيف تطبّقه","مهمة صغيرة","اختبر فهمك"]},
  en:{brand:"Data Visualization",search:"Search a lesson…",heroT:"From raw data to a dashboard read in seconds",
    heroP:"Four tracks in order: what data is and where it comes from, then Excel and pivot tables, then Power BI from zero, then data visualization and building a dashboard. Every lesson has a drawn example or an interactive lab, one small task, and a short quiz.",
    lessons:"lessons",mins:"min",goal:"After this lesson you can",concept:"The concept",why:"Why it matters",
    how:"How to apply it",limits:"Watch out",example:"See it",
    task:"Small task",quiz:"Check your understanding",show:"Show answer",check:"Check",
    correct:"Correct. ",wrong:"Not the strongest answer. ",model:"Model answer: ",
    done:"Done ✓ — next lesson",markDone:"Done — next lesson",prev:"Previous lesson",next:"Next lesson",
    home:"Home",progress:"Your overall progress",cert:"Track complete",certReady:"You finished every lesson in this track. Move to the next track or review anything.",
    writePh:"Write your answer in a sentence or two…",noResults:"No matching results.",stage:"Stage",of:"of",stagePrev:"Previous stage",stageNext:"Next stage",stages:["The concept","More of the concept","See it","How to apply it","Small task","Check your understanding"]}
};
let prefs={lang:"ar",theme:"dark"};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(PREF_KEY))||{});}catch(e){}
let state={done:{},answers:{}};
try{Object.assign(state,JSON.parse(localStorage.getItem(LS_KEY))||{});}catch(e){}
if(!state.done)state.done={}; if(!state.answers)state.answers={};
const savePrefs=()=>localStorage.setItem(PREF_KEY,JSON.stringify(prefs));
const saveState=()=>localStorage.setItem(LS_KEY,JSON.stringify(state));
const t=()=>I18N[prefs.lang];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const allLessons=()=>DATA.courses.flatMap(c=>c.lessons.map(l=>({...l,course:c})));
const findLesson=id=>allLessons().find(l=>l.id===id);
let view={kind:"home",id:null};
/* مراحل الدرس: مرحلة واحدة ظاهرة، والتنقل بالتالي/السابق. يُحفظ موضعك داخل الدرس عند إعادة العرض (مختبر/اختيار/لغة) ويبدأ من الأولى في درس جديد. */
let stageState={id:null,index:0};
const STAGE_COUNT=6;

function applyPrefs(){
  document.documentElement.lang=prefs.lang;
  document.documentElement.dir=prefs.lang==="ar"?"rtl":"ltr";
  document.documentElement.dataset.theme=prefs.theme;
  document.getElementById("brandName").textContent=t().brand;
  document.getElementById("search").placeholder=t().search;
  document.getElementById("langBtn").textContent=prefs.lang==="ar"?"EN":"عربي";
}
function courseProgress(c){
  const done=c.lessons.filter(l=>state.done[l.id]).length;
  return{done,total:c.lessons.length,pct:c.lessons.length?Math.round(done/c.lessons.length*100):0};
}
function renderSidebar(){
  const sb=document.getElementById("sidebar");
  sb.innerHTML=DATA.courses.map(c=>{
    const p=courseProgress(c);
    return `<div class="sideCourse"><button data-course="${c.id}"><span>${esc(prefs.lang==="ar"?c.title:c.en)}</span><span class="meta">${p.done}/${p.total}</span></button>`+
      c.lessons.map(l=>`<button class="sideLesson ${view.id===l.id?"active":""}" data-lesson="${l.id}"><span class="done">${state.done[l.id]?"✓":"·"}</span><span>${esc(prefs.lang==="ar"?l.title:l.enTitle)}</span></button>`).join("")+
      `</div>`;
  }).join("");
  sb.querySelectorAll("[data-lesson]").forEach(b=>b.onclick=()=>openLesson(b.dataset.lesson));
  sb.querySelectorAll("[data-course]").forEach(b=>b.onclick=()=>openCourse(b.dataset.course));
}
function renderHome(){
  view={kind:"home",id:null};
  const all=allLessons(),done=all.filter(l=>state.done[l.id]).length;
  document.getElementById("main").innerHTML=`
   <div class="hero"><h1>${t().heroT}</h1><p>${t().heroP}</p>
   <p class="meta">${t().progress}: ${done}/${all.length}</p>
   <div class="bar"><i style="width:${all.length?done/all.length*100:0}%"></i></div></div>
   <div class="courseGrid">${DATA.courses.map(c=>{const p=courseProgress(c);return `
     <button class="courseCard" data-course="${c.id}"><h3>${esc(prefs.lang==="ar"?c.title:c.en)}</h3>
     <p>${esc(prefs.lang==="ar"?c.desc:c.enDesc||c.desc)}</p>
     <div class="bar"><i style="width:${p.pct}%"></i></div>
     <span class="meta">${p.done}/${p.total} ${t().lessons} · ${p.pct}%</span></button>`;}).join("")}
   </div>`;
  document.querySelectorAll("[data-course]").forEach(b=>b.onclick=()=>openCourse(b.dataset.course));
  renderSidebar();window.scrollTo(0,0);
}
function openCourse(id){
  const c=DATA.courses.find(x=>x.id===id);if(!c)return renderHome();
  const first=c.lessons.find(l=>!state.done[l.id])||c.lessons[0];
  openLesson(first.id);
}

/* ================= المرئيات المرسومة =================
   كل مرئية مخطط تعليمي مرسوم بالكود يشبه الشيء الحقيقي في شكله
   وترتيبه، وليس لقطة شاشة. الجداول جداول HTML حقيقية محاذاة. */
const PALETTE=["#2fa3b5","#f2b33d","#2f6690","#b4443c","#2e7d5b","#ffc24d"]; /* ألوان الموقع القديم */
function svgWrap(inner,h){return `<svg class="vizSvg" viewBox="0 0 520 ${h||240}" role="img" dir="ltr">${inner}</svg>`;}
function axisText(x,y,s,anchor){return `<text x="${x}" y="${y}" text-anchor="${anchor||"middle"}" class="svgLab">${esc(s)}</text>`;}

/* رسم SVG حسب النوع: bar line area scatter hist pie donut stacked heatmap bubble dots palettes */
function chartSVG(v){
  const labels=v.labels||[], vals=v.values||[], vals2=v.values2||[];
  const W=520,H=240,L=46,R=14,T=26,B=36,pw=W-L-R,ph=H-T-B;
  const max=Math.max(...vals,...vals2,1);
  const grid=[0,.25,.5,.75,1].map(f=>`<line x1="${L}" y1="${T+ph*(1-f)}" x2="${W-R}" y2="${T+ph*(1-f)}" class="svgGrid"/>`+
    axisText(L-6,T+ph*(1-f)+4,Math.round(max*f),"end")).join("");
  const title=v.chartTitle?`<text x="${W/2}" y="16" text-anchor="middle" class="svgTitle">${esc(v.chartTitle)}</text>`:"";
  if(v.kind==="bar"||v.kind==="hist"){
    const bw=pw/labels.length, gap=v.kind==="hist"?2:bw*.32;
    return svgWrap(title+grid+labels.map((lb,i)=>{
      const h=vals[i]/max*ph,x=L+i*bw+gap/2;
      const hl=v.highlight===i?' class="svgBarHi"':' class="svgBar"';
      return `<rect x="${x}" y="${T+ph-h}" width="${bw-gap}" height="${h}" rx="3"${hl}/>`+
        axisText(x+(bw-gap)/2,T+ph-h-5,vals[i])+axisText(x+(bw-gap)/2,H-14,lb);
    }).join(""),H);
  }
  if(v.kind==="line"||v.kind==="area"){
    const pts=vals.map((val,i)=>[L+pw*(labels.length===1?.5:i/(labels.length-1)),T+ph-val/max*ph]);
    const line=pts.map(p=>p.join(",")).join(" ");
    const area=v.kind==="area"?`<polygon points="${L},${T+ph} ${line} ${L+pw},${T+ph}" class="svgArea"/>`:"";
    const pts2=vals2.length?`<polyline points="${vals2.map((val,i)=>[L+pw*i/(labels.length-1),T+ph-val/max*ph].join(",")).join(" ")}" class="svgLine2"/>`:"";
    return svgWrap(title+grid+area+`<polyline points="${line}" class="svgLine"/>`+pts2+
      pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" class="svgDot"/><text x="${p[0]}" y="${p[1]-9}" text-anchor="middle" class="svgLab">${vals[i]}</text>`+axisText(p[0],H-14,labels[i])).join(""),H);
  }
  if(v.kind==="scatter"||v.kind==="bubble"){
    const pts=v.points||[], mx=Math.max(...pts.map(p=>p[0]),1), my=Math.max(...pts.map(p=>p[1]),1);
    return svgWrap(title+grid.replace(/>\d+</g,"><")+pts.map(p=>{
      const x=L+p[0]/mx*pw,y=T+ph-p[1]/my*ph,r=v.kind==="bubble"?Math.max(5,(p[2]||10)/3):5;
      return `<circle cx="${x}" cy="${y}" r="${r}" class="svgScatter"/>`;}).join("")+
      axisText(L+pw/2,H-8,v.xLabel||"")+axisText(14,T+ph/2,v.yLabel||""),H);
  }
  if(v.kind==="pie"||v.kind==="donut"){
    const total=vals.reduce((a,b)=>a+b,0),cx=170,cy=125,r=92,ir=v.kind==="donut"?52:0;
    let a0=-Math.PI/2;const slices=vals.map((val,i)=>{
      const a1=a0+val/total*Math.PI*2,large=(a1-a0)>Math.PI?1:0;
      const x0=cx+r*Math.cos(a0),y0=cy+r*Math.sin(a0),x1=cx+r*Math.cos(a1),y1=cy+r*Math.sin(a1);
      let d;
      if(ir){const ix0=cx+ir*Math.cos(a0),iy0=cy+ir*Math.sin(a0),ix1=cx+ir*Math.cos(a1),iy1=cy+ir*Math.sin(a1);
        d=`M${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} L${ix1},${iy1} A${ir},${ir} 0 ${large} 0 ${ix0},${iy0} Z`;}
      else d=`M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z`;
      a0=a1;return `<path d="${d}" fill="${PALETTE[i%6]}" class="svgSlice"/>`;}).join("");
    const legend=labels.map((lb,i)=>`<g transform="translate(300,${58+i*30})"><rect width="14" height="14" rx="3" fill="${PALETTE[i%6]}"/><text x="22" y="12" class="svgLab" text-anchor="start">${esc(lb)} — ${Math.round(vals[i]/total*100)}%</text></g>`).join("");
    return svgWrap(title+slices+legend,H);
  }
  if(v.kind==="stacked"){
    const totals=labels.map((_,i)=>vals[i]+(vals2[i]||0)),mx=Math.max(...totals,1),bw=pw/labels.length;
    return svgWrap(title+labels.map((lb,i)=>{
      const h1=vals[i]/mx*ph,h2=(vals2[i]||0)/mx*ph,x=L+i*bw+bw*.18;
      return `<rect x="${x}" y="${T+ph-h1}" width="${bw*.64}" height="${h1}" class="svgBar"/>`+
        `<rect x="${x}" y="${T+ph-h1-h2}" width="${bw*.64}" height="${h2}" fill="${PALETTE[1]}"/>`+
        axisText(x+bw*.32,T+ph-h1-h2-5,totals[i])+axisText(x+bw*.32,H-14,lb);}).join("")+
      `<g transform="translate(${L},${H-2})"><rect width="12" height="12" class="svgBar"/><text x="17" y="11" class="svgLab" text-anchor="start">${esc(v.series1||"")}</text><rect x="150" width="12" height="12" fill="${PALETTE[1]}"/><text x="167" y="11" class="svgLab" text-anchor="start">${esc(v.series2||"")}</text></g>`,H+16);
  }
  if(v.kind==="heatmap"){
    const rows=v.rows||[],cols=v.cols||[],cw=(pw-70)/cols.length,ch=34;
    const all=rows.flatMap(r=>r.values),mx=Math.max(...all,1);
    return svgWrap(title+cols.map((c,i)=>axisText(L+70+i*cw+cw/2,T-6,c)).join("")+
      rows.map((r,ri)=>axisText(L+62,T+ri*ch+ch/2+4,r.label,"end")+
        r.values.map((val,ci)=>`<rect x="${L+70+ci*cw+2}" y="${T+ri*ch+2}" width="${cw-4}" height="${ch-4}" rx="5" fill="#2fa3b5" opacity="${.12+.88*val/mx}"/><text x="${L+70+ci*cw+cw/2}" y="${T+ri*ch+ch/2+4}" text-anchor="middle" class="svgHeatLab">${val}</text>`).join("")).join(""),
      T+rows.length*ch+18);
  }
  if(v.kind==="dots"){ /* إدراك قبل الانتباه: نقطة واحدة مختلفة */
    let cells="";for(let r=0;r<5;r++)for(let c=0;c<12;c++){
      const hot=(r===2&&c===8);
      cells+=`<circle cx="${70+c*34}" cy="${45+r*38}" r="${v.variant==="size"&&hot?15:10}" fill="${hot?"#b4443c":"#2f6690"}" opacity="${hot?1:.75}"/>`;}
    return svgWrap(title+cells,245);
  }
  if(v.kind==="gestalt"){
    let g="";
    for(let i=0;i<6;i++)g+=`<circle cx="${80+i*26}" cy="70" r="10" class="svgScatter"/>`;
    for(let i=0;i<6;i++)g+=`<circle cx="${330+i*26}" cy="70" r="10" class="svgScatter"/>`;
    for(let i=0;i<8;i++)g+=`<circle cx="${80+i*46}" cy="165" r="10" fill="${i%2?"#f2b33d":"#2fa3b5"}"/>`;
    return svgWrap(title+g+axisText(145,108,"قرب")+axisText(395,108,"قرب")+axisText(260,205,"تشابه اللون"),225);
  }
  if(v.kind==="palettes"){
    const row=(y,label,colors)=>axisText(150,y+16,label,"end")+colors.map((c,i)=>`<rect x="${162+i*56}" y="${y}" width="50" height="26" rx="6" fill="${c}"/>`).join("");
    return svgWrap(title+
      row(36,"فئوية Categorical",PALETTE)+
      row(92,"متدرجة Sequential",["#ddecec","#a9c4cb","#5fc3d4","#2fa3b5","#0b5563","#083f4a"])+
      row(148,"متباعدة Diverging",["#b4443c","#e07a5f","#fbeed3","#ddecec","#5fc3d4","#0b5563"]),205);
  }
  if(v.kind==="marks"){
    return svgWrap(title+
      `<circle cx="90" cy="80" r="16" class="svgScatter"/>`+axisText(90,125,"نقطة Point")+
      `<polyline points="180,105 235,55 290,85" class="svgLine"/>`+axisText(235,125,"خط Line")+
      `<rect x="345" y="45" width="52" height="70" rx="4" class="svgBar"/>`+axisText(371,135,"مساحة Area")+
      `<circle cx="465" cy="80" r="26" fill="#f2b33d" opacity=".85"/>`+axisText(465,125,"حجم Size")+
      axisText(260,180,"العلامة هي الشكل، والقناة هي ما يتغير فيه: موضع، طول، لون، حجم، زاوية"),205);
  }
  return svgWrap(title,H);
}

/* ورقة Excel مرسومة: شريط أدوات، شريط صيغة، أعمدة بحروف، صفوف بأرقام */
function sheetHTML(v){
  const cols=v.head.length, letters="ABCDEFGH".slice(0,cols).split("");
  const hl=new Set((v.highlight||[]).map(p=>p[0]+","+p[1]));
  const head=`<tr><th class="sheetCorner"></th>${letters.map(l=>`<th class="sheetCol">${l}</th>`).join("")}</tr>`;
  const titleRow=`<tr><th class="sheetRowNum">1</th>${v.head.map((h,i)=>`<td class="sheetHead">${esc(h)}${v.filterOn?'<span class="filterArrow">▾</span>':""}</td>`).join("")}</tr>`;
  const body=v.rows.map((r,ri)=>`<tr><th class="sheetRowNum">${ri+2}</th>${r.map((c,ci)=>
    `<td class="${hl.has(ri+","+ci)?"sheetHi":""} ${typeof c==="number"?"num":""}">${esc(c)}</td>`).join("")}</tr>`).join("");
  return `<div class="appWindow sheetWindow" dir="rtl">
    <div class="appTitle excelTitle"><span class="appIcon excelIcon">X</span>${esc(v.file||"طلبات-المقهى.xlsx")} — Excel <span class="diagramTag">مخطط توضيحي</span></div>
    <div class="ribbon">${(v.ribbon||["ملف","الصفحة الرئيسية","إدراج","بيانات","مراجعة"]).map((x,i)=>`<span class="${i===(v.ribbonActive??1)?"ribbonOn":""}">${esc(x)}</span>`).join("")}</div>
    <div class="formulaBar"><span class="cellRef">${esc(v.cellRef||"A1")}</span><span class="fx">fx</span><span dir="ltr">${esc(v.formula||"")}</span></div>
    <div class="tableScroll"><table class="sheet">${head}${titleRow}${body}</table></div>
    <div class="sheetTabs"><span class="sheetTabOn">${esc(v.tab||"الطلبات")}</span><span>+</span></div></div>`;
}

/* خريطة مرسومة على هيئة خرائط Google: بحث، طرق، ازدحام، دبابيس، بطاقة مكان */
function mapHTML(v){
  return `<div class="mapWindow" role="img" aria-label="خريطة مرسومة: أماكن وازدحام وتقييمات">
   <svg class="vizSvg mapSvg" viewBox="0 0 520 300" dir="ltr">
    <rect width="520" height="300" class="mapLand"/>
    <path d="M0,210 C120,190 200,240 330,215 C420,198 480,225 520,210 L520,300 L0,300 Z" class="mapPark"/>
    <path d="M-10,80 C120,60 260,110 530,70" class="mapRoadMain"/>
    <path d="M60,-10 C90,90 70,210 110,310" class="mapRoad"/>
    <path d="M250,-10 C240,80 300,190 280,310" class="mapRoad"/>
    <path d="M-10,170 C150,150 340,185 530,155" class="mapRoad"/>
    <path d="M150,72 C210,80 260,92 320,84" class="mapTraffic"/>
    <path d="M320,84 C380,78 440,72 500,70" class="mapTrafficOk"/>
    <g class="mapPin"><path d="M355,120 c-13,0-22,9-22,21 c0,15 22,34 22,34 s22,-19 22,-34 c0,-12-9,-21-22,-21z"/><circle cx="355" cy="141" r="8" class="mapPinDot"/></g>
    <g class="mapPin small"><path d="M150,150 c-10,0-17,7-17,16 c0,12 17,26 17,26 s17,-14 17,-26 c0,-9-7,-16-17,-16z"/><circle cx="150" cy="166" r="6" class="mapPinDot"/></g>
    <circle cx="255" cy="150" r="9" class="mapMe"/><circle cx="255" cy="150" r="20" class="mapMeRing"/>
    <text x="355" y="112" text-anchor="middle" class="svgLab">مقهى النخبة</text>
    <text x="235" y="62" text-anchor="middle" class="mapRoadLab">طريق الملك فهد — ازدحام</text>
   </svg>
   <div class="mapSearch">⌕ &nbsp;مقاهي قريبة مني</div>
   <div class="mapChips"><span>مقاهي</span><span>مطاعم</span><span>محطات وقود</span><span>صيدليات</span></div>
   <div class="mapCard"><b>مقهى النخبة</b><span class="mapStars">★★★★☆ 4.3 (1,240)</span>
     <span>على بعد 850 م · يفتح حتى 12 ليلًا · 12 دقيقة بالسيارة</span>
     <span class="mapBtns"><i class="mapGo">الاتجاهات</i><i>حفظ</i><i>مشاركة</i></span></div>
  </div>`;
}

/* جدول محوري مرسوم: لوحة الحقول + الجدول الناتج */
function pivotHTML(v){
  const areas=v.fields||[];
  return `<div class="pivotWrap">
   <div class="pivotFields"><h4>حقول PivotTable</h4>
     <div class="pivotFieldList">${(v.fieldList||[]).map(f=>`<span>☰ ${esc(f)}</span>`).join("")}</div>
     <div class="pivotAreas">${areas.map(a=>`<div class="pivotArea"><small>${esc(a.area)}</small><b>${esc(a.name)}</b></div>`).join("")}</div>
   </div>
   <div class="pivotResult"><h4>${esc(v.resultTitle||"الجدول المحوري الناتج")}</h4>
     <div class="tableScroll"><table class="real pivotTable"><thead><tr>${v.head.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead>
     <tbody>${v.rows.map(r=>`<tr class="${String(r[0]).includes("الإجمالي")?"pivotTotal":""}">${r.map(c=>`<td class="${typeof c==="number"?"num":""}">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
   </div></div>`;
}

/* نافذة Power BI مرسومة حسب الوضع: report / getdata / query / model / measure */
function powerbiHTML(v){
  const ribbon=`<div class="ribbon pbiRibbon">${["ملف","الصفحة الرئيسية","إدراج","نمذجة","عرض"].map((x,i)=>`<span class="${i===1?"ribbonOn":""}">${x}</span>`).join("")}<span class="pbiPublish">نشر Publish</span></div>`;
  let body="";
  if(v.mode==="getdata"){
    body=`<div class="pbiDialog"><h4>الحصول على البيانات Get Data</h4>
      ${[["Excel Workbook","ملف .xlsx من جهازك"],["CSV","ملف نصي بفواصل"],["Web","جدول من صفحة ويب"],["نظام مبيعات الشركة","مصدر مؤسسي"],["SharePoint / OneDrive","ملفات فريقك"]].map((s,i)=>`<div class="pbiSource ${i===0?"pbiSourceOn":""}"><b>${s[0]}</b><span>${s[1]}</span></div>`).join("")}
      <div class="pbiDialogBtns"><span class="mapGo">اتصال</span><span>إلغاء</span></div></div>`;
  }else if(v.mode==="query"){
    body=`<div class="pbiQuery"><div class="pbiSteps"><h4>الخطوات المطبقة</h4><ol><li>المصدر Source</li><li>ترقية العناوين</li><li>تغيير النوع: المبلغ رقم</li><li>إزالة الصفوف المكررة</li><li>استبدال «مكه» بـ «مكة»</li></ol></div>
      <div class="tableScroll"><table class="real"><thead><tr><th>المدينة</th><th>المنتج</th><th>المبلغ</th></tr></thead>
      <tbody><tr><td>مكة</td><td>قهوة</td><td class="num">45</td></tr><tr><td>جدة</td><td>شاي</td><td class="num">30</td></tr><tr><td>مكة</td><td>حلى</td><td class="num">60</td></tr></tbody></table></div></div>`;
  }else if(v.mode==="model"){
    body=`<div class="pbiModel">
      <div class="modelTable"><h4>الطلبات Orders</h4><ul><li>رقم الطلب</li><li class="modelKey">رمز المنتج 🔑</li><li>الكمية</li><li>المبلغ</li></ul></div>
      <div class="modelLink"><span>1 ← ∞</span><small>علاقة: منتج واحد يظهر في طلبات كثيرة</small></div>
      <div class="modelTable"><h4>المنتجات Products</h4><ul><li class="modelKey">رمز المنتج 🔑</li><li>اسم المنتج</li><li>الفئة</li><li>السعر</li></ul></div></div>`;
  }else if(v.mode==="measure"){
    body=`<div class="pbiMeasure"><div class="formulaBar"><span class="fx">DAX</span><span dir="ltr">Total Sales = SUM(Orders[Amount])</span></div>
      <div class="kpiRow"><div class="kpiCard"><small>إجمالي المبيعات</small><b>128,450 ر.س</b></div>
      <div class="kpiCard"><small>عدد الطلبات</small><b>3,214</b></div>
      <div class="kpiCard"><small>متوسط الطلب</small><b>40 ر.س</b></div></div>
      <p class="meta">المقياس يُحسب لحظة العرض حسب الفلاتر المختارة، لا يُخزَّن في الجدول.</p></div>`;
  }else{ /* report */
    body=`<div class="pbiReport">
      <div class="pbiCanvas">
        <div class="kpiRow"><div class="kpiCard"><small>المبيعات</small><b>128K</b></div><div class="kpiCard"><small>الطلبات</small><b>3,214</b></div><div class="kpiCard"><small>المتوسط</small><b>40</b></div></div>
        <div class="pbiChartBox"><small>المبيعات حسب الشهر</small>${chartSVG({kind:"line",labels:["ينا","فبر","مار","أبر","ماي","يون"],values:[18,22,20,27,31,29]})}</div>
        <div class="pbiChartBox"><small>حسب المدينة</small>${chartSVG({kind:"bar",labels:["مكة","جدة","الرياض"],values:[52,38,44]})}</div>
      </div>
      <div class="pbiPanes"><div class="pbiPane"><h4>المرئيات Visualizations</h4><div class="pbiVizIcons"><span>▦</span><span>📊</span><span>📈</span><span>🥧</span><span>🗺</span><span>🔢</span></div></div>
      <div class="pbiPane"><h4>الحقول Fields</h4><ul><li>▸ الطلبات</li><li>&nbsp;&nbsp;المدينة</li><li>&nbsp;&nbsp;المنتج</li><li>&nbsp;&nbsp;المبلغ</li><li>▸ التواريخ</li></ul></div></div>
    </div>`;
  }
  return `<div class="appWindow pbiWindow"><div class="appTitle pbiTitle"><span class="appIcon pbiIcon">▦</span>${esc(v.file||"تقرير-المبيعات")} — Power BI Desktop <span class="diagramTag">مخطط توضيحي</span></div>${ribbon}${body}
    <div class="sheetTabs"><span class="sheetTabOn">نظرة عامة</span><span>المدن</span><span>المنتجات</span><span>+</span></div></div>`;
}

/* لوحة معلومات مرسومة: عنوان، مقسمات، مؤشرات، رسوم */
function dashboardHTML(v){
  return `<div class="dashWindow">
   <div class="dashHead"><b>${esc(v.dashTitle||"لوحة مبيعات المقهى")}</b><span class="meta">${esc(v.dashSub||"يناير – يونيو · تُحدَّث يوميًا")}</span></div>
   <div class="dashSlicers">${(v.slicers||["كل المدن","مكة","جدة","الرياض"]).map((s,i)=>`<span class="${i===0?"slicerOn":""}">${esc(s)}</span>`).join("")}</div>
   <div class="kpiRow">${(v.kpis||[]).map(k=>`<div class="kpiCard"><small>${esc(k[0])}</small><b>${esc(k[1])}</b>${k[2]?`<span class="kpiDelta ${String(k[2]).startsWith("−")?"down":"up"}">${esc(k[2])}</span>`:""}</div>`).join("")}</div>
   <div class="dashGrid">
     <div class="pbiChartBox"><small>${esc(v.chart1Title||"المبيعات حسب الشهر")}</small>${chartSVG(v.chart1||{kind:"line",labels:["ينا","فبر","مار","أبر","ماي","يون"],values:[18,22,20,27,31,29]})}</div>
     <div class="pbiChartBox"><small>${esc(v.chart2Title||"المبيعات حسب المدينة")}</small>${chartSVG(v.chart2||{kind:"bar",labels:["مكة","جدة","الرياض"],values:[52,38,44]})}</div>
   </div></div>`;
}

/* ================= المختبرات التفاعلية =================
   بيانات واحدة واقعية: طلبات مقهى (مدينة/منتج/شهر/مبلغ). */
const LAB_ORDERS=[
  ["مكة","قهوة","يناير",45],["مكة","حلى","يناير",60],["جدة","قهوة","يناير",40],
  ["الرياض","شاي","يناير",30],["مكة","قهوة","فبراير",50],["جدة","حلى","فبراير",55],
  ["الرياض","قهوة","فبراير",48],["مكة","شاي","فبراير",28],["جدة","قهوة","مارس",42],
  ["الرياض","حلى","مارس",65],["مكة","قهوة","مارس",52],["جدة","شاي","مارس",32]];
const labState={};
function labTable(rows){
  return `<div class="tableScroll"><table class="real"><thead><tr><th>المدينة</th><th>المنتج</th><th>الشهر</th><th>المبلغ (ر.س)</th></tr></thead>
   <tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td class="num">${r[3]}</td></tr>`).join("")||'<tr><td colspan="4">لا صفوف مطابقة</td></tr>'}</tbody></table></div>`;
}
function labButtons(id,options,current){
  return `<div class="labBtns" role="group">${options.map(o=>
    `<button type="button" class="labBtn ${o===current?"labBtnOn":""}" data-lab="${id}" data-val="${esc(o)}">${esc(o)}</button>`).join("")}</div>`;
}
function labHTML(v,id){
  const st=labState[id]||(labState[id]={});
  if(v.kind==="filter"){
    const city=st.city||"الكل";
    const rows=LAB_ORDERS.filter(r=>city==="الكل"||r[0]===city);
    const total=rows.reduce((a,r)=>a+r[3],0);
    return `<div class="lab"><p class="labHint">جرّب بنفسك: اختر مدينة كما تفعل في فلتر Excel، وراقب الصفوف والمجموع.</p>
      ${labButtons(id+":city",["الكل","مكة","جدة","الرياض"],city)}${labTable(rows)}
      <p class="labResult">الصفوف الظاهرة: <b>${rows.length}</b> من ${LAB_ORDERS.length} · مجموع المبالغ الظاهرة: <b>${total} ر.س</b></p></div>`;
  }
  if(v.kind==="pivot"){
    const dim=st.dim||"المدينة", agg=st.agg||"المجموع";
    const idx=dim==="المدينة"?0:1, groups={};
    LAB_ORDERS.forEach(r=>{(groups[r[idx]]=groups[r[idx]]||[]).push(r[3]);});
    const rows=Object.entries(groups).map(([k,arr])=>{
      const val=agg==="المجموع"?arr.reduce((a,b)=>a+b,0):agg==="العدد"?arr.length:Math.round(arr.reduce((a,b)=>a+b,0)/arr.length);
      return[k,val];}).sort((a,b)=>b[1]-a[1]);
    const max=Math.max(...rows.map(r=>r[1]),1);
    return `<div class="lab"><p class="labHint">جرّب بنفسك: غيّر «الصفوف» و«القيم» كما تسحب الحقول في PivotTable.</p>
      <div class="labRow"><span>الصفوف:</span>${labButtons(id+":dim",["المدينة","المنتج"],dim)}</div>
      <div class="labRow"><span>القيم:</span>${labButtons(id+":agg",["المجموع","العدد","المتوسط"],agg)}</div>
      <div class="pivotWrap"><div class="tableScroll"><table class="real pivotTable"><thead><tr><th>${dim}</th><th>${agg} المبلغ</th></tr></thead>
      <tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td class="num">${r[1]}</td></tr>`).join("")}</tbody></table></div>
      <div class="labBars">${rows.map(r=>`<div class="labBarRow"><span>${r[0]}</span><span class="labBarTrack"><i style="width:${r[1]/max*100}%"></i></span><b>${r[1]}</b></div>`).join("")}</div></div></div>`;
  }
  if(v.kind==="slicerTable"||v.kind==="slicerDash"){
    const month=st.month||"الكل";
    const rows=LAB_ORDERS.filter(r=>month==="الكل"||r[2]===month);
    const total=rows.reduce((a,r)=>a+r[3],0);
    const byCity={};rows.forEach(r=>byCity[r[0]]=(byCity[r[0]]||0)+r[3]);
    const bars=Object.entries(byCity).sort((a,b)=>b[1]-a[1]);
    const max=Math.max(...bars.map(b=>b[1]),1);
    const chart=`<div class="labBars">${bars.map(b=>`<div class="labBarRow"><span>${b[0]}</span><span class="labBarTrack"><i style="width:${b[1]/max*100}%"></i></span><b>${b[1]}</b></div>`).join("")}</div>`;
    if(v.kind==="slicerTable")
      return `<div class="lab"><p class="labHint">جرّب بنفسك: اضغط شهرًا في المقسّم Slicer، فيتغير الجدول والرسم معًا.</p>
        ${labButtons(id+":month",["الكل","يناير","فبراير","مارس"],month)}${labTable(rows)}${chart}
        <p class="labResult">المجموع: <b>${total} ر.س</b> في ${rows.length} طلبات</p></div>`;
    return `<div class="lab"><p class="labHint">جرّب بنفسك: اختر شهرًا من المقسّم، وراقب المؤشرات والرسم يتحدثان معًا كما في Power BI.</p>
      ${labButtons(id+":month",["الكل","يناير","فبراير","مارس"],month)}
      <div class="kpiRow"><div class="kpiCard"><small>المبيعات</small><b>${total} ر.س</b></div>
      <div class="kpiCard"><small>عدد الطلبات</small><b>${rows.length}</b></div>
      <div class="kpiCard"><small>متوسط الطلب</small><b>${rows.length?Math.round(total/rows.length):0} ر.س</b></div></div>
      ${chart}</div>`;
  }
  if(v.kind==="axis"){
    const base=st.base||"من الصفر";
    const vals=[92,96],min=base==="من الصفر"?0:88,max=100;
    const hs=vals.map(x=>(x-min)/(max-min)*150);
    return `<div class="lab"><p class="labHint">جرّب بنفسك: بدّل بداية المحور، ولاحظ كيف يتغير الانطباع والقيم نفسها لم تتغير (92٪ و96٪).</p>
      ${labButtons(id+":base",["من الصفر","من 88 (مقطوع)"],base)}
      <div class="axisChart">${vals.map((x,i)=>`<div class="axisCol"><b>${x}٪</b><span class="axisBar ${i?"axisBar2":""}" style="height:${hs[i]}px"></span><small>${i?"بعد التحديث":"قبل التحديث"}</small></div>`).join("")}</div>
      <p class="labResult">${base==="من الصفر"?"من الصفر يظهر الفرق بحجمه الحقيقي: تحسّن بسيط قدره 4 نقاط.":"المحور المقطوع يضخّم الفرق فيبدو التحسّن ضخمًا، وهو 4 نقاط فقط."}</p></div>`;
  }
  return "";
}
function bindLabs(lessonId){
  document.querySelectorAll("[data-lab]").forEach(b=>b.onclick=()=>{
    const [id,key]=b.dataset.lab.split(":");
    (labState[id]=labState[id]||{})[key]=b.dataset.val;
    openLesson(lessonId,true);
  });
}

function visualHTML(v,lessonId){
  if(!v)return"";
  let inner="";
  if(v.type==="table")inner=`<div class="tableScroll"><table class="real"><thead><tr>${v.head.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${v.rows.map(r=>`<tr>${r.map(c=>`<td class="${typeof c==="number"?"num":""}">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  else if(v.type==="flow")inner=`<div class="flow">${v.steps.map((s,i)=>
    `${i?`<span class="flowArrow">${prefs.lang==="ar"?"←":"→"}</span>`:""}<div class="flowStep"><b>${esc(s.t)}</b><span>${esc(s.d||"")}</span></div>`).join("")}</div>`;
  else if(v.type==="chart")inner=`<div class="chartBox">${chartSVG(v)}</div>`;
  else if(v.type==="compare")inner=`<div class="abWrap">
      <div class="compareCol"><div class="phoneLabel bad">${esc(v.a.label)}</div><div class="chartBox">${chartSVG(v.a)}</div></div>
      <div class="compareCol"><div class="phoneLabel good">${esc(v.b.label)}</div><div class="chartBox">${chartSVG(v.b)}</div></div></div>`;
  else if(v.type==="sheet")inner=sheetHTML(v);
  else if(v.type==="map")inner=mapHTML(v);
  else if(v.type==="pivot")inner=pivotHTML(v);
  else if(v.type==="powerbi")inner=powerbiHTML(v);
  else if(v.type==="dashboard")inner=dashboardHTML(v);
  else if(v.type==="lab")inner=labHTML(v,lessonId);
  return `<p>${esc(v.caption||"")}</p>${inner}${v.verdict?`<div class="verdict">${esc(v.verdict)}</div>`:""}`;
}

/* ---------- الدرس ---------- */
function choiceHTML(key,q,options,answer,why){
  const picked=state.answers[key];
  return `<p><b>${esc(q)}</b></p>`+options.map((o,i)=>{
    let cls="opt";if(picked!==undefined&&i===answer)cls+=" correct";else if(picked===i)cls+=" wrong";
    return `<button class="${cls}" data-choice="${key}" data-i="${i}">${esc(o)}</button>`;}).join("")+
    (picked!==undefined?`<div class="feedback">${picked===answer?t().correct:t().wrong}${esc(why||"")}</div>`:"")+
    `<p><button class="ghostBtn" data-show="${key}">${t().show}</button></p><div id="show-${key}"></div>`;
}
function openLesson(id,keepScroll){
  const l=findLesson(id);if(!l)return renderHome();
  const y=keepScroll?window.scrollY:0;
  view={kind:"lesson",id};
  if(stageState.id!==id)stageState={id,index:0};
  const stage=Math.min(Math.max(stageState.index,0),STAGE_COUNT-1);
  stageState.index=stage;
  const ar=prefs.lang==="ar", en=l.en||{};
  const concept=ar?l.concept:(en.concept||l.concept), how=ar?l.how:(en.how||l.how);
  const all=allLessons(),idx=all.findIndex(x=>x.id===id);
  const prev=all[idx-1],next=all[idx+1];
  const p=courseProgress(l.course);
  /* كل مرحلة قسم واحد من الدرس كما هو، بلا حذف: 1 هدف+مفهوم١، 2 مفهوم٢+لماذا،
     3 مثال/مختبر، 4 تطبيق+انتبه، 5 مهمة، 6 اختبار+إنهاء */
  const stageHTML=[
   `<section class="block"><h2>${t().concept}</h2><p>${esc(concept[0]||"")}</p></section>`,
   `<section class="block"><h2>${t().concept}</h2>${concept.slice(1).map(x=>`<p>${esc(x)}</p>`).join("")}
     <h3>${t().why}</h3><p>${esc(ar?l.why:(en.why||l.why))}</p></section>`,
   `<section class="block"><h2>${t().example}</h2>${visualHTML(l.visual,l.id)}
     ${!ar&&en.visualCaption?`<p class="meta">${esc(en.visualCaption)}</p>`:""}</section>`,
   `<section class="block"><h2>${t().how}</h2><ol class="how">${how.map(x=>`<li>${esc(x)}</li>`).join("")}</ol></section>
    <section class="block limits"><h2>${t().limits}</h2><p>${esc(ar?l.limits:(en.limits||l.limits))}</p></section>`,
   `<section class="block"><h2>${t().task}</h2>
     ${l.task.kind==="choice"
       ?choiceHTML(l.id+"-task",ar?l.task.prompt:(en.task||l.task.prompt),l.task.options,l.task.answer,l.task.feedback)
       :`<p><b>${esc(ar?l.task.prompt:(en.task||l.task.prompt))}</b></p>
         <textarea class="write" id="write-${l.id}" placeholder="${t().writePh}">${esc(state.answers[l.id+"-write"]||"")}</textarea>
         <p><button class="primaryBtn" id="checkWrite">${t().check}</button>
         <button class="ghostBtn" data-show="${l.id}-task">${t().show}</button></p>
         <div id="writeFb"></div><div id="show-${l.id}-task"></div>`}
   </section>`,
   `<section class="block"><h2>${t().quiz}</h2>
     ${choiceHTML(l.id+"-quiz",ar?l.quiz.q:(en.quizQ||l.quiz.q),ar?l.quiz.options:(en.quizOptions||l.quiz.options),l.quiz.answer,ar?l.quiz.why:(en.quizWhy||l.quiz.why))}
   </section>
   ${p.done===p.total?`<div class="cert"><h2>${t().cert}</h2><p>${esc(ar?l.course.title:l.course.en)}</p><p class="meta">${t().certReady}</p></div>`:""}`
  ][stage];
  document.getElementById("main").innerHTML=`
   <div class="lessonHead"><span class="meta">${esc(ar?l.course.title:l.course.en)} · ${esc(l.unit||"")} · ${l.mins} ${t().mins}</span>
   <h1>${esc(ar?l.title:l.enTitle)}</h1>
   <div class="goal"><b>${t().goal}:</b> ${esc(ar?String(l.goal).replace(/^أن\s+/,""):(en.goal||l.goal))}</div></div>
   <div class="stageBar">
     <div class="stageMeta"><span>${t().stage} ${stage+1} ${t().of} ${STAGE_COUNT} — ${esc(t().stages[stage])}</span>
     <span class="meta">${Math.round((stage+1)/STAGE_COUNT*100)}%</span></div>
     <div class="stageTrack"><i style="width:${(stage+1)/STAGE_COUNT*100}%"></i></div>
     <div class="stageDots">${Array.from({length:STAGE_COUNT},(_,i)=>
       `<button type="button" class="stageDot ${i===stage?"on":i<stage?"doneStage":""}" data-stage="${i}" aria-label="${t().stage} ${i+1}: ${esc(t().stages[i])}" ${i===stage?'aria-current="step"':""}>${i+1}</button>`).join("")}</div>
   </div>
   ${stageHTML}
   <div class="stageNav">
     ${stage>0?`<button class="ghostBtn" id="stagePrevBtn">${ar?"→":"←"} ${t().stagePrev}</button>`:"<span></span>"}
     ${stage<STAGE_COUNT-1
       ?`<button class="primaryBtn" id="stageNextBtn">${t().stageNext} ${ar?"←":"→"}</button>`
       :`<button class="primaryBtn" id="doneBtn">${state.done[l.id]?t().done:t().markDone} ${ar?"←":"→"}</button>`}
   </div>
   <div class="lessonNav">
     ${prev?`<button class="ghostBtn" id="prevBtn">${ar?"→":"←"} ${t().prev}</button>`:"<span></span>"}
     ${next?`<button class="ghostBtn" id="nextBtn">${t().next} ${ar?"←":"→"}</button>`:"<span></span>"}
   </div>`;
  document.querySelectorAll("[data-stage]").forEach(b=>b.onclick=()=>{
    stageState.index=+b.dataset.stage;openLesson(id);});
  const sp=document.getElementById("stagePrevBtn"),sn=document.getElementById("stageNextBtn");
  if(sp)sp.onclick=()=>{stageState.index=stage-1;openLesson(id);};
  if(sn)sn.onclick=()=>{stageState.index=stage+1;openLesson(id);};
  document.querySelectorAll("[data-choice]").forEach(b=>b.onclick=()=>{
    state.answers[b.dataset.choice]=+b.dataset.i;saveState();openLesson(id,true);});
  document.querySelectorAll("[data-show]").forEach(b=>b.onclick=()=>{
    const key=b.dataset.show,box=document.getElementById("show-"+key);if(!box)return;
    if(key.endsWith("-task")){state.answers[key]=l.task.answer;saveState();
      box.innerHTML=`<div class="feedback">${t().model}${esc(l.task.model||l.task.feedback||"")}</div>`;
      if(l.task.kind==="choice")openLesson(id,true);}
    else{state.answers[key]=l.quiz.answer;saveState();openLesson(id,true);}});
  const cw=document.getElementById("checkWrite");
  if(cw)cw.onclick=()=>{const v=document.getElementById("write-"+l.id).value.trim();
    state.answers[l.id+"-write"]=v;saveState();
    document.getElementById("writeFb").innerHTML=`<div class="feedback">${v.length>=15?esc(l.task.feedback||""):esc(ar?"اكتب جملة كاملة على الأقل ثم قارنها بالإجابة النموذجية.":"Write at least one full sentence, then compare with the model answer.")}</div>`;};
  const db=document.getElementById("doneBtn");
  if(db)db.onclick=()=>{
    state.done[l.id]=true;saveState();
    if(next)openLesson(next.id);else renderHome();};
  const pb=document.getElementById("prevBtn"),nb=document.getElementById("nextBtn");
  if(pb)pb.onclick=()=>openLesson(prev.id); if(nb)nb.onclick=()=>openLesson(next.id);
  bindLabs(l.id);
  renderSidebar();window.scrollTo(0,y);
}
/* ---------- بحث وأزرار ---------- */
document.getElementById("brandBtn").onclick=renderHome;
const sideBtn=document.getElementById("sideBtn");
if(sideBtn)sideBtn.onclick=()=>{const sb=document.getElementById("sidebar"),lay=document.getElementById("layout");
  const open=sb.hidden;sb.hidden=!open;lay.classList.toggle("sideClosed",!open);
  sideBtn.setAttribute("aria-expanded",String(open));};
document.getElementById("langBtn").onclick=()=>{prefs.lang=prefs.lang==="ar"?"en":"ar";savePrefs();applyPrefs();
  view.kind==="lesson"?openLesson(view.id):renderHome();};
document.getElementById("themeBtn").onclick=()=>{prefs.theme=prefs.theme==="light"?"dark":"light";savePrefs();applyPrefs();};
document.getElementById("search").addEventListener("input",e=>{
  const q=e.target.value.trim().toLowerCase();if(!q)return renderHome();
  const hits=allLessons().filter(l=>(l.title+" "+l.enTitle+" "+(l.goal||"")).toLowerCase().includes(q));
  document.getElementById("main").innerHTML=hits.length
    ?hits.map(l=>`<p><button class="opt" data-lesson="${l.id}">${esc(prefs.lang==="ar"?l.title:l.enTitle)} <span class="meta">· ${esc(prefs.lang==="ar"?l.course.title:l.course.en)}</span></button></p>`).join("")
    :`<p>${t().noResults}</p>`;
  document.querySelectorAll("[data-lesson]").forEach(b=>b.onclick=()=>openLesson(b.dataset.lesson));
});
applyPrefs();
const _q=new URLSearchParams(location.search).get("lesson");
if(_q&&findLesson(_q))openLesson(_q);else renderHome();
