"use worker";

/*
 * Somebody Heard That (JanitorAI script)
 * v0.1.0
 *
 * Bystanders and noise. Needs two things at once: something loud or violent,
 * and other people close enough to notice. Private scenes stay private.
 */

context.character = context.character || {};
context.chat = context.chat || {};
context.character.scenario = context.character.scenario || "";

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

const CONFIG = {
  // Logs what matched while you test.
  DEBUG: false,

  // How many recent messages it reads.
  HISTORY_DEPTH: 6,

  // Biggest note it is allowed to add, roughly.
  MAX_TOKENS: 165,

  // How much has to match before it says anything.
  MIN_SCORE: 5
};

const MARKER = "[WITNESSES]";
const LEAD = "Something loud or violent happened where other people could notice.";
const CLOSE = "Fit the reaction to the setting. Do not start new violence, and do not empty a scene that was private.";

// Each rule adds its line only when the recent chat matches it.
// "min" is how many times it has to show up first.
const RULES = [
  {
    id: "loud",
    weight: 3,
    rx: /\b(?:gunshots?|gunfire|shoot(?:s|ing)?|fir(?:e|es|ed|ing) (?:a|the|his|her|my|their|at|into|two|three|again)|explo(?:de|des|ded|sion)|scream(?:s|ed|ing)?|smash(?:es|ed|ing)?|(?:punch(?:es|ed|ing)|punch(?=\s+(?:him|her|me|you|them|it|his|my|your|their|the|at|through)\b))|stab(?:s|bed|bing)?|brawl|fight(?:s|ing)?|alarm|crash(?:es|ed)?)\b/gi,
    line: "Sound travels. Somebody close reacts to it now, and somebody further away reacts later."
  },
  {
    id: "public",
    weight: 3,
    rx: /\b(?:bar|tavern|pub|restaurant|diner|caf(?:e|é)|street|market|mall|store|shop|station|train|bus|school|hospital|hotel|lobby|club|party|crowd(?:ed)?|bystanders?|customers?|patrons?|neighbou?rs?|apartment|plaza|square)\b/gi,
    line: "Bystanders are people. Some run, some freeze, one does something stupid. They do not all act the same."
  },
  {
    id: "law",
    weight: 2,
    rx: /\b(?:police|cops?|guards?|security|sirens?|soldiers|watchmen|bouncer|camera[s]?|witness(?:es)?|phone)\b/gi,
    line: "Guards or police take time to arrive, know only what they were told and can get it wrong."
  }
];

function messageText(message) {
  if (!message) return "";
  if (typeof message === "string") return message;
  return String(message.message ?? message.content ?? message.text ?? "");
}

function tokens(text) {
  return Math.ceil(text.length / 4);
}

function readTurns() {
  return newestFirst().map(messageText).slice(0, CONFIG.HISTORY_DEPTH);
}

function matches(rule, turns) {
  if (rule.when) return turns.length > 0 && rule.when(turns);
  const hits = turns.reduce((sum, turn) => sum + (turn.match(rule.rx) || []).length, 0);
  return hits >= (rule.min || 1);
}

function budget(scenario) {
  const shared = scenario.match(/\[CONTEXT BUDGET:[^\]]*per_script=(\d+)/i);
  const limit = CONFIG.MAX_TOKENS;
  return shared ? Math.min(limit, Math.max(80, Number(shared[1]))) : limit;
}

function buildNote(found, limit) {
  const lines = [MARKER, LEAD, CLOSE];
  for (const rule of found) {
    const next = [...lines.slice(0, -1), "- " + rule.line, CLOSE];
    if (tokens(next.join("\n")) <= limit) lines.splice(lines.length - 1, 0, "- " + rule.line);
  }
  return lines.join("\n");
}

const scenarioBefore = String(context.character.scenario);
const turns = readTurns();
const found = RULES.filter(rule => matches(rule, turns)).sort((a, b) => b.weight - a.weight);
const score = found.reduce((sum, rule) => sum + rule.weight, 0);
const active = score >= CONFIG.MIN_SCORE && ["loud","public"].every(id => found.some(rule => rule.id === id));

if (active && !scenarioBefore.includes(MARKER)) {
  // Only ever added to the end. Nothing on the card gets replaced.
  context.character.scenario += "\n\n" + buildNote(found, budget(scenarioBefore));
}

if (CONFIG.DEBUG) console.log(MARKER, { active, score, found: found.map(rule => rule.id) });
