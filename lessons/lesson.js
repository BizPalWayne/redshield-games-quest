/* Shared logic for Redshield Games lesson pages.
   Each page sets window.LESSON = {id:"m1", quiz:[{q, options:[...], answer:index, why}]} before loading this file. */
(() => {
const API = "https://script.google.com/macros/s/AKfycbwnQ_oDhQWAZiyekYjAaOjwZC3YlaR7Zk1zaGaKpgKhHcyvFCpFrZBWD5uwq8UCX0YrQA/exec";
const L = window.LESSON || {id:"m0", quiz:[]};
const KEY = "redshield-lesson-local";
let local = {who:null, read:{}};
try{ Object.assign(local, JSON.parse(localStorage.getItem(KEY)) || {}); }catch(e){}
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(local)); }catch(e){} };
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
let players = null;

/* ---- who is learning ---- */
function renderWho(){
  $$(".who button").forEach(b => b.classList.toggle("on", b.dataset.who === local.who));
  renderReads(); renderStatus();
}
$$(".who button").forEach(b => b.onclick = () => { local.who = b.dataset.who; save(); renderWho(); });

/* ---- read ticks (saved on this device) ---- */
const readKey = () => `${local.who||"anon"}:${L.id}`;
function renderReads(){
  const done = local.read[readKey()] || [];
  const cards = $$(".card[data-c]");
  cards.forEach(c => {
    let b = c.querySelector(".readbtn");
    if(!b){ b = document.createElement("button"); b.className = "readbtn"; c.appendChild(b);
      b.onclick = () => {
        if(!local.who){ b.textContent = "👆 Pick Ian or Nick at the top first"; return; }
        const arr = local.read[readKey()] || []; const k = c.dataset.c, i = arr.indexOf(k);
        i >= 0 ? arr.splice(i,1) : arr.push(k); local.read[readKey()] = arr; save(); renderReads();
      };
    }
    const on = done.includes(c.dataset.c);
    b.classList.toggle("on", on); b.textContent = on ? "✓ Got it" : "I've read this";
  });
  const pct = cards.length ? Math.round(done.filter(k => cards.some(c => c.dataset.c === k)).length / cards.length * 100) : 0;
  const bar = $("#readBar i"); if(bar) bar.style.width = pct + "%";
  const lab = $("#readPct"); if(lab) lab.textContent = pct + "% of the ideas read";
}

/* ---- quiz ---- */
const answers = {};
function renderQuiz(){
  const box = $("#quiz"); if(!box) return;
  box.innerHTML = L.quiz.map((q,i) => `<div class="q" data-i="${i}"><p>${i+1}. ${q.q}</p>
    ${q.options.map((o,j) => `<button class="opt" data-j="${j}">${o}</button>`).join("")}
    <div class="why">${q.why}</div></div>`).join("");
  $$("#quiz .q").forEach(qd => {
    const i = +qd.dataset.i, q = L.quiz[i];
    qd.querySelectorAll(".opt").forEach(btn => btn.onclick = () => {
      const j = +btn.dataset.j; answers[i] = j;
      qd.querySelectorAll(".opt").forEach(o => { o.disabled = true; const k = +o.dataset.j;
        if(k === q.answer) o.classList.add("right"); else if(k === j) o.classList.add("wrong"); });
      qd.querySelector(".why").classList.add("show");
      updateScore();
    });
  });
}
function updateScore(){
  const n = Object.keys(answers).length, right = Object.entries(answers).filter(([i,j]) => L.quiz[i].answer === j).length;
  $("#score").textContent = n ? `${right} of ${L.quiz.length} right so far` : "";
  $("#submit").disabled = n < L.quiz.length;
}

/* ---- submit ---- */
async function submit(){
  const msg = $("#msg");
  if(!local.who){ msg.className = "msg bad"; msg.textContent = "Pick who's learning first (top right)."; return; }
  const right = Object.entries(answers).filter(([i,j]) => L.quiz[i].answer === j).length;
  const question = ($("#coachQ") || {}).value || "";
  $("#submit").disabled = true; msg.className = "msg"; msg.textContent = "Saving…";
  try{
    const r = await fetch(API, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"},
      body: JSON.stringify({action:"lesson", player:local.who, module:L.id, score:right, of:L.quiz.length, question:question.slice(0,300)})});
    const d = await r.json(); if(!d.ok) throw new Error(d.error || "save");
    msg.className = "msg ok"; msg.textContent = `🎉 Saved! ${right}/${L.quiz.length}. Your Coach can see you're ready for Wednesday.`;
    confetti(); await loadStatus();
  }catch(e){
    msg.className = "msg bad"; msg.textContent = "Couldn't save. Check the internet and try again, or tell your Coach your score.";
    $("#submit").disabled = false;
  }
}

/* ---- status from the progress sheet ---- */
async function loadStatus(){
  try{ const r = await fetch(API + "?t=" + Date.now()); const d = await r.json(); if(d.ok) players = d.players; }catch(e){}
  renderStatus();
}
function renderStatus(){
  const el = $("#status"); if(!el) return;
  if(!players){ el.textContent = ""; return; }
  el.innerHTML = ["ian","nick"].map(k => {
    const p = players[k]; const s = p && p.lessons && p.lessons[L.id];
    const name = k === "ian" ? "Ian" : "Nick";
    return s ? `${name}: <b>✓ pre-work done</b> (${s.score}/${s.of})` : `${name}: not yet`;
  }).join(" · ");
}

/* ---- tiny confetti ---- */
function confetti(){
  const cv = document.createElement("canvas"); cv.id = "confetti"; document.body.appendChild(cv);
  const cx = cv.getContext("2d"); cv.width = innerWidth; cv.height = innerHeight;
  const cols = ["#ffd23f","#ff9f1c","#3ddc97","#4d9de0","#e84393","#7b61ff"];
  let bits = Array.from({length:160}, (_,i) => ({x:innerWidth/2, y:innerHeight/2, vx:(Math.random()-.5)*16, vy:-Math.random()*15-3, s:Math.random()*7+4, c:cols[i%6], r:Math.random()*6, life:150}));
  (function f(){ cx.clearRect(0,0,cv.width,cv.height);
    bits.forEach(b => { b.vy += .35; b.x += b.vx; b.y += b.vy; b.r += .1; b.life--; cx.save(); cx.translate(b.x,b.y); cx.rotate(b.r); cx.fillStyle = b.c; cx.fillRect(-b.s/2,-b.s/4,b.s,b.s/2); cx.restore(); });
    bits = bits.filter(b => b.life > 0); bits.length ? requestAnimationFrame(f) : cv.remove(); })();
}

const sb = $("#submit"); if(sb) sb.onclick = submit;
renderQuiz(); renderWho(); updateScore && $("#submit") && updateScore(); loadStatus();
})();
