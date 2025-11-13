// Simple Brain Puzzles app (vanilla JS)
// Games: reaction, memory grid, number recall
// Progress tracking: localStorage per-game records

// --- Helpers ---
const $ = sel => document.querySelector(sel);
const create = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };

// simple on-page debug logger (visible in the corner)
function debugLog(msg){
  try{
    const d = document.getElementById('debug');
    if(d){
      const p = document.createElement('div');
      p.textContent = typeof msg === 'string' ? msg : JSON.stringify(msg);
      d.appendChild(p);
      // keep scroll at bottom
      d.scrollTop = d.scrollHeight;
    }
  }catch(e){ /* ignore */ }
  try{ console.log(msg); }catch(e){}
}

window.addEventListener('error', e=>{
  debugLog(`ERROR: ${e.message} — ${e.filename}:${e.lineno}`);
});
window.addEventListener('unhandledrejection', e=>{
  debugLog('Promise rejection: ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason)));
});

const STORAGE_PREFIX = 'bp_'; // keys: bp_reaction, bp_memory, bp_numbers

function getHistory(game){
  const raw = localStorage.getItem(STORAGE_PREFIX + game);
  return raw ? JSON.parse(raw) : [];
}
function addRecord(game, record){
  const arr = getHistory(game);
  arr.unshift(record); // newest first
  if (arr.length>200) arr.length = 200; // keep bounded
  localStorage.setItem(STORAGE_PREFIX + game, JSON.stringify(arr));
}
function bestScore(game, comparator){
  const arr = getHistory(game);
  if (!arr.length) return null;
  return arr.reduce((acc,item)=> comparator(acc,item)?acc:item);
}

// --- Routing / UI ---
const app = $('#app');
if(!app) debugLog('Warning: #app element not found');
const routes = document.querySelectorAll('nav .route');
routes.forEach(btn=> btn.addEventListener('click', ()=>{
  routes.forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  navigate(btn.dataset.route);
}));

function navigate(route){
  if(route === 'dashboard') renderDashboard();
  else if(route === 'reaction') renderReaction();
  else if(route === 'memory') renderMemory();
  else if(route === 'numbers') renderNumbers();
}

// --- Dashboard ---
function renderDashboard(){
  app.innerHTML = '';
  const sec = create('section');
  const title = create('h2'); title.textContent = 'Dashboard'; sec.appendChild(title);

  // reaction best (min ms)
  const rBest = bestScore('reaction',(a,b)=>a.score<=b.score);
  const mBest = bestScore('memory',(a,b)=> (a.level||0) >= (b.level||0));
  const nBest = bestScore('numbers',(a,b)=> (a.level||0) >= (b.level||0));

  const row = create('div');
  row.innerHTML = `
    <div class="stat">Reaction best: <strong>${rBest? rBest.score + ' ms' : '—'}</strong></div>
    <div class="stat">Memory best: <strong>${mBest? mBest.level : '—'}</strong></div>
    <div class="stat">Numbers best: <strong>${nBest? nBest.level : '—'}</strong></div>
  `;
  sec.appendChild(row);

  // Show recent history for each game
  const addHist = (game,titleTxt)=>{
    const h = create('div');
    const t = create('h3'); t.textContent = titleTxt; h.appendChild(t);
    const list = create('div','history');
    const items = getHistory(game).slice(0,8);
    if(!items.length) list.textContent = 'No plays yet.';
    else items.forEach(it=>{
      const d = create('div','history-item');
      const time = new Date(it.t||Date.now()).toLocaleString();
      if(game==='reaction') d.textContent = `${it.score} ms — ${time}`;
      else d.textContent = `level ${it.level} — ${time}`;
      list.appendChild(d);
    });
    h.appendChild(list);
    sec.appendChild(h);
  };
  addHist('reaction','Reaction history');
  addHist('memory','Memory history');
  addHist('numbers','Number recall history');

  app.appendChild(sec);
}

// --- Reaction Timer ---
function renderReaction(){
  app.innerHTML = '';
  const sec = create('section');
  const title = create('h2'); title.textContent = 'Reaction Timer'; sec.appendChild(title);

  const info = create('p'); info.textContent = 'Click start, wait for the screen to turn blue, then click as fast as you can.';
  sec.appendChild(info);

  const controls = create('div','controls');
  const startBtn = create('button','btn'); startBtn.textContent = 'Start';
  const statBest = create('span','stat'); statBest.textContent = 'Best: —';
  controls.appendChild(startBtn); controls.appendChild(statBest);
  sec.appendChild(controls);

  const message = create('div'); message.className='box center large'; message.textContent = 'Ready'; sec.appendChild(message);

  const historyWrap = create('div'); historyWrap.className='history'; sec.appendChild(historyWrap);

  function showHistory(){
    historyWrap.innerHTML = '';
    const arr = getHistory('reaction').slice(0,8);
    if(!arr.length) historyWrap.textContent = 'No runs yet.';
    else arr.forEach(it=>{
      const r = create('div','history-item'); r.textContent = `${it.score} ms — ${new Date(it.t).toLocaleString()}`; historyWrap.appendChild(r);
    });
    const best = bestScore('reaction',(a,b)=>a.score<=b.score);
    statBest.textContent = `Best: ${best? best.score + ' ms' : '—'}`;
  }
  showHistory();

  let waiting = false, startTime = 0, timeoutId = null;

  function reset(){
    waiting = false; message.textContent='Ready'; message.classList.remove('active'); startBtn.disabled = false; if(timeoutId) { clearTimeout(timeoutId); timeoutId=null; }
  }

  startBtn.addEventListener('click', ()=>{
    startBtn.disabled = true; message.textContent = 'Wait for it...';
    waiting = true;
    // random delay
    const delay = 1000 + Math.random()*2200;
    timeoutId = setTimeout(()=>{
      message.textContent = 'CLICK!'; message.classList.add('active'); startTime = Date.now();
    }, delay);
  });

  // click anywhere in message to register
  message.addEventListener('click', ()=>{
    if(!waiting && startTime===0){ // nothing started
      return;
    }
    // If message shows 'Wait for it...' but user clicked too early (startBtn disabled and message not active)
    if(startBtn.disabled && !message.classList.contains('active')){
      // too soon
      if(timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
      message.textContent = 'Too soon!';
      addRecord('reaction',{score:9999,t:Date.now(),note:'too_soon'});
      showHistory();
      setTimeout(reset,900);
      return;
    }
    if(message.classList.contains('active')){
      const ms = Date.now() - startTime;
      message.textContent = ms + ' ms';
      addRecord('reaction',{score:ms,t:Date.now()});
      showHistory();
      setTimeout(reset,900);
      startTime = 0;
    }
  });

  app.appendChild(sec);
}

// --- Memory Grid ---
function renderMemory(){
  app.innerHTML = '';
  const sec = create('section');
  const title = create('h2'); title.textContent = 'Memory Grid (sequence)'; sec.appendChild(title);
  const info = create('p'); info.textContent = 'Watch the sequence of tiles lighting up, then repeat it. Sequence length increases on success.';
  sec.appendChild(info);

  const controls = create('div','controls');
  const startBtn = create('button','btn'); startBtn.textContent = 'Start';
  const statBest = create('span','stat'); statBest.textContent = 'Best: —';
  controls.appendChild(startBtn); controls.appendChild(statBest);
  sec.appendChild(controls);

  const gridWrap = create('div','grid grid-3');
  const tiles = [];
  for(let i=0;i<9;i++){ const t = create('div','box'); t.dataset.i = i; t.textContent = i+1; gridWrap.appendChild(t); tiles.push(t); }
  sec.appendChild(gridWrap);

  const status = create('div'); status.style.marginTop='12px'; sec.appendChild(status);
  const historyWrap = create('div','history'); sec.appendChild(historyWrap);

  function showHistory(){
    historyWrap.innerHTML = '';
    const arr = getHistory('memory').slice(0,8);
    if(!arr.length) historyWrap.textContent = 'No plays yet.';
    else arr.forEach(it=>{ const d = create('div','history-item'); d.textContent = `level ${it.level} — ${new Date(it.t).toLocaleString()}`; historyWrap.appendChild(d); });
    const best = bestScore('memory',(a,b)=> (a.level||0) >= (b.level||0));
    statBest.textContent = `Best: ${best? best.level : '—'}`;
  }
  showHistory();

  let sequence = [], playerIndex = 0, acceptInput=false, level=1;

  function flashTile(i,ms=500){
    return new Promise(resolve=>{
      tiles[i].classList.add('active');
      setTimeout(()=>{ tiles[i].classList.remove('active'); setTimeout(resolve,80); }, ms);
    });
  }

  async function playSequence(){
    acceptInput = false; status.textContent = `Watch the ${sequence.length} step sequence...`;
    for(const idx of sequence){
      await flashTile(idx);
    }
    acceptInput = true; playerIndex = 0; status.textContent = `Your turn: repeat ${sequence.length} steps`;
  }

  function nextRound(){
    // extend by one random tile
    sequence.push(Math.floor(Math.random()*9));
    playSequence();
  }

  startBtn.addEventListener('click', ()=>{
    sequence = []; level = 1; status.textContent = 'Starting...'; nextRound();
  });

  tiles.forEach(t=> t.addEventListener('click', ()=>{
    if(!acceptInput) return;
    const i = Number(t.dataset.i);
    // feedback
    t.classList.add('active'); setTimeout(()=>t.classList.remove('active'),200);
    if(i === sequence[playerIndex]){
      playerIndex++;
      if(playerIndex >= sequence.length){
        // success
        level = sequence.length;
        addRecord('memory',{level:level,t:Date.now()});
        showHistory();
        acceptInput = false;
        status.textContent = 'Good! Next round.';
        setTimeout(()=>{ nextRound(); },700);
      }
    } else {
      // failure
      addRecord('memory',{level:sequence.length-1,t:Date.now(),note:'fail'});
      showHistory();
      status.textContent = 'Wrong tile — game over.';
      acceptInput = false;
    }
  }));

  app.appendChild(sec);
}

// --- Number Recall ---
function renderNumbers(){
  app.innerHTML = '';
  const sec = create('section');
  const title = create('h2'); title.textContent = 'Number Recall (digit span)'; sec.appendChild(title);
  const info = create('p'); info.textContent = 'A sequence of digits will be shown one by one. Memorize and enter them after.';
  sec.appendChild(info);

  const controls = create('div','controls');
  const startBtn = create('button','btn'); startBtn.textContent = 'Start';
  const statBest = create('span','stat'); statBest.textContent = 'Best: —';
  controls.appendChild(startBtn); controls.appendChild(statBest);
  sec.appendChild(controls);

  const display = create('div','box center large'); display.textContent = '';
  display.style.minHeight='60px'; sec.appendChild(display);
  const input = create('input'); input.className='input'; input.placeholder='Type the digits here'; input.style.width='220px'; input.style.marginTop='12px';
  const submit = create('button','btn'); submit.textContent='Submit'; submit.style.marginLeft='8px';
  sec.appendChild(input); sec.appendChild(submit);

  const historyWrap = create('div','history'); sec.appendChild(historyWrap);

  function showHistory(){
    historyWrap.innerHTML=''; const arr=getHistory('numbers').slice(0,8);
    if(!arr.length) historyWrap.textContent='No plays yet.'; else arr.forEach(it=>{ const d=create('div','history-item'); d.textContent = `level ${it.level} — ${new Date(it.t).toLocaleString()}`; historyWrap.appendChild(d); });
    const best = bestScore('numbers',(a,b)=>(a.level||0)>=(b.level||0)); statBest.textContent = `Best: ${best? best.level : '—'}`;
  }
  showHistory();

  let sequence = [], showing=false, currentLevel=3;

  async function showDigits(seq){
    showing = true; input.disabled = true; submit.disabled = true;
    for(const d of seq){
      display.textContent = d; await new Promise(r=>setTimeout(r,700)); display.textContent = ''; await new Promise(r=>setTimeout(r,250));
    }
    display.textContent = 'Now type the sequence'; input.disabled=false; input.value=''; input.focus(); submit.disabled=false; showing=false;
  }

  startBtn.addEventListener('click', ()=>{
    currentLevel = 3; sequence = Array.from({length:currentLevel},()=>Math.floor(Math.random()*10));
    showDigits(sequence);
  });

  submit.addEventListener('click', ()=>{
    if(showing) return;
    const v = input.value.trim();
    if(!v) return;
    if(v === sequence.join('')){
      // success -> increase
      addRecord('numbers',{level:currentLevel,t:Date.now()});
      showHistory();
      currentLevel++;
      sequence = Array.from({length:currentLevel},()=>Math.floor(Math.random()*10));
      display.textContent = 'Correct! Next round.';
      setTimeout(()=> showDigits(sequence),700);
    } else {
      addRecord('numbers',{level:currentLevel-1,t:Date.now(),note:'fail'});
      showHistory();
      display.textContent = `Wrong. Correct was ${sequence.join('')}`;
    }
  });

  app.appendChild(sec);
}

// initial route
navigate('dashboard');

// Small note: keep code simple and easy to follow. localStorage used for persistence (no server).

// --- Self-check (runs once on load) ---
function runSelfCheck(){
  try{
    debugLog('Running self-check...');
    // #app
    const el = document.getElementById('app');
    debugLog(el ? '#app found' : 'ERROR: #app NOT found');
    // nav buttons
    const navBtns = document.querySelectorAll('nav .route');
    debugLog(navBtns && navBtns.length ? `nav buttons: ${navBtns.length}` : 'ERROR: nav buttons missing');
    // basic functions
    debugLog(typeof navigate === 'function' ? 'navigate() OK' : 'ERROR: navigate missing');
    debugLog(typeof renderReaction === 'function' ? 'renderReaction() OK' : 'renderReaction missing');
    debugLog(typeof renderMemory === 'function' ? 'renderMemory() OK' : 'renderMemory missing');
    debugLog(typeof renderNumbers === 'function' ? 'renderNumbers() OK' : 'renderNumbers missing');
    // attempt to show dashboard without side-effects
    try{ navigate('dashboard'); debugLog('navigate(dashboard) executed'); }catch(e){ debugLog('navigate(dashboard) failed: ' + e.message); }
    debugLog('Self-check complete. If you still can\'t play, open the debug box and copy any ERROR lines here.');
  }catch(e){ debugLog('Self-check crashed: ' + (e && e.message ? e.message : String(e))); }
}

setTimeout(runSelfCheck, 200);