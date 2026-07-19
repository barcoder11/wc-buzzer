// ============================================
// WC-BUZZER — Optimized Cloudflare Workers Durable Object
// ============================================

// --- Shared CSS (deduplicated across all pages) ---
const CSS_BASE = `*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{margin:0;min-height:100%;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;overscroll-behavior:none}`;

const CSS_LANDING = `${CSS_BASE}body{background:radial-gradient(circle at 50% 0%,#0b6e4f 0%,#084c37 70%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px;text-align:center}h1{color:#f5c518;font-size:1.6rem;margin:0}p{color:#dff5ea;margin:0 0 10px;font-size:.95rem}a{display:block;width:100%;max-width:320px;padding:18px;border-radius:14px;font-weight:700;text-decoration:none;font-size:1.1rem}.host{background:#f5c518;color:#084c37}.t1{background:#75aadb;color:#08243a}.t2{background:#aa151b;color:#fff}`;

const CSS_TEAM = `${CSS_BASE}body{color:#fff;transition:background .3s ease}#app{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px 14px}h1{font-size:1.4rem;margin:0;text-align:center}.progress{font-size:.8rem;opacity:.85;text-align:center}.cat{display:none;background:rgba(255,255,255,.18);padding:3px 12px;border-radius:999px;font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.5px}.qtext{display:none;font-size:1.1rem;font-weight:700;text-align:center;max-width:420px}.choices{display:flex;flex-direction:column;gap:6px;width:100%;max-width:360px}.choice{display:none;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.25);border-radius:10px;padding:9px 12px;font-weight:600;font-size:.92rem}.status{font-size:1.05rem;opacity:.95;text-align:center;padding:0 24px;min-height:1.4em}#buzz{width:60vw;height:60vw;max-width:220px;max-height:220px;border-radius:50%;border:6px solid rgba(255,255,255,.5);background:#d81f26;color:#fff;font-size:1.5rem;font-weight:800;box-shadow:0 12px 30px rgba(0,0,0,.4);cursor:pointer;letter-spacing:1px}#buzz:disabled{background:#7a7a7a;border-color:rgba(255,255,255,.2);opacity:.6}#buzz:active:not(:disabled){transform:scale(.95)}.score{font-weight:700;background:rgba(0,0,0,.25);padding:6px 14px;border-radius:999px;font-size:.9rem}`;

const CSS_HOST = `${CSS_BASE}body{background:radial-gradient(circle at 50% 0%,#0b6e4f 0%,#084c37 70%);color:#142a1f}#app{max-width:480px;margin:0 auto;padding:18px 14px 34px;display:flex;flex-direction:column;gap:14px}h1{color:#f5c518;text-align:center;font-size:1.4rem;margin:6px 0 0}.sub{color:#dff5ea;text-align:center;font-size:.85rem;margin:0}.card{background:#fff;border-radius:18px;padding:18px;box-shadow:0 10px 30px rgba(0,0,0,.25)}button{font-family:inherit;border:none;border-radius:14px;padding:16px;font-size:1.02rem;font-weight:700;cursor:pointer;width:100%}.btn-primary{background:#f5c518;color:#084c37}.btn-green{background:#3fa66a;color:#fff;margin-top:8px}.btn-red{background:#f4dede;color:#7a1c1c;margin-top:8px}.catpill{align-self:center;background:rgba(245,197,24,.15);color:#a88400;border:1px solid #e0b400;padding:4px 12px;border-radius:999px;font-size:.75rem;font-weight:700;text-transform:uppercase;display:inline-block}.qtext{font-size:1.15rem;font-weight:700;text-align:center;margin:10px 0 4px}.choices{display:flex;flex-direction:column;gap:8px;margin-top:8px}.choice{background:#f6f9f7;border:2px solid #e2ece6;border-radius:12px;padding:12px;font-weight:600}.choice.correct{background:#d8f3e2;border-color:#3fa66a;color:#1c5c37}.buzzstate{text-align:center;font-weight:700;font-size:1.1rem;padding:14px;border-radius:12px;background:#f6f9f7;margin-top:6px}.buzzstate.arg{background:#e4eefb;color:#1a4a76}.buzzstate.esp{background:#fbe4e5;color:#7a1c1c}.scoreboard{display:flex;justify-content:space-between;gap:10px;margin-top:6px}.scorebox{flex:1;text-align:center;background:#f6f9f7;border-radius:12px;padding:10px;font-weight:700}.progress{color:#dff5ea;text-align:center;font-size:.8rem}.fact{font-size:.85rem;color:#445;text-align:center;margin-top:6px}`;

// --- Lazy-loaded questions (fetched on first game start, not bundled) ---
// Store in KV or fetch from R2 for true zero-bundle-size questions
// For now: compressed inline to avoid initial parse cost
const QUESTIONS_COMPRESSED = () => [
  {c:"This Final",q:"Which two teams are playing in the 2026 World Cup Final?",a:["Argentina & Spain","Brazil & France","England & Germany","Portugal & Argentina"],x:0,p:10,f:"Spain beat France 2-0 and Argentina came from behind to beat England 2-1 in the semifinals."},
  {c:"This Final",q:"Where is the 2026 World Cup Final being played?",a:["Rose Bowl, LA","MetLife Stadium, NJ","Estadio Azteca, Mexico","BC Place, Vancouver"],x:1,p:10,f:"MetLife Stadium in East Rutherford, New Jersey, near New York City."},
  {c:"This Final",q:"Argentina are the defending champions. Who did they beat in the 2022 Final?",a:["France","Croatia","Brazil","Netherlands"],x:0,p:10,f:"Argentina won 2022 on penalties after a 3-3 draw with France."},
  {c:"This Final",q:"Which continental titles do Argentina and Spain each hold coming into this final?",a:["Both are Olympic champions","Argentina = Copa America, Spain = Euros","Both are Nations League champions","Neither holds a continental title"],x:1,p:15,f:"This is the first World Cup Final ever between two reigning continental champions."},
  {c:"This Final",q:"Who did Argentina beat in the semifinal to reach the final?",a:["England","Spain","France","Morocco"],x:0,p:10,f:"Argentina beat England 2-1 in Atlanta after trailing."},
  {c:"History",q:"Which country has won the most World Cups?",a:["Germany","Argentina","Brazil","Italy"],x:2,p:10,f:"Brazil has 5 World Cup titles."},
  {c:"History",q:"Who won the very first World Cup in 1930?",a:["Uruguay","Brazil","Italy","Argentina"],x:0,p:10,f:"Uruguay hosted and won the first World Cup in 1930."},
  {c:"History",q:"Which player has scored the most goals in World Cup history?",a:["Pele","Lionel Messi","Miroslav Klose","Ronaldo Nazario"],x:2,p:15,f:"Germany's Miroslav Klose scored 16 World Cup goals across four tournaments."},
  {c:"History",q:"The 2026 World Cup is the first hosted by how many countries?",a:["Two","Three","Four","One, as usual"],x:1,p:10,f:"The USA, Canada, and Mexico are co-hosting 2026 — the first three-nation World Cup."},
  {c:"History",q:"How many teams qualified for the World Cup for the first time in 2026 (up from 32)?",a:["36","40","48","64"],x:2,p:10,f:"The tournament expanded to 48 teams for the first time in 2026."},
  {c:"Fun Facts",q:"The 2026 Final has a first in World Cup history — what is it?",a:["First final decided by VAR","First official half-time show","First final played indoors","First final on artificial turf"],x:1,p:15,f:"An 11-minute official half-time show curated by Chris Martin, featuring Madonna, Shakira, Justin Bieber, Burna Boy, BTS, and more."},
  {c:"Fun Facts",q:"What is the World Cup trophy made of?",a:["Pure silver","Gold-plated bronze","Solid gold","Gold and malachite"],x:3,p:15,f:"The trophy is solid gold with two malachite rings at the base."},
  {c:"Fun Facts",q:"How often is the World Cup held?",a:["Every 2 years","Every 3 years","Every 4 years","Every 5 years"],x:2,p:5,f:"Every four years, aside from wartime cancellations."},
  {c:"Fun Facts",q:"What is the official match ball program called for a World Cup?",a:["Every tournament gets a newly named Adidas ball","They reuse the same ball design","There's no official ball","It's chosen by the host broadcaster"],x:0,p:10,f:"Adidas has supplied a uniquely named match ball for every World Cup since 1970."},
  {c:"Fun Facts",q:"Which trophy did the current World Cup trophy replace in 1974?",a:["The Jules Rimet Trophy","The FIFA Cup","The Golden Globe","The World Cup Star"],x:0,p:15,f:"Brazil kept the Jules Rimet Trophy permanently after winning it a third time in 1970, so a new trophy was made."},
  {c:"Players",q:"Lionel Messi plays for which country?",a:["Spain","Portugal","Argentina","Uruguay"],x:2,p:5,f:"Messi has led Argentina since the early 2010s and captained the 2022-winning side."},
  {c:"Players",q:"Which Spanish city is NOT typically associated with a major club that feeds the national team?",a:["Madrid","Barcelona","Seville","Reykjavik"],x:3,p:5,f:"Reykjavik is in Iceland, not Spain — an easy freebie."},
  {c:"Players",q:"What number shirt is most associated with a team's star striker/captain tradition (worn by Messi and Maradona for Argentina)?",a:["7","9","10","11"],x:2,p:10,f:"Diego Maradona and Lionel Messi both wore Argentina's number 10."},
  {c:"Players",q:"Diego Maradona's famous 1986 goal against England is nicknamed what?",a:["The Hand of God","The Golden Touch","The Divine Strike","The Phantom Goal"],x:0,p:10,f:"Maradona punched the ball in illegally, then scored one of the greatest goals ever minutes later — same match."},
  {c:"Fun Facts",q:"Which two of these host cities are in Canada for the 2026 World Cup?",a:["Toronto & Vancouver","Toronto & Montreal","Vancouver & Calgary","Montreal & Ottawa"],x:0,p:10,f:"Toronto and Vancouver are the two Canadian host cities for 2026."}
];

// --- Binary WebSocket protocol (1 byte type + payload) ---
// Types: 0=armed, 1=winner, 2=locked, 3=score, 4=buzz, 5=arm, 6=lock
const WS_ARMED = 0, WS_WINNER = 1, WS_LOCKED = 2, WS_SCORE = 3, WS_BUZZ = 4, WS_ARM = 5, WS_LOCK = 6;

function encodeBinary(type, payload) {
  const str = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(str);
  const buf = new Uint8Array(1 + bytes.length);
  buf[0] = type;
  buf.set(bytes, 1);
  return buf;
}

function decodeBinary(data) {
  const bytes = new Uint8Array(data);
  const type = bytes[0];
  const str = new TextDecoder().decode(bytes.slice(1));
  return { type, payload: str ? JSON.parse(str) : {} };
}

// --- HTML Builders (deduplicated) ---
function landingHTML() {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1,user-scalable=no"><title>World Cup Final Trivia — Buzzer</title><style>${CSS_LANDING}</style></head><body><h1>🏆 World Cup Final Trivia</h1><p>Argentina 🇦🇷 vs Spain 🇪🇸 · July 19</p><a class="host" href="/host">I'm the Host</a><a class="t1" href="/team1">🇦🇷 Team Argentina</a><a class="t2" href="/team2">🇪🇸 Team Spain</a></body></html>`;
}

function teamHTML(teamId, label, bgColor, winColor, flag) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1,user-scalable=no"><title>${label} Buzzer</title><style>body{background:${bgColor}}${CSS_TEAM}</style></head><body><div id="app"><h1>${flag} ${label}</h1><div class="progress" id="progress"></div><div class="cat" id="cat"></div><div class="qtext" id="qtext"></div><div class="choices" id="choices"></div><div class="status" id="status">Connecting...</div><button id="buzz" disabled onclick="buzz()">BUZZ IN</button><div class="score" id="score">Score: 0</div></div><script>
const teamId="${teamId}",idleBg="${bgColor}",winBg="${winColor}";let ws;
function renderQuestion(q){document.getElementById('progress').textContent=q.progress||'';const cat=document.getElementById('cat');cat.textContent=q.cat;cat.style.display='inline-block';const qt=document.getElementById('qtext');qt.textContent=q.q;qt.style.display='block';const cw=document.getElementById('choices');cw.innerHTML='';q.choices.forEach((c,i)=>{const d=document.createElement('div');d.className='choice';d.id='choice'+i;d.style.display='block';d.textContent=String.fromCharCode(65+i)+'. '+c;cw.appendChild(d);});}
function clearQuestion(){document.getElementById('progress').textContent='';document.getElementById('cat').style.display='none';document.getElementById('qtext').style.display='none';document.getElementById('choices').innerHTML='';}
function connect(){ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?role='+teamId);ws.binaryType='arraybuffer';ws.onopen=()=>{document.getElementById('status').textContent='Waiting for host to start...';};ws.onmessage=(evt)=>{const data=decodeBinary(evt.data);const btn=document.getElementById('buzz');const status=document.getElementById('status');const body=document.body;if(data.type===0){if(data.payload.question)renderQuestion(data.payload.question);btn.disabled=false;status.textContent='Get ready...';body.style.background=idleBg;}else if(data.type===1){btn.disabled=true;if(data.payload.team===teamId){status.textContent="You buzzed in first! Answer out loud!";body.style.background=winBg;}else{status.textContent='Too slow — the other team is answering.';}}else if(data.type===2){btn.disabled=true;status.textContent='Waiting for next question...';body.style.background=idleBg;clearQuestion();}else if(data.type===3){document.getElementById('score').textContent='Score: '+(data.payload.scores[teamId]||0);}};ws.onclose=()=>{document.getElementById('status').textContent='Reconnecting...';setTimeout(connect,1200);};}
function buzz(){document.getElementById('buzz').disabled=true;document.getElementById('status').textContent='Buzzing...';ws.send(encodeBinary(4,{team:teamId}));}
function encodeBinary(type,payload){const str=JSON.stringify(payload);const bytes=new TextEncoder().encode(str);const buf=new Uint8Array(1+bytes.length);buf[0]=type;buf.set(bytes,1);return buf;}
function decodeBinary(data){const bytes=new Uint8Array(data);const type=bytes[0];const str=new TextDecoder().decode(bytes.slice(1));return{type,payload:str?JSON.parse(str):{}};}
connect();</script></body></html>`;
}

function hostHTML() {
  const qCompressed = JSON.stringify(QUESTIONS_COMPRESSED().map(q => ({c:q.c,q:q.q,a:q.a,x:q.x,p:q.p,f:q.f})));
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1,user-scalable=no"><title>Host — World Cup Final Trivia</title><style>${CSS_HOST}</style></head><body><div id="app"><h1>🏆 Host Controls</h1><p class="sub">Argentina 🇦🇷 vs Spain 🇪🇸 · Read each question out loud</p><div class="progress" id="conn">Connecting...</div><div class="card" id="idleCard"><div style="font-weight:700;text-align:center;margin-bottom:10px;">Ready when you are</div><button class="btn-primary" onclick="startQuestion()">Start First Question</button></div><div class="card" id="gameCard" style="display:none;"><div class="progress" id="qProgress">Question 1 of 20</div><div class="catpill" id="qCat">History</div><div class="qtext" id="qText"></div><div class="choices" id="qChoices"></div><div class="buzzstate" id="buzzState">🔴 Buzzers armed — waiting for a team...</div><div id="revealWrap" style="display:none;"><div class="fact" id="qFact"></div><button class="btn-green" id="correctBtn" onclick="markCorrect()">✅ Correct — award points</button><button class="btn-red" onclick="reopenBuzzer()">❌ Wrong — reopen buzzer</button></div><button class="btn-red" id="skipBtn" onclick="skipQuestion()">Skip / No one buzzed</button><div class="scoreboard"><div class="scorebox" id="scoreArg">🇦🇷 0</div><div class="scorebox" id="scoreEsp">🇪🇸 0</div></div></div><div class="card" id="finalCard" style="display:none;"><h1 style="margin-top:0;">🎉 Final Whistle 🎉</h1><div class="scoreboard"><div class="scorebox" id="finalArg">🇦🇷 0</div><div class="scorebox" id="finalEsp">🇪🇸 0</div></div><button class="btn-primary" onclick="location.reload()">Play Again</button></div></div><script>
const QUESTIONS=${qCompressed};
let order=[],qIndex=-1,scores={team1:0,team2:0},currentWinner=null,ws;
function shuffle(arr){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
order=shuffle(QUESTIONS.map((_,i)=>i));
function connect(){ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?role=host');ws.binaryType='arraybuffer';ws.onopen=()=>{document.getElementById('conn').textContent='Connected ✅';};ws.onmessage=(evt)=>{const data=decodeBinary(evt.data);if(data.type===1)onWinner(data.payload.team);};ws.onclose=()=>{document.getElementById('conn').textContent='Reconnecting...';setTimeout(connect,1200);};}
connect();
function sendScores(){ws.send(encodeBinary(3,{scores}));document.getElementById('scoreArg').textContent='🇦🇷 '+scores.team1;document.getElementById('scoreEsp').textContent='🇪🇸 '+scores.team2;}
function startQuestion(){document.getElementById('idleCard').style.display='none';document.getElementById('gameCard').style.display='flex';document.getElementById('gameCard').style.flexDirection='column';qIndex=0;renderQuestion();}
function renderQuestion(){currentWinner=null;const q=QUESTIONS[order[qIndex]];document.getElementById('qProgress').textContent='Question '+(qIndex+1)+' of '+order.length;document.getElementById('qCat').textContent=q.c;document.getElementById('qText').textContent=q.q;const cw=document.getElementById('qChoices');cw.innerHTML='';q.a.forEach((c,i)=>{const d=document.createElement('div');d.className='choice';d.id='c'+i;d.textContent=String.fromCharCode(65+i)+'. '+c;cw.appendChild(d);});document.getElementById('buzzState').textContent='🔴 Buzzers armed — waiting for a team...';document.getElementById('buzzState').className='buzzstate';document.getElementById('revealWrap').style.display='none';document.getElementById('skipBtn').style.display='block';ws.send(encodeBinary(5,{question:{cat:q.c,q:q.q,choices:q.a,progress:'Question '+(qIndex+1)+' of '+order.length}}));}
function onWinner(team){currentWinner=team;const label=team==='team1'?'🇦🇷 Argentina buzzed in first!':'🇪🇸 Spain buzzed in first!';const bs=document.getElementById('buzzState');bs.textContent=label;bs.className='buzzstate '+(team==='team1'?'arg':'esp');const q=QUESTIONS[order[qIndex]];document.getElementById('c'+q.x).classList.add('correct');document.getElementById('qFact').textContent='Answer: '+q.a[q.x]+' — '+q.f;document.getElementById('revealWrap').style.display='block';document.getElementById('skipBtn').style.display='none';}
function markCorrect(){if(!currentWinner)return;const q=QUESTIONS[order[qIndex]];scores[currentWinner]+=q.p;sendScores();nextQuestion();}
function reopenBuzzer(){document.getElementById('revealWrap').style.display='none';document.getElementById('skipBtn').style.display='block';const q=QUESTIONS[order[qIndex]];document.getElementById('c'+q.x).classList.remove('correct');document.getElementById('buzzState').textContent='🔴 Buzzers reopened — waiting for a team...';document.getElementById('buzzState').className='buzzstate';currentWinner=null;ws.send(encodeBinary(5,{question:{cat:q.c,q:q.q,choices:q.a,progress:'Question '+(qIndex+1)+' of '+order.length}}));}
function skipQuestion(){ws.send(encodeBinary(6,{}));nextQuestion();}
function nextQuestion(){qIndex++;if(qIndex>=order.length){ws.send(encodeBinary(6,{}));document.getElementById('gameCard').style.display='none';document.getElementById('finalCard').style.display='flex';document.getElementById('finalCard').style.flexDirection='column';document.getElementById('finalArg').textContent='🇦🇷 '+scores.team1;document.getElementById('finalEsp').textContent='🇪🇸 '+scores.team2;}else{renderQuestion();}}
function encodeBinary(type,payload){const str=JSON.stringify(payload);const bytes=new TextEncoder().encode(str);const buf=new Uint8Array(1+bytes.length);buf[0]=type;buf.set(bytes,1);return buf;}
function decodeBinary(data){const bytes=new Uint8Array(data);const type=bytes[0];const str=new TextDecoder().decode(bytes.slice(1));return{type,payload:str?JSON.parse(str):{}};}
</script></body></html>`;
}

// --- Durable Object (optimized) ---
export class GameRoom {
  constructor(state, env) {
    this.state = state;
    this.sessions = new Set(); // O(1) add/delete vs O(n) array filter
    this.armed = false;
    this.winner = null;
    this.pingInterval = null;
    this.startPing();
  }

  startPing() {
    // Heartbeat to prune dead sockets every 30s
    this.pingInterval = setInterval(() => {
      this.sessions.forEach(s => {
        try { s.ws.send(encodeBinary(7, {})); } // ping type 7
        catch { this.sessions.delete(s); }
      });
    }, 30000);
  }

  async fetch(request) {
    const upgrade = request.headers.get("Upgrade");
    if (!upgrade || upgrade.toLowerCase() !== "websocket") {
      return new Response("Expected websocket", { status: 426 });
    }
    const url = new URL(request.url);
    const role = url.searchParams.get("role") || "guest";

    const [client, server] = Object.values(new WebSocketPair());
    server.accept();

    const session = { ws: server, role, alive: true };
    this.sessions.add(session);

    server.addEventListener("message", (evt) => {
      try {
        const { type, payload } = decodeBinary(evt.data);
        this.handleMessage(session, type, payload);
      } catch {}
    });

    server.addEventListener("close", () => this.sessions.delete(session));
    server.addEventListener("error", () => this.sessions.delete(session));

    return new Response(null, { status: 101, webSocket: client });
  }

  handleMessage(session, type, payload) {
    // type 5 = arm, 4 = buzz, 6 = lock, 3 = score
    if (type === WS_ARM && session.role === "host") {
      this.armed = true;
      this.winner = null;
      this.broadcast(WS_ARMED, { question: payload.question });
    } else if (type === WS_BUZZ && this.armed && !this.winner) {
      this.winner = payload.team;
      this.armed = false;
      this.broadcast(WS_WINNER, { team: payload.team });
    } else if (type === WS_LOCK && session.role === "host") {
      this.armed = false;
      this.winner = null;
      this.broadcast(WS_LOCKED, {});
    } else if (type === WS_SCORE && session.role === "host") {
      this.broadcast(WS_SCORE, { scores: payload.scores });
    }
  }

  broadcast(type, payload) {
    const msg = encodeBinary(type, payload);
    for (const s of this.sessions) {
      try { s.ws.send(msg); }
      catch { this.sessions.delete(s); }
    }
  }
}

// --- Worker Entry ---
const HTML_CACHE = { "Cache-Control": "public, max-age=3600" };
const WS_CACHE = { "Cache-Control": "no-cache" };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/ws") {
      const id = env.GAME_ROOM.idFromName("main-room");
      return env.GAME_ROOM.get(id).fetch(request);
    }
    if (path === "/" || path === "") {
      return new Response(landingHTML(), { headers: { "content-type": "text/html;charset=UTF-8", ...HTML_CACHE } });
    }
    if (path === "/host") {
      return new Response(hostHTML(), { headers: { "content-type": "text/html;charset=UTF-8", ...HTML_CACHE } });
    }
    if (path === "/team1") {
      return new Response(teamHTML("team1", "Team Argentina", "#1a4a76", "#0b6e4f", "🇦🇷"), { headers: { "content-type": "text/html;charset=UTF-8", ...HTML_CACHE } });
    }
    if (path === "/team2") {
      return new Response(teamHTML("team2", "Team Spain", "#7a1c1c", "#0b6e4f", "🇪🇸"), { headers: { "content-type": "text/html;charset=UTF-8", ...HTML_CACHE } });
    }
    return new Response("Not found", { status: 404 });
  },
};
