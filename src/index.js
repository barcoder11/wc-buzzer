// World Cup Final Trivia — Buzzer Edition
// Cloudflare Worker + Durable Object arbitrates "who buzzed first" so there's
// no dispute at the table. Deploy with `wrangler deploy`, then share:
//   /host   -> the host's device (controls the game, reads questions aloud)
//   /team1  -> Team Argentina's device (big red buzzer)
//   /team2  -> Team Spain's device (big red buzzer)

const QUESTIONS = [
  { cat: "This Final", q: "Which two teams are playing in the 2026 World Cup Final?", choices: ["Argentina & Spain", "Brazil & France", "England & Germany", "Portugal & Argentina"], answer: 0, points: 10, fact: "Spain beat France 2-0 and Argentina came from behind to beat England 2-1 in the semifinals." },
  { cat: "This Final", q: "Where is the 2026 World Cup Final being played?", choices: ["Rose Bowl, LA", "MetLife Stadium, NJ", "Estadio Azteca, Mexico", "BC Place, Vancouver"], answer: 1, points: 10, fact: "MetLife Stadium in East Rutherford, New Jersey, near New York City." },
  { cat: "This Final", q: "Argentina are the defending champions. Who did they beat in the 2022 Final?", choices: ["France", "Croatia", "Brazil", "Netherlands"], answer: 0, points: 10, fact: "Argentina won 2022 on penalties after a 3-3 draw with France." },
  { cat: "This Final", q: "Which continental titles do Argentina and Spain each hold coming into this final?", choices: ["Both are Olympic champions", "Argentina = Copa America, Spain = Euros", "Both are Nations League champions", "Neither holds a continental title"], answer: 1, points: 15, fact: "This is the first World Cup Final ever between two reigning continental champions." },
  { cat: "This Final", q: "Who did Argentina beat in the semifinal to reach the final?", choices: ["England", "Spain", "France", "Morocco"], answer: 0, points: 10, fact: "Argentina beat England 2-1 in Atlanta after trailing." },
  { cat: "History", q: "Which country has won the most World Cups?", choices: ["Germany", "Argentina", "Brazil", "Italy"], answer: 2, points: 10, fact: "Brazil has 5 World Cup titles." },
  { cat: "History", q: "Who won the very first World Cup in 1930?", choices: ["Uruguay", "Brazil", "Italy", "Argentina"], answer: 0, points: 10, fact: "Uruguay hosted and won the first World Cup in 1930." },
  { cat: "History", q: "Which player has scored the most goals in World Cup history?", choices: ["Pele", "Lionel Messi", "Miroslav Klose", "Ronaldo Nazario"], answer: 2, points: 15, fact: "Germany's Miroslav Klose scored 16 World Cup goals across four tournaments." },
  { cat: "History", q: "The 2026 World Cup is the first hosted by how many countries?", choices: ["Two", "Three", "Four", "One, as usual"], answer: 1, points: 10, fact: "The USA, Canada, and Mexico are co-hosting 2026 — the first three-nation World Cup." },
  { cat: "History", q: "How many teams qualified for the World Cup for the first time in 2026 (up from 32)?", choices: ["36", "40", "48", "64"], answer: 2, points: 10, fact: "The tournament expanded to 48 teams for the first time in 2026." },
  { cat: "Fun Facts", q: "The 2026 Final has a first in World Cup history — what is it?", choices: ["First final decided by VAR", "First official half-time show", "First final played indoors", "First final on artificial turf"], answer: 1, points: 15, fact: "An 11-minute official half-time show curated by Chris Martin, featuring Madonna, Shakira, Justin Bieber, Burna Boy, BTS, and more." },
  { cat: "Fun Facts", q: "What is the World Cup trophy made of?", choices: ["Pure silver", "Gold-plated bronze", "Solid gold", "Gold and malachite"], answer: 3, points: 15, fact: "The trophy is solid gold with two malachite rings at the base." },
  { cat: "Fun Facts", q: "How often is the World Cup held?", choices: ["Every 2 years", "Every 3 years", "Every 4 years", "Every 5 years"], answer: 2, points: 5, fact: "Every four years, aside from wartime cancellations." },
  { cat: "Fun Facts", q: "What is the official match ball program called for a World Cup?", choices: ["Every tournament gets a newly named Adidas ball", "They reuse the same ball design", "There's no official ball", "It's chosen by the host broadcaster"], answer: 0, points: 10, fact: "Adidas has supplied a uniquely named match ball for every World Cup since 1970." },
  { cat: "Fun Facts", q: "Which trophy did the current World Cup trophy replace in 1974?", choices: ["The Jules Rimet Trophy", "The FIFA Cup", "The Golden Globe", "The World Cup Star"], answer: 0, points: 15, fact: "Brazil kept the Jules Rimet Trophy permanently after winning it a third time in 1970, so a new trophy was made." },
  { cat: "Players", q: "Lionel Messi plays for which country?", choices: ["Spain", "Portugal", "Argentina", "Uruguay"], answer: 2, points: 5, fact: "Messi has led Argentina since the early 2010s and captained the 2022-winning side." },
  { cat: "Players", q: "Which Spanish city is NOT typically associated with a major club that feeds the national team?", choices: ["Madrid", "Barcelona", "Seville", "Reykjavik"], answer: 3, points: 5, fact: "Reykjavik is in Iceland, not Spain — an easy freebie." },
  { cat: "Players", q: "What number shirt is most associated with a team's star striker/captain tradition (worn by Messi and Maradona for Argentina)?", choices: ["7", "9", "10", "11"], answer: 2, points: 10, fact: "Diego Maradona and Lionel Messi both wore Argentina's number 10." },
  { cat: "Players", q: "Diego Maradona's famous 1986 goal against England is nicknamed what?", choices: ["The Hand of God", "The Golden Touch", "The Divine Strike", "The Phantom Goal"], answer: 0, points: 10, fact: "Maradona punched the ball in illegally, then scored one of the greatest goals ever minutes later — same match." },
  { cat: "Fun Facts", q: "Which two of these host cities are in Canada for the 2026 World Cup?", choices: ["Toronto & Vancouver", "Toronto & Montreal", "Vancouver & Calgary", "Montreal & Ottawa"], answer: 0, points: 10, fact: "Toronto and Vancouver are the two Canadian host cities for 2026." }
];

const LANDING_HTML = `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1, user-scalable=no">
<title>World Cup Final Trivia — Buzzer</title>
<style>
  html,body{margin:0;height:100%;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
    background:radial-gradient(circle at 50% 0%, #0b6e4f 0%, #084c37 70%);color:#fff;
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px;text-align:center;}
  h1{color:#f5c518;font-size:1.6rem;margin:0;}
  p{color:#dff5ea;margin:0 0 10px;font-size:.95rem;}
  a{display:block;width:100%;max-width:320px;padding:18px;border-radius:14px;font-weight:700;
    text-decoration:none;font-size:1.1rem;}
  .host{background:#f5c518;color:#084c37;}
  .t1{background:#75aadb;color:#08243a;}
  .t2{background:#aa151b;color:#fff;}
</style></head>
<body>
  <h1>🏆 World Cup Final Trivia</h1>
  <p>Argentina 🇦🇷 vs Spain 🇪🇸 &middot; July 19</p>
  <a class="host" href="/host">I'm the Host</a>
  <a class="t1" href="/team1">🇦🇷 Team Argentina</a>
  <a class="t2" href="/team2">🇪🇸 Team Spain</a>
</body></html>`;

function teamPageHTML(teamId, teamLabel, bgColor, winColor, flag) {
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1, user-scalable=no">
<title>${teamLabel} Buzzer</title>
<style>
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
  html,body{margin:0;min-height:100%;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
    background:${bgColor};color:#fff;overscroll-behavior:none;transition:background .3s ease;}
  #app{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;
    gap:14px;padding:18px 14px;}
  h1{font-size:1.4rem;margin:0;text-align:center;}
  .progress{font-size:.8rem;opacity:.85;text-align:center;}
  .cat{display:none;background:rgba(255,255,255,.18);padding:3px 12px;border-radius:999px;font-size:.7rem;
    font-weight:700;text-transform:uppercase;letter-spacing:.5px;}
  .qtext{display:none;font-size:1.1rem;font-weight:700;text-align:center;max-width:420px;}
  .choices{display:flex;flex-direction:column;gap:6px;width:100%;max-width:360px;}
  .choice{display:none;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.25);
    border-radius:10px;padding:9px 12px;font-weight:600;font-size:.92rem;}
  .status{font-size:1.05rem;opacity:.95;text-align:center;padding:0 24px;min-height:1.4em;}
  #buzz{width:60vw;height:60vw;max-width:220px;max-height:220px;border-radius:50%;border:6px solid rgba(255,255,255,.5);
    background:#d81f26;color:#fff;font-size:1.5rem;font-weight:800;box-shadow:0 12px 30px rgba(0,0,0,.4);
    cursor:pointer;letter-spacing:1px;}
  #buzz:disabled{background:#7a7a7a;border-color:rgba(255,255,255,.2);opacity:.6;}
  #buzz:active:not(:disabled){transform:scale(.95);}
  .score{font-weight:700;background:rgba(0,0,0,.25);padding:6px 14px;border-radius:999px;font-size:.9rem;}
</style></head>
<body>
<div id="app">
  <h1>${flag} ${teamLabel}</h1>
  <div class="progress" id="progress"></div>
  <div class="cat" id="cat"></div>
  <div class="qtext" id="qtext"></div>
  <div class="choices" id="choices"></div>
  <div class="status" id="status">Connecting...</div>
  <button id="buzz" disabled onclick="buzz()">BUZZ IN</button>
  <div class="score" id="score">Score: 0</div>
</div>
<script>
  const teamId = "${teamId}";
  const idleBg = "${bgColor}";
  const winBg = "${winColor}";
  let ws;

  function renderQuestion(q){
    document.getElementById('progress').textContent = q.progress || '';
    const cat = document.getElementById('cat');
    cat.textContent = q.cat;
    cat.style.display = 'inline-block';
    const qt = document.getElementById('qtext');
    qt.textContent = q.q;
    qt.style.display = 'block';
    const cw = document.getElementById('choices');
    cw.innerHTML = '';
    q.choices.forEach((c,i)=>{
      const d = document.createElement('div');
      d.className = 'choice';
      d.id = 'choice'+i;
      d.style.display = 'block';
      d.textContent = String.fromCharCode(65+i) + '. ' + c;
      cw.appendChild(d);
    });
  }

  function clearQuestion(){
    document.getElementById('progress').textContent = '';
    document.getElementById('cat').style.display = 'none';
    document.getElementById('qtext').style.display = 'none';
    document.getElementById('choices').innerHTML = '';
  }

  function connect(){
    ws = new WebSocket((location.protocol==='https:'?'wss://':'ws://') + location.host + '/ws?role=' + teamId);
    ws.onopen = () => { document.getElementById('status').textContent = 'Waiting for host to start...'; };
    ws.onmessage = (evt) => {
      const data = JSON.parse(evt.data);
      const btn = document.getElementById('buzz');
      const status = document.getElementById('status');
      const body = document.body;
      if(data.type === 'armed'){
        if(data.question) renderQuestion(data.question);
        btn.disabled = false;
        status.textContent = 'Get ready...';
        body.style.background = idleBg;
      } else if(data.type === 'winner'){
        btn.disabled = true;
        if(data.team === teamId){
          status.textContent = "You buzzed in first! Answer out loud!";
          body.style.background = winBg;
        } else {
          status.textContent = 'Too slow — the other team is answering.';
        }
      } else if(data.type === 'locked'){
        btn.disabled = true;
        status.textContent = 'Waiting for next question...';
        body.style.background = idleBg;
        clearQuestion();
      } else if(data.type === 'score'){
        document.getElementById('score').textContent = 'Score: ' + (data.scores[teamId] || 0);
      }
    };
    ws.onclose = () => { document.getElementById('status').textContent = 'Reconnecting...'; setTimeout(connect, 1200); };
  }
  function buzz(){
    document.getElementById('buzz').disabled = true;
    document.getElementById('status').textContent = 'Buzzing...';
    ws.send(JSON.stringify({type:'buzz', team: teamId}));
  }
  connect();
</script>
</body></html>`;
}

const HOST_HTML = `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1, user-scalable=no">
<title>Host — World Cup Final Trivia</title>
<style>
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
  html,body{margin:0;min-height:100%;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
    background:radial-gradient(circle at 50% 0%, #0b6e4f 0%, #084c37 70%);color:#142a1f;overscroll-behavior:none;}
  #app{max-width:480px;margin:0 auto;padding:18px 14px 34px;display:flex;flex-direction:column;gap:14px;}
  h1{color:#f5c518;text-align:center;font-size:1.4rem;margin:6px 0 0;}
  .sub{color:#dff5ea;text-align:center;font-size:.85rem;margin:0;}
  .card{background:#fff;border-radius:18px;padding:18px;box-shadow:0 10px 30px rgba(0,0,0,.25);}
  button{font-family:inherit;border:none;border-radius:14px;padding:16px;font-size:1.02rem;font-weight:700;cursor:pointer;width:100%;}
  .btn-primary{background:#f5c518;color:#084c37;}
  .btn-green{background:#3fa66a;color:#fff;margin-top:8px;}
  .btn-red{background:#f4dede;color:#7a1c1c;margin-top:8px;}
  .catpill{align-self:center;background:rgba(245,197,24,.15);color:#a88400;border:1px solid #e0b400;
    padding:4px 12px;border-radius:999px;font-size:.75rem;font-weight:700;text-transform:uppercase;display:inline-block;}
  .qtext{font-size:1.15rem;font-weight:700;text-align:center;margin:10px 0 4px;}
  .choices{display:flex;flex-direction:column;gap:8px;margin-top:8px;}
  .choice{background:#f6f9f7;border:2px solid #e2ece6;border-radius:12px;padding:12px;font-weight:600;}
  .choice.correct{background:#d8f3e2;border-color:#3fa66a;color:#1c5c37;}
  .buzzstate{text-align:center;font-weight:700;font-size:1.1rem;padding:14px;border-radius:12px;background:#f6f9f7;margin-top:6px;}
  .buzzstate.arg{background:#e4eefb;color:#1a4a76;}
  .buzzstate.esp{background:#fbe4e5;color:#7a1c1c;}
  .scoreboard{display:flex;justify-content:space-between;gap:10px;margin-top:6px;}
  .scorebox{flex:1;text-align:center;background:#f6f9f7;border-radius:12px;padding:10px;font-weight:700;}
  .progress{color:#dff5ea;text-align:center;font-size:.8rem;}
  .fact{font-size:.85rem;color:#445;text-align:center;margin-top:6px;}
</style></head>
<body>
<div id="app">
  <h1>🏆 Host Controls</h1>
  <p class="sub">Argentina 🇦🇷 vs Spain 🇪🇸 &middot; Read each question out loud</p>
  <div class="progress" id="conn">Connecting...</div>

  <div class="card" id="idleCard">
    <div style="font-weight:700; text-align:center; margin-bottom:10px;">Ready when you are</div>
    <button class="btn-primary" onclick="startQuestion()">Start First Question</button>
  </div>

  <div class="card" id="gameCard" style="display:none;">
    <div class="progress" id="qProgress">Question 1 of 20</div>
    <div class="catpill" id="qCat">History</div>
    <div class="qtext" id="qText"></div>
    <div class="choices" id="qChoices"></div>
    <div class="buzzstate" id="buzzState">🔴 Buzzers armed — waiting for a team...</div>
    <div id="revealWrap" style="display:none;">
      <div class="fact" id="qFact"></div>
      <button class="btn-green" id="correctBtn" onclick="markCorrect()">✅ Correct — award points</button>
      <button class="btn-red" onclick="reopenBuzzer()">❌ Wrong — reopen buzzer</button>
    </div>
    <button class="btn-red" id="skipBtn" onclick="skipQuestion()">Skip / No one buzzed</button>
    <div class="scoreboard">
      <div class="scorebox" id="scoreArg">🇦🇷 0</div>
      <div class="scorebox" id="scoreEsp">🇪🇸 0</div>
    </div>
  </div>

  <div class="card" id="finalCard" style="display:none;">
    <h1 style="margin-top:0;">🎉 Final Whistle 🎉</h1>
    <div class="scoreboard">
      <div class="scorebox" id="finalArg">🇦🇷 0</div>
      <div class="scorebox" id="finalEsp">🇪🇸 0</div>
    </div>
    <button class="btn-primary" onclick="location.reload()">Play Again</button>
  </div>
</div>
<script>
  const QUESTIONS = ${JSON.stringify(QUESTIONS)};
  let order = [];
  let qIndex = -1;
  let scores = { team1: 0, team2: 0 };
  let currentWinner = null;
  let ws;

  function shuffle(arr){
    const a = arr.slice();
    for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  }
  order = shuffle(QUESTIONS.map((_,i)=>i));

  function connect(){
    ws = new WebSocket((location.protocol==='https:'?'wss://':'ws://') + location.host + '/ws?role=host');
    ws.onopen = () => { document.getElementById('conn').textContent = 'Connected ✅'; };
    ws.onmessage = (evt) => {
      const data = JSON.parse(evt.data);
      if(data.type === 'winner') onWinner(data.team);
    };
    ws.onclose = () => { document.getElementById('conn').textContent = 'Reconnecting...'; setTimeout(connect, 1200); };
  }
  connect();

  function sendScores(){
    ws.send(JSON.stringify({type:'score', scores}));
    document.getElementById('scoreArg').textContent = '🇦🇷 ' + scores.team1;
    document.getElementById('scoreEsp').textContent = '🇪🇸 ' + scores.team2;
  }

  function startQuestion(){
    document.getElementById('idleCard').style.display = 'none';
    document.getElementById('gameCard').style.display = 'flex';
    document.getElementById('gameCard').style.flexDirection = 'column';
    qIndex = 0;
    renderQuestion();
  }

  function renderQuestion(){
    currentWinner = null;
    const q = QUESTIONS[order[qIndex]];
    document.getElementById('qProgress').textContent = 'Question ' + (qIndex+1) + ' of ' + order.length;
    document.getElementById('qCat').textContent = q.cat;
    document.getElementById('qText').textContent = q.q;
    const cw = document.getElementById('qChoices');
    cw.innerHTML = '';
    q.choices.forEach((c,i)=>{
      const d = document.createElement('div');
      d.className = 'choice';
      d.id = 'c'+i;
      d.textContent = String.fromCharCode(65+i) + '. ' + c;
      cw.appendChild(d);
    });
    document.getElementById('buzzState').textContent = '🔴 Buzzers armed — waiting for a team...';
    document.getElementById('buzzState').className = 'buzzstate';
    document.getElementById('revealWrap').style.display = 'none';
    document.getElementById('skipBtn').style.display = 'block';
    ws.send(JSON.stringify({type:'arm', question: {
      cat: q.cat, q: q.q, choices: q.choices,
      progress: 'Question ' + (qIndex+1) + ' of ' + order.length
    }}));
  }

  function onWinner(team){
    currentWinner = team;
    const label = team === 'team1' ? '🇦🇷 Argentina buzzed in first!' : '🇪🇸 Spain buzzed in first!';
    const bs = document.getElementById('buzzState');
    bs.textContent = label;
    bs.className = 'buzzstate ' + (team === 'team1' ? 'arg' : 'esp');
    const q = QUESTIONS[order[qIndex]];
    document.getElementById('c'+q.answer).classList.add('correct');
    document.getElementById('qFact').textContent = 'Answer: ' + q.choices[q.answer] + ' — ' + q.fact;
    document.getElementById('revealWrap').style.display = 'block';
    document.getElementById('skipBtn').style.display = 'none';
  }

  function markCorrect(){
    if(!currentWinner) return;
    const q = QUESTIONS[order[qIndex]];
    scores[currentWinner] += q.points;
    sendScores();
    nextQuestion();
  }

  function reopenBuzzer(){
    document.getElementById('revealWrap').style.display = 'none';
    document.getElementById('skipBtn').style.display = 'block';
    const q = QUESTIONS[order[qIndex]];
    document.getElementById('c'+q.answer).classList.remove('correct');
    document.getElementById('buzzState').textContent = '🔴 Buzzers reopened — waiting for a team...';
    document.getElementById('buzzState').className = 'buzzstate';
    currentWinner = null;
    ws.send(JSON.stringify({type:'arm', question: {
      cat: q.cat, q: q.q, choices: q.choices,
      progress: 'Question ' + (qIndex+1) + ' of ' + order.length
    }}));
  }

  function skipQuestion(){
    ws.send(JSON.stringify({type:'lock'}));
    nextQuestion();
  }

  function nextQuestion(){
    qIndex++;
    if(qIndex >= order.length){
      ws.send(JSON.stringify({type:'lock'}));
      document.getElementById('gameCard').style.display = 'none';
      document.getElementById('finalCard').style.display = 'flex';
      document.getElementById('finalCard').style.flexDirection = 'column';
      document.getElementById('finalArg').textContent = '🇦🇷 ' + scores.team1;
      document.getElementById('finalEsp').textContent = '🇪🇸 ' + scores.team2;
    } else {
      renderQuestion();
    }
  }
</script>
</body></html>`;

const TEAM1_HTML = teamPageHTML("team1", "Team Argentina", "#1a4a76", "#0b6e4f", "🇦🇷");
const TEAM2_HTML = teamPageHTML("team2", "Team Spain", "#7a1c1c", "#0b6e4f", "🇪🇸");

export class GameRoom {
  constructor(state, env) {
    this.state = state;
    this.sessions = [];
    this.armed = false;
    this.winner = null;
  }

  async fetch(request) {
    const upgradeHeader = request.headers.get("Upgrade");
    if (!upgradeHeader || upgradeHeader.toLowerCase() !== "websocket") {
      return new Response("Expected websocket", { status: 426 });
    }
    const url = new URL(request.url);
    const role = url.searchParams.get("role") || "guest";

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    server.accept();

    const session = { ws: server, role };
    this.sessions.push(session);

    server.addEventListener("message", (evt) => {
      let data;
      try {
        data = JSON.parse(evt.data);
      } catch (e) {
        return;
      }
      this.handleMessage(session, data);
    });

    server.addEventListener("close", () => {
      this.sessions = this.sessions.filter((s) => s !== session);
    });

    return new Response(null, { status: 101, webSocket: client });
  }

  handleMessage(session, data) {
    if (data.type === "arm" && session.role === "host") {
      this.armed = true;
      this.winner = null;
      this.broadcast({ type: "armed", question: data.question });
    } else if (data.type === "buzz" && this.armed && !this.winner) {
      this.winner = data.team;
      this.armed = false;
      this.broadcast({ type: "winner", team: data.team });
    } else if (data.type === "lock" && session.role === "host") {
      this.armed = false;
      this.winner = null;
      this.broadcast({ type: "locked" });
    } else if (data.type === "score" && session.role === "host") {
      this.broadcast({ type: "score", scores: data.scores });
    }
  }

  broadcast(msg) {
    const str = JSON.stringify(msg);
    this.sessions.forEach((s) => {
      try {
        s.ws.send(str);
      } catch (e) {
        // ignore dead sockets, they'll be cleaned up on close
      }
    });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/ws") {
      const id = env.GAME_ROOM.idFromName("main-room");
      const obj = env.GAME_ROOM.get(id);
      return obj.fetch(request);
    }
    if (url.pathname === "/" || url.pathname === "") {
      return new Response(LANDING_HTML, { headers: { "content-type": "text/html;charset=UTF-8" } });
    }
    if (url.pathname === "/host") {
      return new Response(HOST_HTML, { headers: { "content-type": "text/html;charset=UTF-8" } });
    }
    if (url.pathname === "/team1") {
      return new Response(TEAM1_HTML, { headers: { "content-type": "text/html;charset=UTF-8" } });
    }
    if (url.pathname === "/team2") {
      return new Response(TEAM2_HTML, { headers: { "content-type": "text/html;charset=UTF-8" } });
    }
    return new Response("Not found", { status: 404 });
  },
};
