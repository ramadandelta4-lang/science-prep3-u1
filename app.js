/* ============ storage ============ */
const STORE_KEY = "sci3u1-v1";
function loadState(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return {lessons:{}};
    const s = JSON.parse(raw);
    if(!s.lessons) s.lessons = {};
    return s;
  }catch(e){ return {lessons:{}}; }
}
function saveState(){
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(state)); }catch(e){}
}
let state = loadState();

function lessonState(id){
  if(!state.lessons[id]) state.lessons[id] = {answers:{}, done:false, stars:0, score:0, total:0};
  return state.lessons[id];
}

/* ============ helpers ============ */
const app = document.getElementById("app");
const TOTAL = () => CONTENT.lessons.reduce((n,l)=>n+l.exercises.length,0);
function answeredCount(id){
  const ls = state.lessons[id];
  if(!ls) return 0;
  return Object.keys(ls.answers||{}).length;
}
function overallAnswered(){
  return CONTENT.lessons.reduce((n,l)=>n+answeredCount(l.id),0);
}
function esc(s){ return s; }

/* ============ home ============ */
function renderHome(){
  const total = TOTAL();
  const answered = overallAnswered();
  const pct = total ? Math.round(answered/total*100) : 0;
  let stars = 0;
  CONTENT.lessons.forEach(l=>{ stars += (state.lessons[l.id]?.stars||0); });
  const cards = CONTENT.lessons.map(l=>{
    const ls = state.lessons[l.id] || {};
    const n = l.exercises.length;
    const a = answeredCount(l.id);
    const p = n ? Math.round(a/n*100) : 0;
    const st = ls.stars ? "★".repeat(ls.stars) + "☆".repeat(3-ls.stars) : "☆☆☆";
    const label = ls.done ? `تم · ${ls.score}/${ls.total}` : (a ? `أكملت ${a} من ${n}` : `${n} سؤالًا`);
    return `
      <div class="lesson-card" data-lesson="${l.id}">
        <div class="num">${l.id}</div>
        <div class="info">
          <h3>${l.title}</h3>
          <div class="meta">${label}</div>
          <div class="bar"><i style="width:${p}%"></i></div>
        </div>
        <div class="stars">${st}</div>
      </div>`;
  }).join("");

  app.innerHTML = `
    <div class="topbar">
      <div class="tb-title">${CONTENT.subject}<span class="tb-sub">${CONTENT.term}</span></div>
    </div>
    <div class="hero">
      <div class="kicker">${CONTENT.unit}</div>
      <h1>${CONTENT.title}</h1>
      <p>ثلاثة دروس: شرح مبسّط، أمثلة محلولة خطوة بخطوة، وتمارين تصحّح نفسها وتشرح سبب الخطأ.</p>
      <div class="pill-row">
        <span class="pill">تقدّمك: ${pct}%</span>
        <span class="pill">نجومك: ${stars} من ${CONTENT.lessons.length*3}</span>
        <span class="pill">يعمل بدون إنترنت</span>
      </div>
    </div>
    <div class="sec-title">الدروس</div>
    ${cards}
    <div class="footer">
      المحتوى مبني على كتاب العلوم الرسمي — الصف الثالث الإعدادي، الترم الأول ٢٠٢٦/٢٠٢٧.<br>
      تقدّمك محفوظ على هذا الجهاز فقط.
      <div style="margin-top:10px"><button class="btn-ghost" id="resetAll" style="color:var(--navy);border-color:var(--line);background:#fff">تصفير التقدّم</button></div>
    </div>`;

  app.querySelectorAll(".lesson-card").forEach(el=>{
    el.addEventListener("click", ()=>{ location.hash = "#/lesson/"+el.dataset.lesson; });
  });
  const r = document.getElementById("resetAll");
  if(r) r.addEventListener("click", ()=>{
    if(confirm("هل تريد تصفير كل التقدّم والنجوم؟")){
      state = {lessons:{}}; saveState(); renderHome(); toast("تم تصفير التقدّم");
    }
  });
}

/* ============ lesson ============ */
let currentLesson = null;

function renderLesson(id){
  const l = CONTENT.lessons.find(x=>x.id===id);
  if(!l){ location.hash = "#/"; return; }
  currentLesson = l;
  const ls = lessonState(id);
  const n = l.exercises.length;

  const objectives = `<div class="section">
      <h3><span class="n">✓</span> أهداف الدرس</h3>
      <ul class="obj-list">${l.objectives.map(o=>`<li>${o}</li>`).join("")}</ul>
    </div>`;

  const sections = l.sections.map((s,i)=>`
    <div class="section">
      <h3><span class="n">${i+1}</span> ${s.title}</h3>
      ${s.html}
    </div>`).join("");

  const examples = l.examples.map((ex,i)=>`
    <div class="example" data-ex="${i}">
      <div class="ex-h">${ex.title}</div>
      <div class="q">${ex.q}</div>
      <ol class="steps">${ex.steps.map((st,j)=>`<li class="step" data-step="${j}"><span class="sn">خطوة ${j+1}</span>${st}</li>`).join("")}</ol>
      <button class="nextbtn" data-next="${i}">الخطوة التالية</button>
      <div class="ex-note">${ex.note}</div>
    </div>`).join("");

  const exercises = l.exercises.map((ex,i)=>{
    const saved = ls.answers[i];
    if(ex.type==="mcq"){
      const opts = ex.options.map((o,j)=>{
        let cls="opt";
        if(saved){
          if(o.ok) cls+=" correct";
          else if(saved.choice===j) cls+=" wrong";
          else cls+=" dim";
        }
        return `<button class="${cls}" data-q="${i}" data-o="${j}" ${saved?"disabled":""}>
          <span class="mark">${"أبجد"[j]||j+1}</span><span>${o.t}</span></button>`;
      }).join("");
      let fb = "";
      if(saved){
        const chosen = ex.options[saved.choice];
        if(saved.ok){
          fb = `<div class="feedback ok show"><span class="fb-h">إجابة صحيحة ✓</span>${chosen.why}</div>`;
        }else{
          const right = ex.options.find(o=>o.ok);
          fb = `<div class="feedback no show"><span class="fb-h">إجابة غير صحيحة ✗</span>السبب: ${chosen.why}<br><b>الإجابة الصحيحة:</b> ${right.t} — ${right.why}</div>`;
        }
      }
      return `<div class="q-card" id="q-${i}">
        <div class="q-head"><div class="q-num">${i+1}</div><div class="q-text">${ex.q}</div></div>
        ${opts}${fb}
      </div>`;
    }
    // short answer
    let fb = "";
    let val = saved && saved.text ? saved.text.replace(/"/g,"&quot;") : "";
    if(saved){
      fb = saved.ok
        ? `<div class="feedback ok show"><span class="fb-h">إجابة صحيحة ✓</span>${ex.answer}</div>`
        : `<div class="feedback no show"><span class="fb-h">إجابة غير مكتملة ✗</span><b>الإجابة النموذجية:</b> ${ex.answer}</div>`;
    }
    return `<div class="q-card" id="q-${i}">
      <div class="q-head"><div class="q-num">${i+1}</div><div class="q-text">${ex.q}</div></div>
      <textarea data-sa="${i}" placeholder="اكتب إجابتك هنا…" ${saved?"disabled":""}>${val}</textarea>
      ${saved?"":`<button class="checkbtn" data-check="${i}">تحقّق من الإجابة</button>
      <button class="checkbtn" data-hint="${i}" style="background:#eef2fb;color:var(--navy);margin-inline-start:6px">تلميح</button>`}
      <div class="hintbox" id="hint-${i}" style="display:none"></div>
      ${fb}
    </div>`;
  }).join("");

  const answered = answeredCount(id);
  const pct = n ? Math.round(answered/n*100) : 0;

  app.innerHTML = `
    <div class="topbar">
      <button class="iconbtn" id="backBtn">→ رجوع</button>
      <div class="tb-title">الدرس ${id}: ${l.short}<span class="tb-sub">${l.pages}</span></div>
    </div>
    <div class="progress-wrap"><i id="pbar" style="width:${pct}%"></i></div>
    <div class="meta" id="pmeta" style="font-family:var(--sans);font-size:.76rem;color:var(--muted);margin:6px 4px 12px">${answered} من ${n} سؤالًا</div>
    ${objectives}
    ${sections}
    <div class="sec-title">أمثلة محلولة</div>
    ${examples}
    <div class="sec-title">تمارين الدرس</div>
    ${exercises}
    <div id="resultBox"></div>
    <div class="footer">${CONTENT.unit} — ${CONTENT.title}<br>${l.pages}</div>`;

  document.getElementById("backBtn").addEventListener("click", ()=>{ location.hash="#/"; });

  // steps
  app.querySelectorAll(".nextbtn").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const exIdx = +btn.dataset.next;
      const box = app.querySelector(`.example[data-ex="${exIdx}"]`);
      const steps = box.querySelectorAll(".step");
      const hidden = [...steps].filter(s=>!s.classList.contains("show"));
      if(hidden.length){
        hidden[0].classList.add("show");
        if(hidden.length===1){
          btn.textContent = "تم عرض الحل كاملًا";
          btn.classList.add("done");
          box.querySelector(".ex-note").classList.add("show");
        }else{
          btn.textContent = "الخطوة التالية";
        }
      }
    });
  });

  // mcq
  app.querySelectorAll(".opt").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const qi = +btn.dataset.q, oi = +btn.dataset.o;
      const ex = l.exercises[qi];
      const st = lessonState(id);
      if(st.answers[qi]) return;
      const ok = !!ex.options[oi].ok;
      st.answers[qi] = {choice:oi, ok};
      saveState();
      renderLesson(id);
      updateResult(id);
      const q = document.getElementById("q-"+qi);
      if(q) q.scrollIntoView({block:"center", behavior:"smooth"});
    });
  });

  // short answers
  app.querySelectorAll("[data-check]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const qi = +btn.dataset.check;
      const ta = app.querySelector(`textarea[data-sa="${qi}"]`);
      const text = (ta.value||"").trim();
      if(text.length < 3){ toast("اكتب إجابتك أولًا"); return; }
      const ex = l.exercises[qi];
      const ok = matches(text, ex.accept);
      const st = lessonState(id);
      st.answers[qi] = {text, ok};
      saveState();
      renderLesson(id);
      updateResult(id);
      const q = document.getElementById("q-"+qi);
      if(q) q.scrollIntoView({block:"center", behavior:"smooth"});
    });
  });

  // hints
  app.querySelectorAll("[data-hint]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const qi = +btn.dataset.hint;
      const ex = l.exercises[qi];
      const box = document.getElementById("hint-"+qi);
      box.innerHTML = `<div class="feedback show" style="background:#fdf7e6;border:1px solid #ecd9a4"><span class="fb-h" style="color:#8a6d0b">تلميح</span>${ex.hint}</div>`;
      box.style.display = "block";
    });
  });

  updateResult(id);
}

function updateResult(id){
  const l = CONTENT.lessons.find(x=>x.id===id);
  const ls = lessonState(id);
  const n = l.exercises.length;
  const answered = answeredCount(id);
  const pct = n ? Math.round(answered/n*100) : 0;
  const bar = document.getElementById("pbar");
  if(bar) bar.style.width = pct+"%";
  const meta = document.getElementById("pmeta");
  if(meta) meta.textContent = `${answered} من ${n} سؤالًا`;
  const box = document.getElementById("resultBox");
  if(!box) return;
  if(answered < n){ box.innerHTML = ""; return; }
  let score = 0;
  l.exercises.forEach((ex,i)=>{ if(ls.answers[i] && ls.answers[i].ok) score++; });
  const ratio = score/n;
  let stars = 1;
  if(ratio >= 0.85) stars = 3; else if(ratio >= 0.6) stars = 2;
  const prev = ls.stars||0;
  ls.score = score; ls.total = n; ls.stars = Math.max(prev, stars); ls.done = true;
  saveState();
  const msg = stars===3 ? "ممتاز! أنت جاهز للامتحان." : stars===2 ? "جيد جدًا، راجع الأسئلة التي أخطأت فيها." : "تحتاج مراجعة، اقرأ الشرح ثم أعد المحاولة.";
  box.innerHTML = `<div class="result">
      <h3>نتيجة الدرس ${id}</h3>
      <div class="big-stars">${"★".repeat(stars)}${"☆".repeat(3-stars)}</div>
      <div class="score">${score} <small>من ${n}</small></div>
      <p>${msg}</p>
      <div class="acts">
        <button class="btn-gold" id="retryBtn">إعادة المحاولة</button>
        <button class="btn-ghost" id="homeBtn">قائمة الدروس</button>
        ${id < CONTENT.lessons.length ? `<button class="btn-ghost" id="nextLesson">الدرس التالي ←</button>`:""}
      </div>
    </div>`;
  const r = document.getElementById("retryBtn");
  if(r) r.addEventListener("click", ()=>{
    const st = lessonState(id);
    st.answers = {}; st.done = false; st.score = 0; saveState();
    renderLesson(id);
    window.scrollTo({top:0, behavior:"smooth"});
  });
  const h = document.getElementById("homeBtn");
  if(h) h.addEventListener("click", ()=>{ location.hash="#/"; });
  const nx = document.getElementById("nextLesson");
  if(nx) nx.addEventListener("click", ()=>{ location.hash="#/lesson/"+(id+1); });
}

/* ============ answer matching ============ */
function norm(s){
  return (s||"")
    .replace(/[\u064B-\u0652\u0670\u0640]/g,"")
    .replace(/[أإآٱ]/g,"ا")
    .replace(/ى/g,"ي")
    .replace(/ة/g,"ه")
    .replace(/ؤ/g,"و")
    .replace(/ئ/g,"ي")
    .replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\u0621-\u064Aa-zA-Z0-9\s]/g," ")
    .replace(/\s+/g," ")
    .trim();
}
function matches(text, accepts){
  const t = norm(text);
  if(!t) return false;
  return accepts.some(a=>{
    const na = norm(a);
    if(!na) return false;
    if(t.includes(na) || na.includes(t)) return true;
    // token overlap >= 70%
    const at = na.split(" ").filter(w=>w.length>2);
    if(!at.length) return false;
    const tt = new Set(t.split(" "));
    const hit = at.filter(w=>tt.has(w)).length;
    return hit/at.length >= 0.7;
  });
}

/* ============ toast ============ */
let toastTimer=null;
function toast(msg){
  let el = document.querySelector(".toast");
  if(!el){ el = document.createElement("div"); el.className="toast"; document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>el.classList.remove("show"), 1800);
}

/* ============ router ============ */
function route(){
  const h = location.hash || "#/";
  const m = h.match(/^#\/lesson\/(\d+)$/);
  if(m){ renderLesson(+m[1]); window.scrollTo(0,0); }
  else { renderHome(); window.scrollTo(0,0); }
}
window.addEventListener("hashchange", route);
route();

/* ============ service worker ============ */
if("serviceWorker" in navigator){
  window.addEventListener("load", ()=>{
    navigator.serviceWorker.register("sw.js").catch(()=>{});
  });
}
