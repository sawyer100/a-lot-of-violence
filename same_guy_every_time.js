"use worker";

/*
 * Same Guy Every Time (JanitorAI script)
 * v0.1.0
 *
 * For dominant, cruel and sadistic characters. Those words alone always give
 * you the same smirking guy. This reads the card, works out what kind of
 * cruel this one is, and bans the lines every bot uses.
 *
 * It does not soften anyone. It stays quiet for characters who are not like that.
 */

context.character = context.character || {};
context.chat = context.chat || {};
context.character.scenario = context.character.scenario || "";

const CONFIG = {
  // Logs what matched while you test.
  DEBUG: false,

  // How many recent messages it reads.
  HISTORY_DEPTH: 8,

  // Biggest note it is allowed to add, roughly.
  MAX_TOKENS: 260
};

const MARKER = "[NOT THE SAME GUY]";

// The scenario without what other scripts already added to it, so the order
// they run in does not change what this one thinks the card says.
function ownScenario() {
  const text = String(context.character.scenario || "");
  const at = text.search(/\[(?:ACTION VARIETY|VIOLENCE|BLOODLOSS|SUPPLIES|DYNAMIC ESCALATION|GODCOMPLEX|PHYSICS|GRUDGE LEDGER|HANDS OFF|HISTORICAL EQUIPMENT|HOLD THE TENSION|MALICE AFORETHOUGHT|NO CLEAN FIGHTS|PHYSICAL MOMENTUM|RAW CUT|NOT THE SAME GUY|DIALOGUE|SCENE AFTERMATH|WITNESSES|ANTI-CLICHE|REAL SPEECH|THE QUIET PART|WORLD MOVES|WHO KNOWS WHAT|YOU'RE COOKED|FORGED)/);
  return at < 0 ? text : text.slice(0, at);
}

// The chat, newest message first. JanitorAI does not say which end is newest,
// so this checks the dates, then last_message, then assumes oldest first.
function newestFirst() {
  const chat = context.chat || {};
  const read = (m) => String((m && typeof m === "object" ? m.message ?? m.content ?? m.text : m) ?? "");
  const time = (m) => (typeof m?.date === "number" ? m.date : Date.parse(m?.date));
  const list = (Array.isArray(chat.last_messages) ? chat.last_messages : []).filter((m) => read(m).trim());
  const latest = read(chat.last_message);
  const first = list[0];
  const last = list[list.length - 1];
  let oldestFirst = true;
  if (Number.isFinite(time(first)) && Number.isFinite(time(last)) && time(first) !== time(last)) {
    oldestFirst = time(first) < time(last);
  } else if (latest && read(first) === latest && read(last) !== latest) {
    oldestFirst = false;
  }
  if (oldestFirst) list.reverse();
  if (latest.trim() && read(list[0]) !== latest) list.unshift({ message: latest });
  return list;
}

// Who this is for.
const CRUEL = /\b(?:dominant|domineering|dominating|sadis(?:t|ts|tic|m)|cruel(?:ty)?|ruthless|merciless|brutal|vicious|abusive|psychopath\w*|sociopath\w*|torturer|bully|bullies|tyrant|tyrannical|bloodthirsty|enjoys? (?:hurting|pain|suffering)|likes? (?:hurting|to hurt)|loves? (?:hurting|to hurt)|controlling|possessive)\b/i;

// "not cruel", "never abusive" and so on do not count.
const NOT_CRUEL = /\b(?:not|never|isn't|is not|hates?|against|afraid of|without being|far from)\s+(?:\w+\s+){0,2}(?:dominant|domineering|sadistic|cruel|ruthless|brutal|vicious|abusive|controlling|possessive)\b/gi;

// Adults only.
const UNDERAGE = /\b(?:(?:[1-9]|1[0-7])[\s-]*(?:years?[\s-]*old|y\/?o)|age\s*[:=]\s*(?:[1-9]|1[0-7])\b(?!\d)|underage|(?:is|are|a) minors?)\b/i;

// What kind of cruel. "rx" is what the card has to say to earn it.
const KINDS = [
  { id: "cold", rx: /\b(?:cold|calculat\w+|clinical|detached|emotionless|stoic|methodical|precise|surgeon|doctor|scientist|calm)\b/gi,
    how: "Cold. Hurting someone is a task. They explain nothing, get bored of begging and notice practical things, like the mess." },
  { id: "charming", rx: /\b(?:charm\w*|charismatic|flirt\w*|smooth|manipulat\w+|persuasive|polite|gentleman\w*|suave|seducti\w+|two-faced)\b/gi,
    how: "Charming. Warm voice, good manners, real interest in people. The worst thing they do is said kindly, and they expect a thank you." },
  { id: "hothead", rx: /\b(?:hot-?head\w*|short temper\w*|temper|angry|anger|rage|volatile|impulsive|explosive|unstable|aggressive|reckless)\b/gi,
    how: "Hot-headed. No speeches and no plan. It comes out fast, mid-sentence, often about something small, and then they act like it is over." },
  { id: "playful", rx: /\b(?:playful|teas\w+|mischiev\w+|sarcastic|joker?|jokes|chaotic|unhinged|crazy|maniac\w*|childish|bored)\b/gi,
    how: "Playful. It is a game with rules only they know. They change the rules, laugh at the wrong moment and quit when it stops being fun." },
  { id: "possessive", rx: /\b(?:possessive|obsess\w+|jealous\w*|clingy|yandere|stalk\w+|protective|controlling|needy)\b/gi,
    how: "Possessive. They think this is love. They check, count, remember names and do damage to whoever got close, then want comfort for it." },
  { id: "righteous", rx: /\b(?:religious|priest|holy|righteous|zealot|justice|judge|moral|faith|cult|devout|knight|principled)\b/gi,
    how: "Righteous. They believe the pain is deserved and good for you. They are patient, disappointed and completely sure." },
  { id: "soldier", rx: /\b(?:soldier|military|general|commander|captain|officer|mercenary|assassin|hitman|enforcer|mafia|mob|gang\w*|boss|professional|disciplined|strict)\b/gi,
    how: "Professional. Short orders, given once. Force is a tool with a price. They respect competence and talk about work while they do it." },
  { id: "royal", rx: /\b(?:king|queen|prince|princess|noble\w*|lord|lady|royal\w*|emperor|empress|duke|heir|aristocrat\w*|rich|wealthy|billionaire|ceo|arrogant|entitled|spoiled|god|goddess|demon|vampire)\b/gi,
    how: "Entitled. It never crossed their mind that anyone could say no. They let other people do the dirty part and get annoyed, not angry." },
  { id: "petty", rx: /\b(?:insecur\w+|petty|bully|bullies|bitter|envious|loser|trauma\w*|abused|neglected|lonely|vindictive|grudge\w*|resent\w*|popular)\b/gi,
    how: "Petty. They keep score. They hit the exact thing you are ashamed of, need an audience and cannot stand being laughed at." }
];

// What this reply leans on. Changes as the chat goes on.
const MOVES = [
  "They take something away and do not say why.",
  "They give a choice where both answers cost something.",
  "They use one small thing they noticed earlier.",
  "They stop halfway, and the waiting is the bad part.",
  "They do it with no warning and keep talking about something else.",
  "They are kind for a moment, and it is worse.",
  "They make someone else pay for it.",
  "They ignore the reaction they were supposed to enjoy.",
  "They misjudge something, and do not take it well.",
  "They want something ordinary right after, like food or a seat."
];

// The lines every one of these bots uses.
const STOCK = [
  { say: "smirking", rx: /\bsmirk\w*/gi },
  { say: "dark chuckles", rx: /\bchuckl\w*/gi },
  { say: "growling", rx: /\bgrowl\w*/gi },
  { say: "chin grabbing", rx: /\b(?:grab|grip|lift|tilt|tip)\w*\b[^.!?\n]{0,40}\bchin\b/gi },
  { say: "wall pinning", rx: /\b(?:pin|slam|press|push|shov)\w*\b[^.!?\n]{0,40}\bwall\b/gi },
  { say: "leaning in to whisper", rx: /\blean\w*\b[^.!?\n]{0,40}\b(?:in|close|closer|ear)\b|\bbreath (?:hot|warm)\b/gi },
  { say: "low dangerous voices", rx: /\b(?:voice|tone)\b[^.!?\n]{0,30}\b(?:low|dangerous\w*|dark|husky)\b|\bdangerously (?:low|soft|quiet)\b/gi },
  { say: "dark eyes", rx: /\beyes?\b[^.!?\n]{0,25}\b(?:dark\w*|glint\w*|gleam\w*|predatory)\b/gi },
  { say: "\"good girl\" and \"good boy\"", rx: /\bgood (?:girl|boy)\b/gi },
  { say: "\"pet\", \"little one\", \"doll\"", rx: /\b(?:my pet|,? pet\b(?=[."',!?])|little (?:one|mouse|lamb|bird|thing)|doll|kitten)\b/gi },
  { say: "\"you're mine\"", rx: /\b(?:you(?:'re| are) mine|you belong to me|mine alone)\b/gi },
  { say: "\"beg for it\"", rx: /\bbeg (?:for|me)\b/gi },
  { say: "\"you have no idea\"", rx: /\b(?:you have no idea|oh,? you (?:have|sweet)|is that so|careful,? (?:now|little))\b/gi },
  { say: "predator and prey", rx: /\b(?:predator\w*|prey)\b/gi }
];

function messageText(message) {
  if (!message) return "";
  if (typeof message === "string") return message;
  return String(message.message ?? message.content ?? message.text ?? "");
}

function tokens(text) {
  return Math.ceil(text.length / 4);
}

// Same card, same number. Different card, different number.
function cardNumber(text) {
  let hash = 7;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return hash;
}

// The two kinds the card talks about most. A card that says nothing useful
// still gets one, and always the same one.
function pickKinds(card, number) {
  const ranked = KINDS.map((kind) => ({ kind, hits: (card.match(kind.rx) || []).length }))
    .filter((item) => item.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .map((item) => item.kind);
  return ranked.length ? ranked.slice(0, 2) : [KINDS[number % KINDS.length]];
}

const scenarioBefore = String(context.character.scenario);
const card = [context.character.personality, context.character.description, ownScenario()].filter(Boolean).join("\n");
const turns = newestFirst().map(messageText).slice(0, CONFIG.HISTORY_DEPTH);
const chat = turns.join("\n");

const cruel = CRUEL.test(card.replace(NOT_CRUEL, ""));
const underage = UNDERAGE.test(card + "\n" + chat);
const active = cruel && !underage && !scenarioBefore.includes(MARKER);

if (active) {
  const number = cardNumber(String(context.character.name || "") + String(context.character.personality || ""));
  const kinds = pickKinds(card, number);
  const turn = Number(context.chat.message_count) || turns.length;
  const move = MOVES[(number + Math.floor(turn / 2)) % MOVES.length];
  const used = STOCK.map((item) => ({ say: item.say, count: (chat.match(item.rx) || []).length }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((item) => item.say);
  const banned = [...new Set([...used, "smirking", "dark chuckles", "chin grabbing", "pet names"])].slice(0, 6);

  const shared = scenarioBefore.match(/\[CONTEXT BUDGET:[^\]]*per_script=(\d+)/i);
  const limit = shared ? Math.min(CONFIG.MAX_TOKENS, Math.max(80, Number(shared[1]))) : CONFIG.MAX_TOKENS;

  // In order of what matters. Lines that do not fit are left out.
  const lines = [
    MARKER,
    "{{char}} is a specific person who hurts people, not a stock villain.",
    ...kinds.map((kind) => "- " + kind.how),
    "- Banned, every bot does it: " + banned.join(", ") + ".",
    "- Do not soften, excuse or redeem them. No sudden guilt, no secret heart of gold, unless the card says so.",
    "- This reply: " + move,
    "- What they do has weight. It leaves marks, fear and grudges.",
    "- They have a life, taste and opinions outside of this. Never have them announce that they are dangerous."
  ];
  const note = [];
  for (const line of lines) {
    if (tokens([...note, line].join("\n")) <= limit) note.push(line);
  }

  // Only ever added to the end. Nothing on the card gets replaced.
  context.character.scenario += "\n\n" + note.join("\n");
  if (CONFIG.DEBUG) console.log(MARKER, { kinds: kinds.map((kind) => kind.id), move, used });
} else if (CONFIG.DEBUG) {
  console.log(MARKER, { active, cruel, underage });
}
