import "./cloudMissions.css";
import { CABLES, CATEGORIES, FILES, validateResponse } from "./cloudLogic.js";

const INFO = {
  network: ["Network Center", "Repair network links", "Drag a source cable to the matching destination port. You can also select both ports."],
  database: ["Database Room", "Restore database access", "Watch the five flashing signals, then repeat their exact order."],
  security: ["Security Room", "Verify access code", "Memorize the fictional four-digit code, then enter it using the keypad."],
  storage: ["Storage Room", "Organize S3 files", "Select each file and route it to the correct storage category."]
};

export function createCloudMission({ container, challenge, onSubmit, onCancel }) {
  const { missionId, challengeId } = challenge;
  const info = INFO[missionId];
  if (!info) throw new Error("Unknown mission");
  const wrap = document.createElement("div");
  wrap.className = "cloud-task-overlay";
  wrap.innerHTML = '<section class="cloud-task-panel" role="dialog" aria-modal="true" aria-label="Cloud mission"><header><div><small></small><h2></h2></div><button class="cloud-close" type="button" aria-label="Cancel mission">×</button></header><p class="cloud-task-help"></p><div class="cloud-task-progress"><span></span></div><div class="cloud-task-stage"></div><footer><p class="cloud-task-status" role="status" aria-live="polite"></p><button class="cloud-cancel" type="button">Cancel</button></footer></section>';
  const $ = q => wrap.querySelector(q);
  const stage = $(".cloud-task-stage");
  const status = $(".cloud-task-status");
  $("small").textContent = "CLOUD STATION 01 / " + info[0].toUpperCase();
  $("h2").textContent = info[1];
  $(".cloud-task-help").textContent = info[2];
  container.append(wrap);
  const timers = new Set();
  const cleanup = [];
  let dead = false, done = false, submitting = false;
  const later = (fn, ms) => {
    const t = setTimeout(() => { timers.delete(t); if (!dead) fn(); }, ms);
    timers.add(t);
    return t;
  };
  const clearTimers = () => { for (const t of timers) clearTimeout(t); timers.clear(); };
  const progress = (n, total) => { $(".cloud-task-progress span").style.width = (100 * n / total) + "%"; };
  const button = (label, handler, parent = stage) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.onclick = handler;
    parent.append(b);
    return b;
  };
  const box = (className, parent = stage) => {
    const d = document.createElement("div");
    d.className = className;
    parent.append(d);
    return d;
  };
  function finish(answer) {
    if (dead || done || submitting) return;
    const response = { missionId, challengeId, answer };
    if (!validateResponse(challenge, response)) {
      status.textContent = "Incorrect response. Try again.";
      return;
    }
    submitting = true;
    Promise.resolve().then(() => onSubmit(response)).then(result => {
      if (dead) return;
      submitting = false;
      if (!result?.success) {
        status.textContent = result?.message || "Validation failed. Try again.";
        return;
      }
      done = true;
      clearTimers();
      stage.replaceChildren();
      const success = box("cloud-task-success");
      success.textContent = "✓  MISSION COMPLETE";
      status.textContent = "Cloud service restored.";
      progress(1, 1);
      $(".cloud-cancel").disabled = true;
      $(".cloud-close").disabled = true;
      later(destroy, 1000);
    }).catch(() => { if (!dead) { submitting = false; status.textContent = "Unable to validate. Close and retry."; } });
  }

  function network() {
    const pairs = [];
    let selected = null, pointerId = null, pointer = null, moved = false, suppressClickUntil = 0;
    const board = box("cloud-wire-board");
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("aria-hidden","true");
    svg.classList.add("cloud-wire-lines");
    board.append(svg);
    const left = box("cloud-wire-bank cloud-wire-left",board);
    const right = box("cloud-wire-bank cloud-wire-right",board);
    const leftBtns = new Map(), rightBtns = new Map();
    const heading = (parent,txt) => { const el = box("cloud-wire-heading",parent); el.textContent = txt; };
    heading(left,"SOURCE"); heading(right,"DESTINATION");
    const terminal = (id, side, parent) => {
      const c = CABLES.find(x => x.id === id);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cloud-wire-terminal";
      b.dataset.cableId = id;
      b.dataset.cableSide = side;
      b.style.setProperty("--wire-color", c.color);
      b.setAttribute("aria-label", side + " " + c.name + " " + c.symbol);
      const badge = document.createElement("span"); badge.textContent = c.symbol; badge.className = "cloud-wire-symbol";
      const label = document.createElement("span"); label.textContent = c.name; label.className = "cloud-wire-name";
      const socket = document.createElement("span"); socket.className = "cloud-wire-socket"; socket.setAttribute("aria-hidden","true");
      b.append(badge,label,socket); parent.append(b);
      return b;
    };
    function anchor(b) {
      const r = b.querySelector(".cloud-wire-socket").getBoundingClientRect(), bounds = board.getBoundingClientRect();
      return {x:r.left + r.width/2 - bounds.left, y:r.top + r.height/2 - bounds.top};
    }
    function path(a,b,color,temporary=false) {
      const line = document.createElementNS(ns,"path");
      const curve = Math.max(22,Math.abs(b.x-a.x)*0.48);
      line.setAttribute("d", "M "+a.x+" "+a.y+" C "+(a.x+curve)+" "+a.y+" "+(b.x-curve)+" "+b.y+" "+b.x+" "+b.y);
      line.setAttribute("stroke",color);
      line.setAttribute("stroke-width","7");
      line.setAttribute("stroke-linecap","round");
      line.setAttribute("fill","none");
      if (temporary) line.setAttribute("opacity","0.85");
      svg.append(line);
    }
    function draw() {
      if (dead || !board.isConnected) return;
      svg.replaceChildren();
      const bounds = board.getBoundingClientRect();
      svg.setAttribute("viewBox","0 0 "+bounds.width+" "+bounds.height);
      for (const [id,dest] of pairs) path(anchor(leftBtns.get(id)),anchor(rightBtns.get(dest)),CABLES.find(c=>c.id===id).color);
      if (pointer && selected && leftBtns.has(selected)) {
        path(anchor(leftBtns.get(selected)),{x:pointer.x-bounds.left,y:pointer.y-bounds.top},CABLES.find(c=>c.id===selected).color,true);
      }
    }
    function render() {
      for (const [id,b] of leftBtns) {
        const linked = pairs.some(p=>p[0]===id);
        b.disabled = linked;
        b.classList.toggle("linked",linked);
        b.classList.toggle("selected",selected===id);
        b.setAttribute("aria-pressed",String(selected===id));
      }
      for (const [id,b] of rightBtns) {
        const linked = pairs.some(p=>p[1]===id);
        b.disabled = linked;
        b.classList.toggle("linked",linked);
      }
      progress(pairs.length,4); draw();
    }
    function choose(id) {
      if (done || submitting || pairs.some(p=>p[0]===id)) return;
      selected=id; status.textContent="Connect to the matching destination."; render();
    }
    function connect(id) {
      if (done || submitting || pairs.some(p=>p[1]===id)) return;
      if (!selected) { status.textContent="Select or drag a source cable first."; return; }
      if (selected!==id) { status.textContent="Wrong port — match the color and symbol."; render(); return; }
      pairs.push([selected,id]); selected=null; pointer=null;
      status.textContent=pairs.length+" of 4 links connected.";
      render();
      if (pairs.length===4) finish([...pairs]);
    }
    let origin = null;
    for (const id of challenge.left) {
      const b=terminal(id,"source",left); leftBtns.set(id,b);
      b.onclick=()=>{if(Date.now()>suppressClickUntil) choose(id)};
      b.addEventListener("pointerdown",e=>{
        if (e.button!==0 || pointerId!==null || b.disabled) return;
        choose(id); pointerId=e.pointerId;
        origin={x:e.clientX,y:e.clientY}; pointer=origin; moved=false;
        e.preventDefault(); b.focus(); draw();
      });
    }
    for (const id of challenge.right) {
      const b=terminal(id,"destination",right); rightBtns.set(id,b);
      b.onclick=()=>{if(Date.now()>suppressClickUntil) connect(id)};
    }
    const move=e=>{
      if(e.pointerId!==pointerId) return;
      pointer={x:e.clientX,y:e.clientY};
      if(Math.hypot(pointer.x-origin.x,pointer.y-origin.y)>5) moved=true;
      draw();
    };
    const end=e=>{
      if(e.pointerId!==pointerId) return;
      const target=document.elementFromPoint(e.clientX,e.clientY)?.closest(".cloud-wire-terminal[data-cable-side=destination]");
      pointerId=null; pointer=null;
      if(moved) suppressClickUntil=Date.now()+350;
      if(target && board.contains(target) && !target.disabled) connect(target.dataset.cableId);
      draw();
    };
    const abort=e=>{if(e.pointerId===pointerId){pointerId=null;pointer=null;draw();}};
    document.addEventListener("pointermove",move);
    document.addEventListener("pointerup",end);
    document.addEventListener("pointercancel",abort);
    const ro=new ResizeObserver(draw); ro.observe(board);
    cleanup.push(()=>{
      ro.disconnect();
      document.removeEventListener("pointermove",move);
      document.removeEventListener("pointerup",end);
      document.removeEventListener("pointercancel",abort);
    });
    status.textContent="Drag each source cable to the matching destination, or select both ports.";
    render();
  }

  function database() {
    const labels = ["▲", "●", "◆", "■"];
    let answer = [], watching = false;
    const grid = box("cloud-grid two");
    const pads = labels.map((l,i) => button(l, () => {
      if (watching || done || submitting) return;
      answer.push(i); progress(answer.length, 5);
      if (i !== challenge.sequence[answer.length - 1]) {
        status.textContent = "Sequence incorrect. Watch again.";
        show(); return;
      }
      status.textContent = answer.length + " of 5 signals confirmed.";
      if (answer.length === 5) finish([...answer]);
    }, grid));
    pads.forEach((b,i) => { b.classList.add("cloud-pad"); b.style.setProperty("--cable", CABLES[i].color); b.setAttribute("aria-label", "Signal " + labels[i]); });
    const replay = button("Replay sequence", () => show());
    function show() {
      clearTimers(); answer = []; progress(0,5); watching = true;
      replay.disabled = true; pads.forEach(b => { b.disabled = true; b.classList.remove("flash"); });
      status.textContent = "Watch the sequence.";
      challenge.sequence.forEach((value,i) => {
        later(() => pads[value].classList.add("flash"), 400 + i * 700);
        later(() => pads[value].classList.remove("flash"), 880 + i * 700);
      });
      later(() => {
        watching = false; pads.forEach(b => b.disabled = false); replay.disabled = false;
        status.textContent = "Repeat the sequence.";
      }, 400 + challenge.sequence.length * 700);
    }
    show();
  }
  function security() {
    let digits = "", watching = false;
    const display = box("cloud-code");
    const keypad = box("cloud-grid three");
    const keys = Array.from({length:10}, (_,i) => button(String(i), () => {
      if (watching || digits.length >= 4 || submitting) return;
      digits += String(i); render();
    }, keypad));
    const erase = button("⌫", () => { digits = digits.slice(0,-1); render(); }, keypad);
    erase.setAttribute("aria-label", "Delete digit");
    const submit = button("Verify", () => {
      if (digits.length !== 4) return;
      if (digits !== challenge.code) { show(); status.textContent = "Incorrect. Memorize the code again."; return; }
      finish(digits);
    }, keypad);
    const replay = button("Show code again", () => show());
    function render() {
      display.textContent = watching ? challenge.code : digits.padEnd(4, "–");
      progress(digits.length,4);
      keys.forEach(b => b.disabled = watching || digits.length >= 4);
      erase.disabled = watching || !digits.length;
      submit.disabled = watching || digits.length !== 4;
      replay.disabled = watching;
    }
    function show() {
      clearTimers(); digits = ""; watching = true; status.textContent = "Memorize the temporary code."; render();
      later(() => { watching = false; status.textContent = "Enter your code."; render(); }, 2600);
    }
    show();
  }
  function storage() {
    const answers = [];
    let selected = null;
    const layout = box("cloud-grid two");
    const files = box("cloud-stack",layout);
    const cats = box("cloud-stack",layout);
    const fileBtns = new Map();
    for (const f of challenge.files) fileBtns.set(f.id, button(f.name, () => {
      selected = f.id;
      for (const [id,b] of fileBtns) b.classList.toggle("selected", id === selected);
      status.textContent = "Choose a destination for " + f.name;
    }, files));
    CATEGORIES.forEach(category => button(category, () => {
      if (!selected) { status.textContent = "Select a file first."; return; }
      if (!FILES.some(f => f.id === selected && f.category === category)) {
        status.textContent = "Incorrect file category. Try again."; return;
      }
      answers.push([selected,category]);
      const b = fileBtns.get(selected); b.disabled = true; b.classList.remove("selected"); b.textContent += " ✓";
      selected = null; progress(answers.length,6);
      status.textContent = answers.length + " of 6 files sorted.";
      if (answers.length === 6) finish([...answers]);
    }, cats));
    status.textContent = "0 of 6 files sorted.";
  }
  function cancel() {
    if (done || dead) return;
    destroy(); onCancel?.();
  }
  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancel(); }
    if (e.key === "Tab") {
      const enabled = [...wrap.querySelectorAll("button:not(:disabled)")];
      if (!enabled.length) { e.preventDefault(); return; }
      const first = enabled[0], last = enabled.at(-1);
      if (e.shiftKey && (document.activeElement === first || !wrap.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !wrap.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  }
  function destroy() {
    if (dead) return;
    dead = true; clearTimers();
    for (const dispose of cleanup) dispose();
    document.removeEventListener("keydown",onKey,true);
    wrap.remove();
  }
  $(".cloud-close").onclick = cancel;
  $(".cloud-cancel").onclick = cancel;
  document.addEventListener("keydown",onKey,true);
  ({network,database,security,storage})[missionId]();
  $(".cloud-close").focus();
  return { destroy };
}
