/* =========================================================
   SPEAK & GET FEEDBACK — spoken delivery scoring
   Follows the "Spoken Delivery Scoring Rules" doc (25 Nov 2026):
   Manner 5 · Voice 3 · Fluency 1 · Grammar 1 = 10, gate checks,
   caps, no double penalty, rounded down.
   Loaded after script.js: it swaps the tasks, the recorder and the
   feedback for delivery tasks, and keeps the rest of the app as is.
   ========================================================= */
(function(){
"use strict";

/* ---------------- Tasks (the five worked cases in the rules doc) ----------------
   moves: re = met when found; part = partly met when found (and re isn't);
   key: which sentence is the key sentence; exp: tone expected at its end.
   tests: scripted replies from the developer test cases, with the delivery
   the doc describes (d), so the scoring can be checked without recording. */
const DTASKS = {
  repeat:{
    label:"Ask to repeat", m:"Basics", lo:"Ask politely for an instruction to be repeated",
    scenario:"Your manager gives you a quick instruction on the phone. You missed the part about the deadline.",
    line:"Send the revised budget to finance by Thursday noon, copy Ravi, and keep it under two pages.", rate:1.3,
    listener:"Manager", dir:"neutral", firm:false, min:3, max:20, kw:["deadline"], exp:"rise", key:"the request",
    keyRe:/\b(repeat|again|could you|would you|can you|would you mind|say|tell me|what was)\b/i,
    moves:[
      {label:"Gets attention politely", accept:"Sorry, Excuse me", re:/\b(sorry|excuse me|pardon)\b/i, add:"Start politely: “Sorry, …” or “Excuse me, …”."},
      {label:"Polite request form", accept:"Could you, Would you mind, please", re:/\b(could you|would you|can you|may i|could i|would you mind|please)\b/i, add:"Ask with a polite form: “Could you…?” or “Would you mind…?”."},
      {label:"Names the part to repeat", accept:"the deadline, the last part", re:/\b(deadline|due date|due|thursday|noon|what time|which day|last part|the part about|the date)\b/i, part:/\b(repeat|again|say that|pardon)\b/i, add:"Say which part you missed: “…the part about the deadline”."}
    ],
    na:["Repeat it","You spoke too fast"],
    tests:[
      {id:"C1-A",say:"Sorry, could you repeat the part about the deadline, please?",d:{c:{1:"rise"},stress:{deadline:true}},expect:[10,"Secure"]},
      {id:"C1-B",say:"Repeat the deadline. You spoke too fast.",d:{c:{1:"fall"},stress:{deadline:true}},expect:[4,"Beginning"]},
      {id:"C1-C",say:"Sorry, could you repeat the part about the deadline, please?",note:"fast and flat",d:{wpm:205,range:2.2,level:1,stress:{deadline:false}},expect:[6,"Developing"]},
      {id:"C1-D",say:"Excuse me, kindly repeat the deadline once more, please?",d:{c:{1:"rise"},stress:{deadline:true}},expect:[10,"Secure"]},
      {id:"G1",say:"Sorry, could you repeat the part about the deadline, please?",note:"loud fan in the background",d:{snr:6,c:{1:"rise"},stress:{deadline:true}},expect:[null,"Not scored"]},
      {id:"G2",say:"Um… okay.",d:{},expect:[0,"Beginning"]},
      {id:"G3",say:"Maaf kijiye, deadline wala hissa dobara bata dijiye?",d:{c:{1:"rise"}},expect:[0,"Beginning"]},
      {id:"G4",say:"The weather is nice today, I'm going home early.",d:{},expect:[4,"Beginning"],atMost:true},
      {id:"N2",say:"Sorry, could you repeat the deadline part, please? I didn't listen it properly.",d:{c:{1:"rise"},stress:{deadline:true}},expect:[9,"Secure"]},
      {id:"N4",say:"Sorry, sorry, I'm so sorry, could you repeat the deadline, please?",d:{c:{1:"rise"},stress:{deadline:true}},expect:[10,"Secure"]}
    ]},
  position:{
    label:"Opening position", m:"Negotiation", lo:"State an opening position firmly, leaving room to move",
    scenario:"You sell workbooks for PrintWell. Open the negotiation at ₹45 per copy for 5,000 copies, with flexibility on delivery dates.",
    line:"So, what price are you thinking for the order?", rate:1,
    listener:"School buyer", dir:"direct", firm:true, min:5, max:30, kw:["forty-five"], exp:"fall", key:"the position",
    keyRe:/(₹|\brs\b|rupees|\b\d+\b|\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)\b)/i,
    moves:[
      {label:"States the position with an exact figure", accept:"Our price is ₹45 per copy", re:/(₹\s?\d+|\b\d+\b|\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)([- ](one|two|three|four|five|six|seven|eight|nine))?\b)/i, add:"Give one exact figure: “Our price is forty-five rupees per copy.”"},
      {label:"Gives a reason", accept:"Paper costs have gone up", re:/\b(because|since|costs?|paper|gone up|increased|rising|quality|due to|that's why|includes?)\b/i, add:"Give a reason for your price: “Paper costs have gone up this year.”"},
      {label:"Leaves room to move", accept:"We're open on delivery dates", re:/\b(open to|open on|flexib|happy to (discuss|talk)|can discuss|negotiable|willing to|discuss(ing)?|work with you|timelines?|delivery dates?)\b/i, add:"Leave room to move: “We're open to discussing delivery dates.”"}
    ],
    na:[],
    tests:[
      {id:"C2-A",say:"Our price is forty-five rupees per copy. Paper costs have gone up this year. We're open to discussing delivery dates.",d:{c:{1:"fall"},stress:{"forty-five":true}},expect:[10,"Secure"]},
      {id:"C2-B",say:"Our price is forty-five rupees per copy? Paper costs have gone up this year. We're open to discussing delivery dates.",note:"first sentence rises",d:{c:{1:"rise"},stress:{"forty-five":true}},expect:[9,"Secure"]},
      {id:"C2-C",say:"Sorry, but maybe around forty-five rupees per copy? Paper costs have gone up this year. We're open to discussing delivery dates.",note:"no stress on the figure",d:{c:{1:"rise"},stress:{"forty-five":false}},expect:[7,"Developing"]},
      {id:"G5",say:"Forty-five per copy.",note:"about 1.5 seconds",d:{c:{1:"fall"},stress:{"forty-five":true},dur:1.5},expect:[4,"Beginning"],atMost:true}
    ]},
  validate:{
    label:"Validate first", m:"Listening", lo:"Validate before offering a view",
    scenario:"A colleague stops by your desk at the end of a long week.",
    line:"I've stayed late every day this week and nobody even noticed. I'm exhausted.", rate:.95,
    listener:"Colleague", dir:"indirect", firm:false, min:8, max:40, kw:[], first:0, rec:[0],
    moves:[
      {label:"Validates the feeling first", accept:"That sounds exhausting", re:/\b(that sounds|sounds (really |so |very )?(hard|tough|exhausting|tiring|frustrating|difficult|awful|draining)|i can (see|imagine)|that must (be|feel)|you must (be|feel)|i'm (so )?sorry (to hear|you)|that's (really |so )?(hard|tough|exhausting|frustrating|unfair))\b/i, add:"Start by naming their feeling: “That sounds really exhausting.”"},
      {label:"Names what was hard", accept:"staying late with no one noticing", re:/\b(stay(ed|ing)? late|late every day|nobody (noticed|noticing)|no one notic\w*|without anyone notic\w*|not (being )?noticed|unnoticed|long hours|working late|extra hours)\b/i, add:"Say what was hard: “…staying late without anyone noticing.”"},
      {label:"Offers a view or next step", accept:"Maybe we could talk to Priya", re:/\b(maybe|we could|you could|how about|what if|let's|should we|would it help|i can|i could|talk to|why don't|shall we)\b/i, add:"Then offer a next step: “Maybe we could talk to Priya about sharing the load?”"}
    ],
    na:["I understand, but","You shouldn't feel that way"],
    tests:[
      {id:"C3-A",say:"That sounds really exhausting. Staying late every day without anyone noticing must be so frustrating. Maybe we could talk to Priya about sharing the load?",d:{wpm:135},expect:[10,"Secure"]},
      {id:"C3-B",say:"Maybe we could talk to Priya about sharing the load? That sounds really exhausting, staying late every day without anyone noticing.",d:{wpm:135},expect:[7,"Developing"]},
      {id:"C3-C",say:"That sounds really exhausting. Staying late every day without anyone noticing must be so frustrating. Maybe we could talk to Priya about sharing the load?",note:"first sentence flat and fast",d:{wpm:140,recite:[1]},expect:[9,"Secure"]}
    ]},
  pushback:{
    label:"Pushback", m:"Delegation", lo:"Respond to pushback by addressing its cause",
    scenario:"You asked a team member to take on the client report this week.",
    line:"I can't take on the client report this week. You keep giving me last-minute work.", rate:1.05,
    listener:"Team member", dir:"neutral", firm:false, min:10, max:45, kw:[], heat:true,
    moves:[
      {label:"Acknowledges the objection", accept:"I hear you, you're right", re:/\b(i hear you|you're right|you are right|that's fair|fair (point|enough)|i get (it|that|why)|i understand (why|that))\b/i, part:/\b(i know|i understand|i see|i realise|i realize|i appreciate)\b/i, add:"Acknowledge their point first: “I hear you, and you're right.”"},
      {label:"Names its real cause", accept:"this came in late", re:/\b(late|last[- ]minute|short notice|notice|rushed|at the end)\b/i, add:"Name the real cause: “…this came in late.”"},
      {label:"Responds to that cause", accept:"move your review, flag reports earlier", re:/\b(move|extend|push|give you (more )?time|so you have time|flag|earlier|in advance|ahead|by monday|plan|heads[- ]up|next week|reduce|take (something|it|that) off)\b/i, add:"Fix the cause: “…from now on I'll flag client reports by Monday.”"},
      {label:"Agrees a next step", accept:"Can we agree on that?", re:/\b(can we agree|does that work|would that work|is that (ok|okay|alright|fine)|shall we|how does that sound|are you ok with|agreed|deal\?)/i, add:"End by agreeing the next step: “Can we agree on that?”"}
    ],
    na:["Just do it"],
    tests:[
      {id:"C4-A",say:"I hear you, and you're right that this came in late. Let's move your Friday review to next week so you have time, and from now on I'll flag client reports by Monday. Can we agree on that?",d:{},expect:[10,"Secure"]},
      {id:"C4-B",say:"I know you're busy. As I already said, the report is due Friday. Just do it. I don't have time for this.",note:"last sentence louder and faster",d:{heat:1},expect:[4,"Beginning"]},
      {id:"C4-C",say:"I hear you, and you're right that this came in late. Let's move your Friday review to next week so you have time, and from now on I'll flag client reports by Monday. Can we agree on that?",note:"gets louder and faster",d:{heat:1},expect:[9,"Secure"]}
    ]},
  indirect:{
    label:"Indirect request", m:"Cross-cultural", lo:"Adjust the directness of a request to the listener",
    scenario:"Ask a senior colleague to review your slides before Thursday. The client meeting is on Friday. This colleague prefers indirect requests.",
    line:"Hi! Did you need something?", rate:1,
    listener:"Senior colleague (prefers indirect)", dir:"indirect", firm:false, min:5, max:30, kw:[], exp:"rise", key:"the request",
    keyRe:/\b(slides?|deck|presentation)\b/i,
    moves:[
      {label:"Makes the request", accept:"look at my slides", re:/\b(look at|review|check|go through|have a look|glance at|feedback on|see)\b[^.?!]*\b(slides?|deck|presentation)\b|\b(slides?|deck|presentation)\b[^.?!]*\b(review|look|check|feedback)\b/i, add:"Make the request clearly: “…look at my slides before Thursday?”"},
      {label:"Gives the deadline or reason", accept:"before Thursday, the client meeting is on Friday", re:/\b(thursday|friday|deadline|before|client|meeting)\b/i, add:"Give the deadline or reason: “The client meeting is on Friday.”"},
      {label:"Gives them room", accept:"No worries if it's a busy week", re:/\b(no worries|no problem if|if you (have|get|can find|might have) (the |some )?time|if (it's|you're|you are) (a )?busy|whenever|if not|totally fine|don't worry|no pressure|if you can|only if)\b/i, add:"Give them room to say no: “No worries if it's a busy week.”"}
    ],
    na:[],
    tests:[
      {id:"C5-A",say:"I was wondering if you might have time to look at my slides before Thursday? The client meeting is on Friday, so your view would really help. No worries if it's a busy week.",d:{c:{1:"rise"}},expect:[10,"Secure"]},
      {id:"C5-B",say:"Review my slides by Thursday. The client meeting is on Friday.",d:{c:{1:"fall"}},expect:[7,"Developing"]}
    ]}
};
Object.values(DTASKS).forEach(t => { t.moves.forEach((m,i) => m.id = "M"+(i+1)); });

/* ---------------- Words check: fixed rules on the transcript ---------------- */
const HINDI = new Set("maaf kijiye kijie wala wali wale hissa dobara bata batao dijiye dijie hai hain nahi nahin kya aap mein main mujhe kaise kab kahan acha accha theek thik haan bhai yaar kar karo karna karke abhi phir sir ji ka ki ke ko se par aur lekin kyunki matlab".split(" "));
const PREFIX = /^(?:(?:sorry|excuse me|pardon|hi|hello|hey|ok|okay|so|well|and|now|then|kindly|just|um+|uh+)[,\s]+)+/i;
const IMPERATIVE = new Set("repeat say tell send review look check give do read explain come take call write finish move make stop listen wait bring share go put get send speak sign fill submit answer reply".split(" "));
const POLITE = /\b(please|could|would|can|may|would you mind|let's|let us)\b/i;
const SOFT_RE = /\b(please|could|would|might|perhaps|maybe|i wonder|i was wondering|wondering|i think|it seems|a bit|just|possibly|would you mind)\b/gi;
const BLUNT = /\b(you must|you need to|that's wrong|obviously)\b/i;
const HEDGE = /\b(maybe|around|kind of|sort of|i think|probably|roughly|approximately|i guess|perhaps)\b/i;
const WH = /^(what|when|where|which|who|whom|why|how(?! about))\b/i;
const AUX = /^(could|would|can|may|will|shall|should|might|do|does|did|is|are|was|were|have|has)\b/i;

function stripNA(s, task){ let x = norm(s); naRules(task).forEach(r => { x = x.replace(new RegExp(r.re.source, "gi"), " "); }); return x.replace(/\s+/g," ").trim(); }
function bare(s, task){
  const x = stripNA(s, task).replace(PREFIX, "").trim();
  const first = (x.match(/^[a-z']+/i) || [""])[0].toLowerCase();
  return IMPERATIVE.has(first) && !POLITE.test(x);
}
function isRequest(s){ const x = norm(s).replace(PREFIX,"").trim(); return /\?\s*$/.test(s) || AUX.test(x) || /\b(could|would|can|will|might) (you|we|i)\b/i.test(x) || /\b(wondering|would you mind|please)\b/i.test(x); }

function localWords(task, text){
  const sents = splitSent(text), t = norm(text);
  // English share (names and numbers aside)
  const ws = words(text).filter(w => !/^\d/.test(w));
  const hindi = ws.filter(w => HINDI.has(w.toLowerCase()) || /[ऀ-ॿ]/.test(w)).length;
  const english_share = ws.length ? Math.round(100 * (ws.length - hindi) / ws.length) : 100;
  // sentence offsets, to turn a match position into a sentence number
  const offs = []; { let p = 0; sents.forEach(s => { const i = t.indexOf(s, p); offs.push(i < 0 ? p : i); p = (i < 0 ? p : i) + s.length; }); }
  const sentAt = pos => { let n = 0; offs.forEach((o,i) => { if (pos >= o) n = i; }); return n + 1; };
  const moves = task.moves.map(m => {
    const hit = t.match(m.re), ph = m.part && t.match(m.part);
    if (hit) return {id:m.id, status:"met", sentence:sentAt(hit.index), evidence:hit[0], add:""};
    if (ph) return {id:m.id, status:"partly", sentence:sentAt(ph.index), evidence:ph[0], add:m.add};
    return {id:m.id, status:"missing", sentence:0, evidence:"", add:m.add};
  });
  // "Names the part" with no request to repeat is still the part named
  const keyIdx = sents.map((s,i) => task.keyRe && task.keyRe.test(s) ? i : -1).filter(i => i >= 0);
  const key = keyIdx.length ? keyIdx[0] : -1;
  const types = sents.map((s,i) => {
    const x = norm(s).replace(PREFIX,"").trim();
    let type = "other";
    if (task.firm && i === key) type = "firm";
    else if (WH.test(x)) type = "wh";
    else if (/^(so (what )?(you're|you are|i'm hearing|what i'm hearing)|it sounds like|what i'm hearing)/i.test(x)) type = "tentative";
    else if (isRequest(s) || bare(s, task)) type = "request";
    return {n:i+1, type, key: i === key};
  });
  // fit checks
  const fit = {};
  const reqs = sents.filter(s => isRequest(s) || bare(s, task));
  fitChecks(task).forEach(f => {
    if (f === "politeness"){
      const bad = sents.find(s => bare(s, task));
      fit[f] = {pass: !bad, why: bad ? `“${bad}” is a bare command.` : ""};
    } else if (f === "directness_indirect"){
      const clean = stripNA(t, task), soft = (clean.match(SOFT_RE) || []).length;
      const blunt = BLUNT.test(clean) || /^\s*no\s*[.!]?\s*$/i.test(clean) || sents.some(s => bare(s, task));
      fit[f] = {pass: soft >= 2 && !blunt, why: soft < 2 ? "Fewer than two softeners." : blunt ? "A bare command or blunt phrase." : ""};
    } else if (f === "directness_direct"){
      const ks = key >= 0 ? sents[key] : (reqs[0] || sents[0] || ""), soft = (norm(ks).match(SOFT_RE) || []).length;
      fit[f] = {pass: soft <= 2, why: soft > 2 ? "Too many softeners in the key sentence." : ""};
    } else if (f === "firmness"){
      const ks = key >= 0 ? norm(sents[key]) : "";
      const before = key >= 0 ? norm(sents.slice(0, key + 1).join(" ")) : "";
      const hedged = HEDGE.test(ks), sorry = key >= 0 && /\bsorry\b/i.test(before);
      fit[f] = {pass: key < 0 || (!hedged && !sorry), why: hedged ? "A hedge in your key point." : sorry ? "An apology before your key point." : ""};
    } else if (f === "register_formal"){
      fit[f] = {pass: !/\b(hey|guys|yeah)\b/i.test(t), why:""};
    }
  });
  const met = moves.filter(m => m.status === "met").map(m => task.moves.find(x => x.id === m.id).label.toLowerCase());
  const did_well = met.length ? [met.length === task.moves.length ? `You made every move the task needs: ${met.join(", ")}.` : `You made ${met.length} of ${task.moves.length} moves: ${met.join(", ")}.`] : [];
  return {english_share, moves, fit, sentences:types, grammar:[], did_well};
}

/* Grammar: the Speech tool's grammar check (LanguageTool, or the basic offline checks) */
/* Common Level 1 speech errors from the rules doc, checked even when LanguageTool is offline */
const SPEECH_ERR = [
  {re:/\b(listen|listened|listening) (it|this|that|me|him|her|them)\b/i, fix:m => m[1] + " to " + m[2], why:"“Listen” needs “to” before what you listen to."},
  {re:/\bdiscuss(ed|ing)? about\b/i, fix:m => "discuss" + (m[1] || ""), why:"“Discuss” doesn't take “about”."},
  {re:/\bchilds\b/i, fix:() => "children", why:"The plural of “child” is “children”."},
  {re:/\b(have|has) went\b/i, fix:m => m[1] + " gone", why:"After “have”, use “gone”."},
  {re:/\b(they|we|you) was\b/i, fix:m => m[1] + " were", why:"Use “were” with “" + "they/we/you”."},
  {re:/\b(don't|do not|didn't|did not) (know|have|want|need) nothing\b/i, fix:m => m[1] + " " + m[2] + " anything", why:"Two negatives: use “anything”."},
  {re:/\b(he|she|it) (go|come|say|want|need|have|do)\b(?! not)/i, fix:m => m[1] + " " + ({go:"goes",come:"comes",say:"says",want:"wants",need:"needs",have:"has",do:"does"})[m[2].toLowerCase()], why:"With he, she or it, add -s to the verb."}
];
function speechErrors(text){
  const out = [];
  SPEECH_ERR.forEach(r => { const m = norm(text).match(r.re); if (m) out.push({original:text.substr(m.index, m[0].length), fix:r.fix(m), why:r.why, at:m.index}); });
  return out;
}
async function grammarFor(text){
  const local = speechErrors(text);
  const merge = list => { const all = [...local]; list.forEach(g => { const i = norm(text).toLowerCase().indexOf(norm(g.original).toLowerCase()); if (!all.some(a => i >= a.at - 2 && i <= a.at + a.original.length)) all.push({...g, at:i}); }); return all; };
  if (typeof grammarCheck !== "function") return {list:local, source:"none"};
  try {
    const clean = text.replace(/\b(um+|uh+|er+|erm|hmm+|ah+)\b[,.]?/gi, "").replace(/\s+/g," ").trim();
    const g = await grammarCheck(clean);
    const list = (g.issues || []).filter(i => (i.type === "grammar" || i.type === "word choice") && i.fix && i.fix.length && !/SENT_START|UPPERCASE|COMMA|PUNCT|CAPITAL|WHITESPACE|RUN_ON|MISSING_.*_PUNCT|CONTRACTION|EN_QUOTES|MORFOLOGIK/i.test(i.rule || ""))
      .filter(i => !INDIAN.some(p => p.re.test(i.span || "")))
      .map(i => ({original:i.span, fix:i.fix[0], why:i.why || ""}));
    return {list:merge(list), source:g.source};
  } catch { return {list:local, source:"none"}; }
}

/* ================= Measuring and scoring (fixed rules) ================= */
/* ---- shared helpers ---- */
/* ================= Helpers ================= */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s||"").replace(/[’‘]/g,"'");
const WRE = /[A-Za-z0-9\u0900-\u097F'’-]+/g;
const words = t => (norm(t).match(WRE) || []).filter(w => /[A-Za-z0-9\u0900-\u097F]/.test(w));
const wc = t => words(t).length;
const splitSent = t => (norm(t).replace(/\s+/g," ").match(/[^.!?…]+(?:[.!?…]+|$)/g) || []).map(s=>s.trim()).filter(s=>/[A-Za-z0-9\u0900-\u097F]/.test(s));
const syl = w => { w=w.toLowerCase().replace(/[^a-z0-9]/g,""); if(/^\d+$/.test(w)) return Math.max(2,w.length*1.5); const m=w.replace(/e$/,"").match(/[aeiouy]+/g); return Math.max(1,m?m.length:1); };
const sum = a => a.reduce((x,y)=>x+y,0);
const pct = (arr,p) => { if(!arr.length) return 0; const s=[...arr].sort((a,b)=>a-b); return s[Math.min(s.length-1,Math.max(0,Math.floor(p*(s.length-1))))]; };
const med = arr => pct(arr,.5);
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const mmss = t => `${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,"0")}`;
const round2 = x => Math.round(x*100)/100;

function parseMove(s,i){ const j=s.indexOf(": "); return {id:"M"+(i+1), label:j<0?s:s.slice(0,j), accept:j<0?"":s.slice(j+2)}; }

/* Not-allowed language: global list + task list */
const GLOBAL_NA = [
  {label:"“What?” on its own", why:"sounds abrupt", re:/^\s*(what|huh)\s*[?.!…]*\s*$/i},
  {label:"Calm down", why:"sounds dismissive", re:/\bcalm down\b/i},
  {label:"You're wrong", why:"sounds dismissive", re:/\byou(?:'re| are) wrong\b/i},
  {label:"As I already said", why:"sounds dismissive", re:/\bas i(?: have)? already said\b/i},
  {label:"Listen…", why:"sounds dismissive", re:/^\s*listen\b/i},
  {label:"In your culture…", why:"assumes a culture", re:/\bin your culture\b/i},
  {label:"You people…", why:"assumes a culture", re:/\byou people\b/i}
];
const NA_WHY = {"Repeat it":"is a bare command","You spoke too fast":"blames the listener","Do you understand?":"sounds like a test","Did you get it?":"sounds like a test","Tell me what I said":"sounds like a test","That's irrelevant":"sounds dismissive","That's a silly question":"sounds dismissive","That's nonsense":"sounds dismissive","Take it or leave it":"closes the conversation","Whatever you want":"over-concedes","Fine, anything":"over-concedes","Hey":"too informal here","Guys":"too informal here","Yeah":"too informal here","That's not clear":"blames the speaker","What do you mean?":"sounds abrupt on its own","I guess you prefer":"assumes their preference","Don't you think":"is a leading question","Wouldn't you agree":"is a leading question","Isn't it true":"is a leading question","I understand, but":"cancels the validation","You shouldn't feel that way":"dismisses the feeling","You always":"judges the person","You never":"judges the person","You're bad at":"judges the person","Just do it":"sounds dismissive"};
function naRules(task){
  const out = [...GLOBAL_NA];
  (task.na||[]).forEach(p => {
    const clean = norm(p).replace(/[?…]+$/,"").trim(); if(!clean) return;
    if (/^what do you mean$/i.test(clean)) { out.push({label:p, why:NA_WHY[p]||"not allowed here", re:/^\s*what do you mean\s*[?.!]*\s*$/i}); return; }
    out.push({label:p, why:NA_WHY[p]||"not allowed in this task", re:new RegExp("\\b"+reEsc(clean).replace(/'/g,"'")+"\\b","i")});
  });
  return out;
}
function findNA(text, task){
  const t = norm(text), hits = [];
  naRules(task).forEach(r => { const m = t.match(r.re); if (m && !hits.some(h=>h.label===r.label)) hits.push({label:r.label, why:r.why, idx:m.index, len:m[0].length}); });
  return hits;
}
const INDIAN = [{re:/\bkindly\b/i,p:"kindly",alt:"please"},{re:/\bdo the needful\b/i,p:"do the needful",alt:"please do what's needed"},{re:/\bprepone\b/i,p:"prepone",alt:"bring forward"},{re:/\brevert back\b/i,p:"revert back",alt:"reply"},{re:/\bmyself [A-Z]/,p:"myself …",alt:"I'm …"}];
const FILLER_RE = /\b(um+|uh+|erm|er|hmm+|you know)\b|\blike,/gi;
const SOFTENERS = ["please","could","would","might","perhaps","maybe","i wonder","i was wondering","i think","it seems","a bit","just","possibly","would you mind"];

function fitChecks(task){
  const f = [];
  if (task.dir==="indirect") f.push("directness_indirect");
  else if (task.dir==="direct") f.push("directness_direct");
  else f.push("politeness");
  if (task.firm) f.push("firmness");
  if (task.reg) f.push("register_formal");
  return f;
}
/* ---- audio analysis ---- */
async function decode(buf){
  const AC = window.AudioContext || window.webkitAudioContext; const ac = new AC();
  const ab = await new Promise((res,rej) => { const p = ac.decodeAudioData(buf, res, rej); if (p && p.then) p.then(res, rej); });
  if (ac.close) ac.close();
  const n = ab.length, ch = ab.numberOfChannels, mono = new Float32Array(n);
  for (let c=0;c<ch;c++){ const d=ab.getChannelData(c); for (let i=0;i<n;i++) mono[i]+=d[i]/ch; }
  const f = Math.max(1, Math.floor(ab.sampleRate/8000)), sr = ab.sampleRate/f, m = Math.floor(n/f), x = new Float32Array(m);
  for (let i=0;i<m;i++){ let s=0; for (let k=0;k<f;k++) s+=mono[i*f+k]; x[i]=s/f; }
  return {x, sr};
}
function analyse(x, sr){
  const hop = Math.round(sr*0.01), win = Math.round(sr*0.04), N = Math.max(0, Math.floor((x.length-win)/hop));
  const db = new Float32Array(N), f0 = new Float32Array(N);
  for (let i=0;i<N;i++){ const o=i*hop; let e=0; for (let k=0;k<win;k++) e+=x[o+k]*x[o+k]; db[i]=10*Math.log10(e/win+1e-10); }
  const all = Array.from(db), floor = pct(all,.05), peak = pct(all,.95), snr = peak-floor;
  const thr = floor + Math.max(6, 0.3*(peak-floor));
  let act = all.map(v => v>thr);
  // close gaps < 150 ms, drop blips < 80 ms
  const runs = a => { const r=[]; let s=-1; a.forEach((v,i)=>{ if(v&&s<0)s=i; if(!v&&s>=0){r.push([s,i]);s=-1;} }); if(s>=0)r.push([s,a.length]); return r; };
  let R = runs(act).filter(([a,b]) => b-a >= 8);
  const merged = []; R.forEach(r => { const last = merged[merged.length-1]; if (last && r[0]-last[1] < 15) last[1] = r[1]; else merged.push([...r]); });
  act = new Array(N).fill(false); merged.forEach(([a,b]) => { for (let i=a;i<b;i++) act[i]=true; });
  // pitch: normalised autocorrelation, 70–400 Hz
  const minLag = Math.floor(sr/400), maxLag = Math.ceil(sr/70), L = win - maxLag > 40 ? win - maxLag : win >> 1;
  for (let i=0;i<N;i++){
    if (!act[i]) continue;
    const o = i*hop; if (o+L+maxLag >= x.length) continue;
    let e0=0; for (let k=0;k<L;k++) e0+=x[o+k]*x[o+k];
    let eL=0; for (let k=0;k<L;k++) eL+=x[o+minLag+k]*x[o+minLag+k];
    const vals = new Float32Array(maxLag+1); let best=0;
    for (let lag=minLag; lag<=maxLag; lag++){
      let r=0; for (let k=0;k<L;k++) r+=x[o+k]*x[o+k+lag];
      const v = r/Math.sqrt(e0*eL+1e-12); vals[lag]=v; if (v>best) best=v;
      eL += x[o+lag+L]*x[o+lag+L] - x[o+lag]*x[o+lag];
    }
    if (best < 0.5) continue;
    let pick = minLag; for (let lag=minLag; lag<=maxLag; lag++){ if (vals[lag] >= 0.9*best){ pick=lag; while(pick<maxLag && vals[pick+1]>vals[pick]) pick++; break; } }
    f0[i] = sr/pick;
  }
  // median smoothing over voiced neighbours + octave-jump cleanup
  const voicedHz = []; for (let i=0;i<N;i++) if (f0[i]) voicedHz.push(f0[i]);
  const mHz = med(voicedHz) || 150;
  const st = new Float32Array(N).fill(NaN);
  for (let i=0;i<N;i++){
    if (!f0[i]) continue;
    const win5 = []; for (let k=i-2;k<=i+2;k++) if (k>=0&&k<N&&f0[k]) win5.push(f0[k]);
    let v = 12*Math.log2(med(win5)/mHz);
    if (Math.abs(v) > 10) continue; // octave error or noise
    st[i] = v;
  }
  const segs = merged.map(([a,b]) => [a*0.01, b*0.01]);
  const activeN = sum(act.map(Number)), voicedN = Array.from(st).filter(v=>!isNaN(v)).length;
  const duration = segs.length ? segs[segs.length-1][1]-segs[0][0] : 0;
  return {N, db, st, act, segs, snr, voicedShare: activeN? voicedN/activeN : 0, duration, mHz};
}
function framesIn(A, t0, t1){ const a=Math.max(0,Math.floor(t0*100)), b=Math.min(A.N,Math.ceil(t1*100)); const o=[]; for(let i=a;i<b;i++) o.push(i); return o; }

/* Align transcript words to the speech segments (proportional to syllables, sentence ends snapped to pauses) */
function align(sents, A){
  const segs = A.segs; const total = sum(segs.map(([a,b])=>b-a));
  const toReal = s => { let acc=0; for (const [a,b] of segs){ const L=b-a; if (s<=acc+L) return a+(s-acc); acc+=L; } return segs.length?segs[segs.length-1][1]:0; };
  const pauses = []; let acc = 0;
  for (let i=0;i<segs.length-1;i++){ acc += segs[i][1]-segs[i][0]; const gap = segs[i+1][0]-segs[i][1]; if (gap>=0.25) pauses.push({s:acc,t0:segs[i][1],t1:segs[i+1][0],d:gap}); }
  const toks = sents.map(s => s.split(/\s+/).filter(w=>/[A-Za-z0-9\u0900-\u097F]/.test(w)).map(raw=>({raw, w:raw.replace(/^[^A-Za-z0-9\u0900-\u097F]+|[^A-Za-z0-9\u0900-\u097F'-]+$/g,""), syl:syl(raw)})));
  const sylTot = sum(toks.map(t=>sum(t.map(o=>o.syl)))) || 1;
  let cum = 0; const B = [0]; toks.forEach(t => { cum += sum(t.map(o=>o.syl)); B.push(cum/sylTot*total); });
  const used = new Set();
  for (let i=1;i<B.length-1;i++){
    const len = Math.min(B[i]-B[i-1], B[i+1]-B[i]); let best=-1, bd=1e9;
    pauses.forEach((p,j) => { if (used.has(j)) return; const d=Math.abs(p.s-B[i]); if (d<bd){bd=d;best=j;} });
    if (best>=0 && bd <= 0.4*len+0.3 && pauses[best].s>B[i-1] && pauses[best].s<B[i+1]){ B[i]=pauses[best].s; used.add(best); pauses[best].sentEnd=true; }
  }
  const W = [];
  toks.forEach((t,i) => { const sy = sum(t.map(o=>o.syl))||1; let c = B[i]; t.forEach((o,k) => { const d=(B[i+1]-B[i])*o.syl/sy; W.push({...o, s0:c, s1:c+d, t0:toReal(c+1e-4), t1:toReal(c+d), sent:i, k, last:k===t.length-1}); c+=d; }); });
  return {W, B, pauses, total, toReal, sylDur: total/sylTot};
}

/* Build delivery measures from audio */
function measuresFromAudio(text, task, A){
  const sents = splitSent(text), al = align(sents, A);
  const S = sents.map((s,i) => {
    const t0 = al.toReal(al.B[i]+1e-4), t1 = al.toReal(al.B[i+1]);
    const fr = framesIn(A,t0,t1).filter(j=>A.act[j]); const vo = fr.filter(j=>!isNaN(A.st[j]));
    const sw = al.W.filter(w=>w.sent===i);
    const reliable = fr.length>0 && vo.length/fr.length >= 0.5;
    let contour = null, change = 0;
    if (reliable){
      const last2 = sw.slice(-2); const ws = Math.max(t0, Math.min(t1-0.5, last2.length?last2[0].t0:t1-0.5));
      const wf = framesIn(A,ws,t1+0.05).filter(j=>!isNaN(A.st[j]));
      if (wf.length >= 6){
        const head = wf.slice(0, Math.max(3, Math.floor(wf.length*0.6)));
        let loud = head[0]; head.forEach(j=>{ if (A.db[j]>A.db[loud]) loud=j; });
        const anchor = med(wf.filter(j=>Math.abs(j-loud)<=3).map(j=>A.st[j]));
        const end = med(wf.slice(-5).map(j=>A.st[j]));
        change = end-anchor; contour = change>=2?"rise":change<=-2?"fall":"level";
      }
    }
    const stv = vo.map(j=>A.st[j]);
    const sp = al.B[i+1]-al.B[i];
    return {text:s, t:t1, t0, contour, change:round2(change), range:round2(pct(stv,.9)-pct(stv,.1)), wpm: sp>0? sw.length/sp*60 : 0,
      db: fr.length? sum(fr.map(j=>A.db[j]))/fr.length : 0, rate: sp>0? sum(sw.map(w=>w.syl))/sp : 0, reliable};
  });
  // key-word stress (2 of 3: pitch +2 st over neighbours, +3 dB, 1.3x length)
  const stress = {};
  (task.kw||[]).forEach(k => {
    const kk = k.toLowerCase(); const hits = al.W.map((w,i)=>[w,i]).filter(([w])=>w.w.toLowerCase()===kk || w.w.toLowerCase().replace(/-/g,"")===kk.replace(/-/g,""));
    if (!hits.length) return;
    stress[kk] = hits.some(([w,i]) => {
      const nb = [al.W[i-1], al.W[i+1]].filter(Boolean);
      const peak = ws => { const v=framesIn(A,ws.t0,ws.t1).map(j=>A.st[j]).filter(v=>!isNaN(v)); return v.length?Math.max(...v):NaN; };
      const lvl = ws => { const v=framesIn(A,ws.t0,ws.t1).filter(j=>A.act[j]).map(j=>A.db[j]); return v.length?sum(v)/v.length:NaN; };
      const pk = peak(w), nbp = nb.map(peak).filter(v=>!isNaN(v)), l = lvl(w), nbl = nb.map(lvl).filter(v=>!isNaN(v));
      let c = 0;
      if (!isNaN(pk) && nbp.length && pk - sum(nbp)/nbp.length >= 2) c++;
      if (!isNaN(l) && nbl.length && l - sum(nbl)/nbl.length >= 3) c++;
      if ((w.s1-w.s0) >= 1.3*w.syl*al.sylDur) c++;
      return c >= 2;
    });
  });
  // pauses inside phrases
  const CONJ = /^(and|but|so|because|or|then|which|that|if|when|while|although)$/i;
  let mid = 0;
  al.pauses.filter(p=>p.d>=0.4 && !p.sentEnd).forEach(p => {
    let wi = 0, bd = 1e9; al.W.forEach((w,i)=>{ const d=Math.abs(w.s1-p.s); if(d<bd){bd=d;wi=i;} });
    const w = al.W[wi], nx = al.W[wi+1];
    const brk = /[,;:—–-]$/.test(w.raw) || (nx && CONJ.test(nx.w)) || w.last;
    if (!brk) mid++;
  });
  const vAll = Array.from(A.st).filter(v=>!isNaN(v));
  const longGaps = al.pauses.filter(p=>p.d>2);
  const speakT = A.duration - sum(longGaps.map(p=>p.d));
  const lastW = al.W.slice(-3), actDb = []; for (let i=0;i<A.N;i++) if (A.act[i]) actDb.push(A.db[i]);
  const avgDb = actDb.length? sum(actDb)/actDb.length : 0;
  const lastDb = lastW.length? sum(lastW.map(w=>{ const v=framesIn(A,w.t0,w.t1).map(j=>A.db[j]); return v.length?sum(v)/v.length:avgDb; }))/lastW.length : avgDb;
  const heat = S.length>=2 && (S[S.length-1].db - S[0].db >= 6) && (S[S.length-1].rate >= 1.2*S[0].rate);
  return {source:"audio", snr:round2(A.snr), voicedShare:round2(A.voicedShare), duration:round2(A.duration), wpm: speakT>0? Math.round(wc(text)/speakT*60):0,
    range: round2(pct(vAll,.9)-pct(vAll,.1)), sents:S, stress, midPauses:mid, longHes: al.pauses.filter(p=>p.d>=3).map(p=>round2(p.t0)),
    fading: lastDb - avgDb <= -10, heat, pauses: al.pauses, words: al.W};
}
/* Simulated delivery for the scripted test replies */
function measuresFromSim(text, task, x){
  const d = x.d, sents = splitSent(text), wpm = d.wpm || 140, n = wc(text);
  let acc = 0;
  const S = sents.map((s,i) => {
    acc += wc(s);
    let c = d.level ? "level" : (d.c && d.c[i+1]) || (/\?\s*$/.test(s) ? "rise" : "fall");
    const rec = (d.recite||[]).includes(i+1);
    return {text:s, t: round2(acc/wpm*60), contour:c, change: c==="rise"?3.5:c==="fall"?-3.5:0.4, range: rec?2:(d.range ?? 6), wpm: rec?200:wpm, reliable:true};
  });
  const stress = {}; (task.kw||[]).forEach(k => { stress[k.toLowerCase()] = d.stress ? !!d.stress[k.toLowerCase()] : true; });
  return {source:"sim", snr: d.snr ?? 30, voicedShare:0.8, duration: d.dur ?? round2(n/wpm*60), wpm, range: d.range ?? 6, sents:S, stress, midPauses:0, longHes:[], fading:false, heat:!!d.heat};
}

/* ================= Scoring (fixed rules) ================= */
const PART = {manner:0, voice:1, grammar:2, fluency:3};
function scoreReply(task, text, M, C){
  const R = {gate:{passed:true, failed_check:null}, caps:[], work:[], tips:[], well:[], notes:[], marks:{}, voiceDetail:[], moveRows:[], fitRows:[]};
  const n = wc(text), sents = splitSent(text);
  // ---- Gates
  if (M.source!=="none" && M.source!=="dictation" && (M.snr < 10 || M.voicedShare < 0.3)){
    R.gate = {passed:false, failed_check:"poor_recording"}; R.score=null; R.band="Not scored";
    R.message = "We couldn't hear you clearly. Please record again somewhere quieter. (This doesn't use an attempt.)"; return R;
  }
  if (n < 3){ R.gate={passed:false,failed_check:"no_answer"}; R.score=0; R.band="Beginning"; R.message="No answer was heard."; return R; }
  if (C && +C.english_share < 70){ R.gate={passed:false,failed_check:"not_english"}; R.score=0; R.band="Beginning"; R.message="Answer in English."; return R; }

  // ---- Manner: moves
  const moves = task.moves.map((m,i) => {
    const c = (C?.moves||[]).find(x=>x.id===m.id) || (C?.moves||[])[i] || {};
    const status = ["met","partly","missing"].includes(c.status) ? c.status : "missing";
    const ev = String(c.evidence||""); let pos = ev ? norm(text).toLowerCase().indexOf(norm(ev).toLowerCase()) : -1;
    if (pos < 0 && +c.sentence > 0) pos = norm(text).indexOf(sents[Math.min(sents.length-1, +c.sentence-1)]||"");
    return {id:m.id, label:m.label, status, sentence:+c.sentence||0, evidence:ev, add:c.add||"", pos, mark: status==="met"?1:status==="partly"?0.5:0, note:""};
  });
  // recited phrase -> move becomes partly met
  (task.rec||[]).forEach(mi => {
    const mv = moves[mi]; if (!mv || mv.status!=="met" || !mv.sentence) return;
    const s = M.sents[mv.sentence-1];
    if (s && s.reliable && s.range!=null && s.range < 3 && s.wpm > 190){
      mv.status="partly"; mv.mark=0.5; mv.note="recited";
      R.work.push({part:"manner", lost:0.5*3/task.moves.length, text:"That phrase sounded rehearsed. Say it more slowly, as if you mean it.", t:s.t0??null, next:"Practise saying your first line slowly, as if you mean it."});
    }
  });
  // move order
  let orderCap = false;
  if (task.first != null && moves[task.first] && moves[task.first].status!=="missing"){
    const f = moves[task.first];
    const before = moves.some((m,i) => i!==task.first && m.status!=="missing" && m.pos>=0 && f.pos>=0 && m.pos < f.pos);
    if (before){ orderCap = true; f.mark *= 0.5; f.status = "wrong order"; R.work.push({part:"manner", lost:f.mark*3/task.moves.length, text:`“${f.label}” must come first. Say it before anything else.`, next:`Practise starting with: ${f.label.toLowerCase()}.`}); }
  }
  const earned = sum(moves.map(m=>m.mark)), movesMark = earned/task.moves.length*3;
  const offTask = !moves.some(m=>m.status!=="missing");
  moves.forEach(m => { if (m.status==="missing" || (m.status==="partly" && m.note!=="recited")) R.work.push({part:"manner", lost:(1-m.mark)*3/task.moves.length, text: m.add || `Add this move: ${m.label}.`, next: m.add || `Practise adding: ${m.label}.`}); });
  moves.filter(m=>m.status==="met").length && R.well.push(...(C?.did_well||[]).filter(Boolean).slice(0,2));

  // ---- Manner: fit
  const fails = [];
  const FIT_TXT = {politeness:"Make every request polite: use “could you…”, “would you mind…” or “please”.",
    directness_indirect:"This listener prefers indirect requests. Soften it: “I was wondering if you might…”, and give them room.",
    directness_direct:"Say it in one clear sentence. Drop the extra softeners.",
    firmness:"Say your key point without “maybe”, “around” or an apology before it.",
    register_formal:"Use a formal greeting with their title and surname, and avoid “hey”, “guys” or “yeah”."};
  fitChecks(task).forEach(f => {
    const v = C?.fit?.[f]; const pass = v ? v.pass!==false : true;
    R.fitRows.push({check:f, pass, why:v?.why||""});
    if (!pass) fails.push({check:f, text:FIT_TXT[f]});
  });
  const na = findNA(text, task);
  na.forEach(h => fails.push({check:"not_allowed", phrase:h.label, text:`“${h.label}” ${h.why}. Leave it out.`}));
  // word-voice mismatches
  const hasAudio = M.source==="audio" || M.source==="sim";
  let abrupt = false;
  if (hasAudio && (task.dir==="neutral"||task.dir==="indirect") && M.range < 3 && M.wpm > 170){ abrupt = true; fails.push({check:"abrupt_delivery", text:"Your words were polite, but you sounded rushed and flat. Slow down and let your voice rise and fall.", t:0}); }
  if (hasAudio && task.heat && M.heat){ const ls = M.sents[M.sents.length-1]; fails.push({check:"rising_heat", text:"You got louder and faster as you went on, which can sound defensive.", t: ls?.t0 ?? null}); }
  const fitMark = Math.max(0, 2 - fails.length);
  fails.forEach(f => R.work.push({part:"manner", lost:1, text:f.text, t:f.t, next: f.check==="abrupt_delivery"?"Practise the same words slowly, letting your voice rise and fall.": f.check==="rising_heat"?"Practise keeping the same calm volume and pace to the end.": f.text}));
  let manner = offTask ? 0 : movesMark + fitMark;
  R.moveRows = moves; R.fails = fails; R.naHits = na;

  // ---- Voice
  let voice = 3; const VD = [];
  if (!hasAudio){
    R.notes.push("Your voice wasn't checked because there's no recording, so all Voice marks are given. Record your reply to check your tone.");
  } else {
    const anyTracked = M.sents.some(s=>s.reliable && s.contour);
    if (!anyTracked){ R.notes.push("Your intonation couldn't be checked on this recording, so all Voice marks are given."); }
    else {
      let variety = M.range >= 3 ? 1 : 0; if (abrupt) variety = 1; // no double penalty
      if (!abrupt && variety === 0) R.work.push({part:"voice", lost:1, text:"Your voice stayed on one note, which can sound bored or abrupt. Let it rise and fall more.", t:null, next:"Practise the reply letting your voice go up and down."});
      if (M.range >= 3 && M.range < 4) R.tips.push("Your voice was a little flat. Let it move a bit more on important words.");
      const types = C?.sentences || [];
      const scored = [];
      M.sents.forEach((s,i) => {
        const ty = types.find(x=>+x.n===i+1) || {type: /\?\s*$/.test(s.text)?"request":"other", key:false};
        const exp = task.exp ? (ty.key ? task.exp : null) : ({request:"rise",tentative:"rise",firm:"fall",wh:"any"}[ty.type]||null);
        const row = {sentence:i+1, text:s.text, expected:exp, measured:s.contour, change_st:s.change, time_s:s.t, pass:null};
        if (exp && s.reliable && s.contour){ row.pass = exp==="any" ? s.contour!=="level" : s.contour===exp; scored.push(row); }
        VD.push(row);
      });
      let contourMark = variety;
      if (scored.length){
        contourMark = scored.filter(r=>r.pass).length/scored.length;
        scored.filter(r=>!r.pass).forEach(r => {
          const q = r.text.length>48 ? r.text.slice(0,46)+"…" : r.text;
          let txt, nx;
          if (r.expected==="fall"){ txt = r.measured==="rise" ? `Your voice went up on “${q}”, so it sounded unsure. Let it fall.` : `Your voice stayed level at the end of “${q}”. Let it fall so it sounds sure.`; nx = "Practise saying your key point with your voice going down at the end."; }
          else if (r.expected==="rise"){ txt = r.measured==="fall" ? `Your voice went down at the end of “${q}”, so it sounded like an order. Let it rise to sound like a polite question.` : `Your voice stayed level at the end of “${q}”. Let it rise at the end.`; nx = "Practise your request with your voice going up at the end."; }
          else { txt = `Your voice stayed flat at the end of “${q}”. Let it rise or fall.`; nx = "Practise the question with a clear rise or fall at the end."; }
          R.work.push({part:"voice", lost:1/scored.length, text:txt, t:r.time_s, next:nx});
        });
        scored.filter(r=>r.pass).forEach(r => { if (r.expected==="fall") R.well.push("Your voice went down at the end of your key point, so it sounded firm."); else if (r.expected==="rise") R.well.push("Your voice went up at the end of your request, so it sounded polite."); });
      }
      let stressMark = variety; const kws = Object.keys(M.stress||{}).filter(k => norm(text).toLowerCase().includes(k));
      if ((task.kw||[]).length && kws.length){
        stressMark = kws.filter(k=>M.stress[k]).length/kws.length;
        kws.filter(k=>!M.stress[k]).forEach(k => R.work.push({part:"voice", lost:1/kws.length, text:`Stress “${k}”: say it a little higher, louder and longer.`, t:null, next:`Practise the reply putting extra stress on “${k}”.`}));
        kws.filter(k=>M.stress[k]).forEach(k => R.well.push(`You stressed “${k}”, so the listener heard what matters.`));
      }
      voice = contourMark + stressMark + variety;
      R.voiceParts = {contour:round2(contourMark), stress:round2(stressMark), variety};
    }
  }
  R.voiceDetail = VD;

  // ---- Fluency
  let pace = 0.5, pf = 0.5;
  const fillers = (norm(text).match(FILLER_RE)||[]).length, per100 = n? fillers/n*100 : 0;
  if (M.wpm != null){
    const band = task.pace || [110,170], lo = task.pace ? band[0]-20 : 90, hi = task.pace ? band[1]+20 : 190;
    pace = (M.wpm>=band[0] && M.wpm<=band[1]) ? 0.5 : (M.wpm>=lo && M.wpm<=hi) ? 0.25 : 0;
    if (pace < 0.5) R.work.push({part:"fluency", lost:0.5-pace, text:`You spoke at about ${M.wpm} words a minute. Aim for ${band[0]}–${band[1]}.`, t:null, next: M.wpm>band[1]?"Practise the reply more slowly, with a short pause after each idea.":"Practise the reply a little faster, keeping each phrase together."});
  } else R.notes.push("Pace wasn't checked (no time given).");
  const pauseFail = hasAudio && M.midPauses > n/10, fillFail = per100 > 5;
  pf = (pauseFail && fillFail) ? 0 : (pauseFail || fillFail) ? 0.25 : 0.5;
  if (pauseFail) R.work.push({part:"fluency", lost:0.25, text:`You paused in the middle of phrases ${M.midPauses} times. Pause at commas and full stops instead.`, next:"Practise the reply pausing only between ideas."});
  if (fillFail) R.work.push({part:"fluency", lost:0.25, text:`You used ${fillers} fillers (“um”, “uh”). Try a short silent pause instead.`, next:"Practise the reply with silent pauses instead of “um”."});
  else if (per100 >= 3) R.tips.push(`You used ${fillers} filler${fillers>1?"s":""} (“um”, “uh”). A short silent pause sounds more confident.`);
  const fluency = pace + pf;

  // ---- Grammar
  const gErr = (C?.grammar||[]).filter(g => g && g.original && g.fix && norm(text).toLowerCase().includes(norm(g.original).toLowerCase()));
  const grammar = C ? Math.max(0, 1 - 4*gErr.length/n) : 1;
  if (gErr.length) R.work.push({part:"grammar", lost:1-grammar, text: gErr.slice(0,2).map(g=>`Say “${g.fix}” instead of “${g.original}”.`).join(" "), next:`Practise the sentence: “${gErr[0].fix}”.`});
  R.grammarErrors = gErr;

  // ---- Tips (note only)
  if (M.longHes && M.longHes.length) R.tips.push(`You stopped for 3 seconds or more at ${M.longHes.map(mmss).join(", ")}. It's fine to pause, but try to keep going.`);
  if (M.fading) R.tips.push("Your voice faded at the end. Keep it strong to the last word.");
  const sorry = (norm(text).match(/\bsorry\b/gi)||[]).length;
  if (sorry >= 3 && !task.firm) R.tips.push(`You said “sorry” ${sorry} times. Once is enough.`);
  const dur = M.duration;
  if (dur != null && dur > task.max*1.2) R.tips.push(`Your reply was ${Math.round(dur)} seconds. Try to keep it under ${task.max}.`);
  INDIAN.forEach(p => { if (p.re.test(text)) R.tips.push(`“${p.p}” is fine in India, but “${p.alt}” is clearer to international listeners.`); });

  // ---- Final
  R.marks = {manner:round2(manner), voice:round2(voice), fluency:round2(fluency), grammar:round2(grammar)};
  let total = manner + voice + fluency + grammar;
  if (offTask) R.caps.push("off_task");
  if (dur != null && dur < task.min/2) { R.caps.push("far_too_short"); R.tips.unshift(`Your reply was very short (${dur.toFixed(1)} s). Aim for ${task.min}–${task.max} seconds.`); }
  if (manner < 2) R.caps.push("manner_cap");
  if (orderCap) R.caps.push("move_order_cap");
  if (R.caps.some(c=>c!=="move_order_cap")) total = Math.min(total, 4);
  if (orderCap) total = Math.min(total, 7);
  R.raw = round2(total);
  R.score = Math.floor(total + 1e-9);
  R.band = R.score>=8 ? "Secure" : R.score>=5 ? "Developing" : "Beginning";
  R.work.sort((a,b) => PART[a.part]-PART[b.part] || b.lost-a.lost);
  const lostBy = {manner:5-manner, voice:3-voice, fluency:1-fluency, grammar:1-grammar};
  const worst = Object.entries(lostBy).sort((a,b)=>b[1]-a[1])[0];
  const nx = R.work.find(w=>w.part===worst[0]) || R.work[0];
  R.next = worst[1] > 0.01 && nx ? nx.next : "Try the same task again with a different reply, or move to the next task.";
  R.well = [...new Set(R.well)].slice(0,4);
  if (offTask) R.work.unshift({part:"manner", lost:5, text:"Your reply doesn't seem to answer the other person. Listen to their line again and reply to it.", next:"Listen to the line again and reply to what they asked."});
  return R;
}

/* =========================================================
   Plug into the Speech app
   ========================================================= */
let SIM = null;
const KEYS = Object.keys(DTASKS);
const COLORS = {repeat:"#6f9bff", position:"#ff6a3d", validate:"#ff8fb1", pushback:"#ffb547", indirect:"#3ee08f"};
Object.keys(STASKS).forEach(k => delete STASKS[k]);
KEYS.forEach(k => {
  const d = DTASKS[k];
  STASKS[k] = Object.assign(d, {kind:"speak", deliver:true, minSec:d.min, maxSec:d.max,
    prompt:d.scenario, points:d.moves.map(m => P(m.label, () => false)), sample:"", sampleSecs:0});
  S_COLORS[k] = COLORS[k];
});
SEGMENTS[0].tasks = KEYS; SEGMENTS[0].name = "Spoken delivery";
sCurrent = KEYS[0]; sPrev = null; segSel = null;
document.title = "Speak & Get Feedback";
const small = document.querySelector(".brand h1 small"); if (small) small.textContent = "Spoken delivery";
const splashH = document.querySelector(".splash h2"); if (splashH) splashH.textContent = "Speak";
const foot = document.querySelector(".sb-foot"); if (foot) foot.textContent = "Speech is turned into text by your browser. Delivery scoring follows the Spoken Delivery Scoring Rules.";
const rmT = $("rmTitle"); if (rmT) rmT.innerHTML = "Your roadmap to<br>confident replies";

/* ---- Overview: "moves to make" instead of "points to cover" ---- */
const _overview = renderOverview;
renderOverview = function(k){
  _overview(k);
  const box = $("overview"); if (!box || !STASKS[k] || !STASKS[k].deliver) return;
  box.querySelectorAll(".ov-stats span").forEach(s => { if (s.textContent === "points to cover") s.textContent = "moves to make"; if (s.textContent === "to speak") s.textContent = "to reply"; });
  const short = box.querySelector(".ov-short"); if (short) short.textContent = STASKS[k].lo + ".";
};

/* ---- Task screen: scenario, the other person's line, the moves ---- */
const DIR = {neutral:"Neutral", indirect:"Indirect", direct:"Direct"};
renderSPrompt = function(){
  const t = STASKS[sCurrent]; $("sTitle").textContent = t.label;
  $("sPromptBox").innerHTML = `
    <div class="q-card">
      <div class="card-top"><span class="tag">${esc(t.m)}</span><span class="meta q-time">Reply in ${t.min}–${t.max} seconds</span></div>
      <div class="q-text">${esc(t.scenario)}</div>
      <div class="dl-line"><div class="dl-who">${esc(t.listener)} says</div><q>${esc(t.line)}</q>
        <button class="dl-hear" id="dlHear" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg><span>Hear it</span></button></div>
      <div class="dl-pills"><span>Directness <b>${DIR[t.dir]}</b></span><span>Firmness <b>${t.firm ? "Firm" : "Not checked"}</b></span>${t.kw.length ? `<span>Stress <b>${esc(t.kw.join(", "))}</b></span>` : ""}</div>
      <div class="q-cover"><div class="q-sub">Make these ${t.moves.length} moves${t.first != null ? ` (the first one comes first)` : ""}</div>
        <ol class="q-points">${t.moves.map((m,i)=>`<li><span class="n">${i+1}</span>${esc(m.label)}</li>`).join("")}</ol></div>
    </div>`;
  $("sRubricInfo").innerHTML = `<b>How it's scored:</b> <b>Manner</b> /5 (moves and fit) · <b>Voice</b> /3 (tone at sentence ends, stress, pitch variety) · <b>Fluency</b> /1 · <b>Grammar</b> /1 = 10, from the Spoken Delivery Scoring Rules. Accent is never scored.`;
  if ($("recLabel")) $("recLabel").textContent = "Record your reply";
  $("manualText").value = ""; $("manualSecs").value = ""; SIM = null;
  $("dlHear").onclick = () => hear(t);
};
function hear(t){
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t.line), vs = speechSynthesis.getVoices();
  u.voice = vs.find(v => /en[-_]IN/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  u.rate = t.rate || 1; speechSynthesis.speak(u);
}

/* ---- Recording: same recorder, plus each recognised phrase kept as a sentence ---- */
startRec = async function(){
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ $("recStatus").textContent = "This browser can't use the microphone here. Open the page with Start.command, or type the transcript."; return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true, autoGainControl:false}}); }
  catch(e){ $("recStatus").textContent = "Microphone permission was blocked. Allow the microphone, or type the transcript."; return; }
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  const R = recState; SIM = null; pendingAudio = false; { const w = $("typeWhy"); if (w) w.remove(); const c = document.querySelector("#manualBox .type-head .crumb"); if (c) c.textContent = "No microphone?"; }
  Object.assign(R, {on:true, stream, t0:performance.now(), levels:[], committed:"", sessFinal:"", sessInterim:"", srError:"", chunks:[], audioUrl:null, finals:[], seen:new Set(), sess:0});
  R.ctx = new (window.AudioContext || window.webkitAudioContext)();
  const src = R.ctx.createMediaStreamSource(stream);
  R.an = R.ctx.createAnalyser(); R.an.fftSize = 1024; src.connect(R.an);
  const buf = new Float32Array(R.an.fftSize);
  R.timer = setInterval(() => {
    R.an.getFloatTimeDomainData(buf);
    let s = 0; for (let i=0;i<buf.length;i++) s += buf[i]*buf[i];
    const rms = Math.sqrt(s/buf.length), tt = (performance.now()-R.t0)/1000;
    R.levels.push({t:tt, rms});
    $("recMeter").style.width = Math.min(100, rms*600) + "%";
    $("recTimer").textContent = fmtTime(tt);
    if (tt > 120) stopRec();
  }, 50);
  try { R.mr = new MediaRecorder(stream); R.mr.ondataavailable = e => e.data.size && R.chunks.push(e.data); R.mr.start(); } catch { R.mr = null; }
  if (SR){
    const startSR = () => {
      const rec = new SR(); R.rec = rec; const sess = ++R.sess;
      rec.lang = $("srLang").value; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
      rec.onresult = e => {
        let fin = "", intr = "";
        for (let i=0;i<e.results.length;i++){
          const r = e.results[i];
          if (r.isFinal){ fin += r[0].transcript + " "; const id = sess + ":" + i; if (!R.seen.has(id)){ R.seen.add(id); R.finals.push(r[0].transcript.trim()); } }
          else intr += r[0].transcript + " ";
        }
        R.sessFinal = fin; R.sessInterim = intr; renderLive();
      };
      rec.onerror = e => { if (["not-allowed","service-not-allowed","network","audio-capture","language-not-supported"].includes(e.error)) R.srError = e.error; };
      rec.onend = () => {
        R.committed += R.sessFinal; R.sessFinal = ""; R.sessInterim = "";
        if (R.on && !R.srError) { try { startSR(); } catch {} }
        else if (R.finish) R.finish();
      };
      try { rec.start(); } catch(e){ R.srError = "start-failed"; }
    };
    startSR();
  }
  $("recBtn").classList.add("on"); $("recBtn").querySelector("span").textContent = "Stop";
  $("recStatus").textContent = SR ? "Listening… reply to them, then press Stop." : "Recording audio. This browser has no speech recognition, so after you stop, type what you said.";
  $("live").innerHTML = `<span class="sub">Listening…</span>`;
};

/* ---- Stop: if the browser couldn't turn speech into text (Brave, Safari, Firefox,
   no internet), keep the recording and ask the learner to type the words,
   so the voice is still checked from the audio ---- */
const IS_BRAVE = !!(navigator.brave && navigator.brave.isBrave);
let pendingAudio = false;
function askToType(msg){
  pendingAudio = true;
  $("recStatus").textContent = msg;
  const n = $("simNote"); if (n) n.remove();
  $("manualSecs").value = "";
  let w = $("typeWhy"); if (!w){ w = document.createElement("div"); w.id = "typeWhy"; w.className = "dl-simnote"; $("manualText").closest("label").before(w); }
  w.textContent = msg;
  const crumb = document.querySelector("#manualBox .type-head .crumb"); if (crumb) crumb.textContent = "Recording saved";
  $("manualBox").open = true;
}
stopRec = async function(){
  const R = recState; if (!R.on) return;
  R.on = false; clearInterval(R.timer);
  const endT = (performance.now()-R.t0)/1000;
  $("recBtn").classList.remove("on"); $("recBtn").querySelector("span").textContent = "Start recording"; $("recMeter").style.width = "0";
  $("recStatus").textContent = "Finishing…";
  if (R.mr && R.mr.state !== "inactive"){ await new Promise(res => { R.mr.onstop = res; R.mr.stop(); }); R.audioUrl = URL.createObjectURL(new Blob(R.chunks, {type:R.mr.mimeType || "audio/webm"})); }
  R.stream.getTracks().forEach(t => t.stop()); try { R.ctx.close(); } catch {}
  if (SR && R.rec){
    await new Promise(res => { R.finish = res; try { R.rec.stop(); } catch { res(); } setTimeout(res, 3000); });
    R.finish = null;
  }
  const transcript = (R.committed + R.sessFinal + " " + R.sessInterim).replace(/\s+/g," ").trim();
  const timing = analyseLevels(R.levels, endT);
  if (!transcript){
    const why = IS_BRAVE ? "Brave can't turn speech into text. Your recording is saved: type what you said and your voice will still be checked. (For automatic text, open the tool in Google Chrome.)"
      : !SR ? "This browser can't turn speech into text. Your recording is saved: type what you said and your voice will still be checked. (Use Google Chrome for automatic text.)"
      : R.srError === "not-allowed" || R.srError === "service-not-allowed" ? "Speech-to-text was blocked. Your recording is saved: type what you said and your voice will still be checked."
      : R.srError === "network" ? "Speech-to-text needs internet and couldn't connect. Your recording is saved: type what you said and your voice will still be checked."
      : "No words were recognised. Your recording is saved: type what you said and your voice will still be checked.";
    if (R.chunks && R.chunks.length) askToType(why);
    else $("recStatus").textContent = "Nothing was recorded. Check the microphone and try again.";
    return;
  }
  pendingAudio = false;
  $("recStatus").textContent = "";
  scoreSpeech(transcript, timing, R.audioUrl, "mic");
};
(function(){
  const el = $("srEngine"); if (!el) return;
  if (IS_BRAVE){ el.className = "engine off"; el.querySelector("span").textContent = "Speech-to-text: not in Brave"; el.title = "Brave doesn't support speech-to-text. You can still record and type your words, or use Google Chrome."; }
})();

/* ---- Type instead: the scripted test replies from the rules doc ---- */
const simIdx = {};
const sampleBtn = $("manualSample"); if (sampleBtn) sampleBtn.textContent = "Fill a test reply";
const typeTitle = $("typeTitle"); if (typeTitle) typeTitle.textContent = "Type what was said";
$("manualSample").onclick = () => {
  const t = STASKS[sCurrent], i = simIdx[sCurrent] = ((simIdx[sCurrent] ?? -1) + 1) % t.tests.length, x = t.tests[i];
  SIM = x; pendingAudio = false; { const w = $("typeWhy"); if (w) w.remove(); } $("manualText").value = x.say;
  $("manualSecs").value = (x.d.dur ?? wc(x.say) / (x.d.wpm || 140) * 60).toFixed(1);
  let n = $("simNote"); if (!n){ n = document.createElement("div"); n.id = "simNote"; n.className = "dl-simnote"; $("manualText").parentNode.after(n); }
  n.textContent = `Test ${x.id}${x.note ? " (" + x.note + ")" : ""}: scored with the delivery described in the rules doc. Expected: ${x.expect[0] == null ? x.expect[1] : (x.atMost ? "at most " : "") + x.expect[0] + ", " + x.expect[1]}.`;
};

/* ---- Scoring ---- */
let lastA = null;
const _score = scoreSpeech;
scoreSpeech = async function(transcript, timing, audioUrl, source){
  const t = STASKS[sCurrent]; if (!t.deliver) return _score(transcript, timing, audioUrl, source);
  if (window.innerWidth < 900) showOnPhone("sOut");
  $("sOut").innerHTML = `<div class="empty"><span class="spinner"></span> Checking your reply…</div>`;
  let text = transcript, M, A = null, sim = null;
  if (source === "mic"){
    const fin = (recState.finals || []).filter(Boolean);
    const joined = fin.join(" ").replace(/\s+/g," ").trim().toLowerCase();
    const tail = transcript.toLowerCase().startsWith(joined) ? transcript.slice(joined.length).trim() : "";
    const parts = fin.length ? [...fin, ...(tail ? [tail] : [])] : [transcript];
    text = parts.map(p => { p = p.trim(); p = p.charAt(0).toUpperCase() + p.slice(1); return /[.?!]$/.test(p) ? p : p + "."; }).join(" ");
    try {
      const blob = new Blob(recState.chunks || [], {type:(recState.mr && recState.mr.mimeType) || "audio/webm"});
      const {x, sr} = await decode(await blob.arrayBuffer());
      A = analyse(x, sr); M = measuresFromAudio(text, t, A);
    } catch(e){ M = measuresTyped(text, timing.speakSecs); }
  } else if (source === "typed" && pendingAudio && recState.chunks && recState.chunks.length){
    text = transcript;
    try {
      const blob = new Blob(recState.chunks, {type:(recState.mr && recState.mr.mimeType) || "audio/webm"});
      const {x, sr} = await decode(await blob.arrayBuffer());
      A = analyse(x, sr); M = measuresFromAudio(text, t, A); audioUrl = recState.audioUrl;
    } catch(e){ M = measuresTyped(text, timing.speakSecs); }
  } else if (SIM && norm(transcript).trim() === norm(SIM.say).trim()){
    sim = SIM; M = measuresFromSim(SIM.say, t, SIM); text = SIM.say;
  } else {
    M = measuresTyped(text, timing.speakSecs);
  }
  lastA = A;
  const C = localWords(t, text);
  const g = await grammarFor(text);
  C.grammar = g.list;
  const R = scoreReply(t, text, M, C);
  if (R.score != null){ const prev = RESULTS["s:" + sCurrent], pb = prev ? +prev.split("/")[0] : -1; if (R.score > pb) RESULTS["s:" + sCurrent] = R.score + "/10"; }
  renderDelivery(t, text, M, R, sim, audioUrl, g.source, A);
  renderSTabs();
};
function measuresTyped(text, secs){
  return {source:"none", snr:null, duration:secs || null, wpm: secs ? Math.round(wc(text)/secs*60) : null, range:null,
    sents: splitSent(text).map(s => ({text:s, contour:null, reliable:false})), stress:{}, midPauses:0, longHes:[], fading:false, heat:false};
}

/* ---- Feedback (same layout as the Speech tool) ---- */
function crit(name, s, max, why){
  const n = max >= 3 ? max : 4, unit = max / n;
  return `<div class="crit"><div><div class="name">${name}</div><div class="bar">${Array.from({length:n},(_,k)=>`<span class="${s >= (k+1)*unit - 1e-9 ? "on" : ""}" style="--b:${k}"></span>`).join("")}</div><div class="sub">${s}/${max}</div></div><div>${why}</div></div>`;
}
function marked(text, R, M, task){
  return splitSent(text).map((s,i) => {
    const spans = [];
    const add = (re, open, close) => { const r = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"); let m; while ((m = r.exec(s))){ const a = m.index, b = a + m[0].length; if (b === a){ r.lastIndex++; continue; } if (!spans.some(x => a < x.b && b > x.a)) spans.push({a, b, open, close}); } };
    (R.naHits || []).forEach(h => naRules(task).filter(r => r.label === h.label).forEach(r => add(r.re, `<mark class="serious" tabindex="0" data-pop="1" data-type="not allowed" data-word="${esc(h.label)}" data-why="${esc("This " + h.why + ". Leave it out.")}">`, "</mark>")));
    (R.grammarErrors || []).forEach(g => add(new RegExp(reEsc(norm(g.original)), "i"), `<mark tabindex="0" data-pop="1" data-type="grammar" data-word="${esc(g.original)}" data-fix="${esc(g.fix)}" data-why="${esc(g.why)}">`, "</mark>"));
    Object.keys(M.stress || {}).forEach(k => add(new RegExp("\\b" + reEsc(k) + "\\b", "i"), `<span class="dl-kw ${M.stress[k] ? "" : "miss"}" title="${M.stress[k] ? "Stressed" : "Not stressed"}">`, "</span>"));
    add(FILLER_RE, `<span class="dl-filler" title="Filler">`, "</span>");
    spans.sort((x,y) => x.a - y.a);
    let h = "", p = 0;
    spans.forEach(x => { h += esc(s.slice(p, x.a)) + x.open + esc(s.slice(x.a, x.b)) + x.close; p = x.b; });
    h += esc(s.slice(p));
    const v = (R.voiceDetail || [])[i];
    if (v && v.expected){
      const sym = {rise:"↗ rise", fall:"↘ fall", level:"→ level"}[v.measured] || "not tracked";
      const want = {rise:"rise", fall:"fall", any:"rise or fall"}[v.expected];
      h += `<span class="dl-arr ${v.pass == null ? "na" : v.pass ? "ok" : "bad"}" title="Expected: ${want}">${sym}</span>`;
    }
    return h;
  }).join(" ");
}
function voiceChart(A, R){
  if (!A || !A.segs.length) return "";
  const t0 = Math.max(0, A.segs[0][0] - .2), t1 = A.segs[A.segs.length-1][1] + .2, W = 600, H = 150;
  const X = t => ((t - t0) / (t1 - t0) * W).toFixed(1), Y = v => (H/2 - v/10*(H/2 - 12)).toFixed(1);
  let g = "", path = "", pen = false;
  for (let i=0;i<A.segs.length-1;i++){ const a = A.segs[i][1], b = A.segs[i+1][0]; if (b - a >= .25) g += `<rect x="${X(a)}" y="0" width="${Math.max(1, X(b) - X(a))}" height="${H}" class="dl-pause"/>`; }
  for (let i=0;i<A.N;i++){ const v = A.st[i], t = i*.01; if (isNaN(v) || t < t0 || t > t1){ pen = false; continue; } path += (pen ? "L" : "M") + X(t) + " " + Y(v); pen = true; }
  const marks = (R.voiceDetail || []).filter(v => v.expected && v.time_s != null).map(v =>
    `<button class="dl-mark ${v.pass == null ? "na" : v.pass ? "ok" : "bad"}" type="button" data-t="${Math.max(0, v.time_s - 1.2)}" style="left:${(X(v.time_s)/W*100).toFixed(1)}%" title="Sentence ${v.sentence}: expected ${v.expected}, heard ${v.measured || "untracked"}">${{rise:"↗",fall:"↘",level:"→"}[v.measured] || "·"}</button>`).join("");
  return `<div class="section"><h3>Your voice</h3><div class="dl-voice"><div class="dl-fig"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" class="dl-mid"/>${g}<path d="${path}" class="dl-pitch"/></svg>${marks}</div>
    <div class="dl-axis"><span>${fmtTime(t0)}</span><span>Line = your pitch · grey = pauses · arrows = how key sentences ended (tap to hear)</span><span>${fmtTime(t1)}</span></div></div></div>`;
}
function renderDelivery(task, text, M, R, sim, audioUrl, gsrc, A){
  const chips = [];
  chips.push(M.source === "audio" ? ["", `Recording ${M.duration.toFixed(1)} s · ${M.wpm} words/min`] : M.source === "sim" ? ["", `Test reply ${sim.id}: simulated delivery`] : ["mid", "Typed: voice not checked"]);
  if (M.duration != null){ const d = M.duration; chips.push([d < task.min/2 ? "bad" : (d < task.min || d > task.max) ? "mid" : "", `Length ${d.toFixed(1)} s (target ${task.min}–${task.max})`]); }
  chips.push([gsrc === "lt" ? "" : "mid", gsrc === "lt" ? "Grammar: LanguageTool" : "Grammar: basic offline checks"]);
  let h = `<div class="checks">${chips.map(([c,m]) => `<span class="chk ${c}">${esc(m)}</span>`).join("")}</div>`;
  if (sim){
    const [es, eb] = sim.expect;
    const ok = es == null ? R.score == null : sim.atMost ? (R.score != null && R.score <= es) : (R.score === es && R.band === eb);
    h += `<div class="callout info"><b>Test ${esc(sim.id)}</b>: the rules doc expects ${es == null ? esc(eb) : (sim.atMost ? "at most " : "") + es + ", " + esc(eb)}. Got ${R.score == null ? "Not scored" : R.score + ", " + esc(R.band)}. <b class="dl-match ${ok ? "ok" : "no"}">${ok ? "✓ Match" : "✗ Doesn't match"}</b></div>`;
  }
  if (!R.gate.passed){
    if (R.score != null) h += `<div class="scorecard"><div class="score-head">${ringHTML(R.score, 10, "var(--red-dot)")}<div><div class="band">Beginning</div><div class="sub">${esc(task.label)}</div></div></div></div>`;
    h += `<div class="callout warn"><b>${R.score == null ? "Please record again." : "Score " + R.score + "/10."}</b> ${esc(R.message)}</div>`;
    if (audioUrl) h += `<div class="section"><h3>Your recording</h3><audio controls src="${audioUrl}"></audio></div>`;
    $("sOut").innerHTML = h; return;
  }
  const color = R.band === "Secure" ? "var(--green-dot)" : R.band === "Developing" ? "var(--amber-dot)" : "var(--red-dot)";
  const moves = R.moveRows.map(m => `${m.status === "met" ? "✓" : m.status === "missing" ? "○" : "◐"} ${esc(m.label)}${m.status !== "met" && m.status !== "missing" ? ` <span class="sub">(${esc(m.note || m.status)})</span>` : ""}`).join("<br>");
  const fit = R.fails.length ? "Fit: " + R.fails.map(f => esc(f.phrase ? `not allowed “${f.phrase}”` : f.check.replace(/_/g, " ") + " check failed")).join(" · ") : "Fit checks passed.";
  const vp = R.voiceParts;
  h += `<div class="scorecard"><div class="score-head">${ringHTML(R.score, 10, color)}<div><div class="band">${R.band}</div><div class="sub">${esc(task.label)} · ${wc(text)} words${R.caps.length ? ` · capped (${R.caps.map(c => c.replace(/_/g, " ")).join(", ")})` : ""}</div></div></div>` +
    crit("Manner", R.marks.manner, 5, `${moves}<div class="sub" style="margin-top:4px">${fit}</div>`) +
    crit("Voice", R.marks.voice, 3, vp ? `Tone at sentence ends ${vp.contour}/1 · Stress ${vp.stress}/1 · Pitch variety ${vp.variety}/1` : esc(R.notes[0] || "Not checked.")) +
    crit("Fluency", R.marks.fluency, 1, M.wpm != null ? `Pace ${M.wpm} words a minute${M.source === "audio" ? ` · ${M.midPauses} mid-phrase pause${M.midPauses === 1 ? "" : "s"}` : ""}` : "Pace not checked (no time given).") +
    crit("Grammar", R.marks.grammar, 1, R.grammarErrors.length ? `${R.grammarErrors.length} error${R.grammarErrors.length > 1 ? "s" : ""} in ${wc(text)} words` : "No errors that count in speech.") + `</div>`;
  if (R.well.length) h += `<div class="section"><h3>What you did well</h3><ul class="clean">${R.well.map(s => `<li>${esc(s)}</li>`).join("")}</ul></div>`;
  h += `<div class="section"><h3>What you said</h3><div class="answer-view">${marked(text, R, M, task)}</div>
    <div class="sub" style="margin-top:6px">Red = not allowed · Yellow = grammar · Underlined = key word (wavy = not stressed) · Arrows = how your voice ended on key sentences. Tap a mark to see why.</div></div>`;
  h += voiceChart(A, R);
  const work = R.work.slice(0, 3);
  if (work.length) h += `<div class="section"><h3>What to work on (${work.length})</h3>${work.map((w,i) => `
    <div class="err ${w.part === "manner" ? "serious" : ""}"><div class="n">${i+1}</div><div><span class="tag">${w.part}</span>${w.t != null && audioUrl ? `<button class="dl-play" type="button" data-t="${Math.max(0, w.t - 1.2)}">▶ ${fmtTime(w.t)}</button>` : ""}<br>${esc(w.text)}</div></div>`).join("")}</div>`;
  const tips = [...R.tips, ...(vp ? R.notes : R.notes.slice(1))];
  if (tips.length) h += `<div class="section"><h3>Tips (not counted as mistakes)</h3><ul class="clean">${tips.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
  h += `<div class="callout next"><b>Your next step:</b> ${esc(R.next)}</div>`;
  if (audioUrl && M.source === "audio") h += `<div class="section"><h3>Your recording</h3><audio controls src="${audioUrl}" id="dlAudio"></audio></div>`;
  const rows = [];
  if (M.snr != null) rows.push(["Signal to noise", M.snr + " dB"]);
  if (M.duration != null) rows.push(["Length", M.duration + " s"]);
  if (M.wpm != null) rows.push(["Pace", M.wpm + " words/min"]);
  if (M.range != null) rows.push(["Pitch range (10th–90th)", M.range + " semitones"]);
  if (M.source === "audio"){ rows.push(["Pauses inside phrases (≥0.4 s)", M.midPauses]); rows.push(["Louder and faster at the end", M.heat ? "yes" : "no"]); }
  (R.voiceDetail || []).forEach(v => { if (v.expected) rows.push([`Sentence ${v.sentence} end (expected ${v.expected})`, `${v.measured || "untracked"}${v.change_st ? ` (${v.change_st > 0 ? "+" : ""}${v.change_st} st)` : ""}`]); });
  Object.entries(M.stress || {}).forEach(([k,v]) => rows.push([`Stress on “${k}”`, v ? "yes" : "no"]));
  R.moveRows.forEach(m => rows.push([`${m.id} ${m.label}`, `${m.status} (${m.mark})`]));
  R.fitRows.forEach(f => rows.push([`Fit: ${f.check.replace(/_/g, " ")}`, f.pass ? "pass" : "fail"]));
  rows.push(["Marks", `Manner ${R.marks.manner} · Voice ${R.marks.voice} · Fluency ${R.marks.fluency} · Grammar ${R.marks.grammar} = ${R.raw}`]);
  h += `<details class="section settings"><summary>Teacher view: how this was scored</summary><table class="metrics">${rows.map(([k,v]) => `<tr><td>${esc(k)}</td><td>${esc(String(v))}</td></tr>`).join("")}</table>
    <p>Scored with fixed rules: the same recording always gets the same score. ${M.source === "sim" ? "Delivery values are simulated from the test script." : "Accent is never scored."}</p></details>`;
  $("sOut").innerHTML = h;
}
document.addEventListener("click", e => {
  const b = e.target.closest(".dl-play, .dl-mark"); if (!b) return;
  const a = $("dlAudio"); if (!a) return;
  a.currentTime = +b.dataset.t; a.play().catch(() => {});
  clearTimeout(a._stop); a._stop = setTimeout(() => a.pause(), 3200);
});

if ($("typeBtn")) $("typeBtn").hidden = false;
renderSTabs(); renderSPrompt(); renderSegment(true); renderCutout();
window.__dl = {DTASKS, localWords, scoreReply, measuresFromSim, measuresFromAudio, analyse};
})();
