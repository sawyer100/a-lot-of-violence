"use worker";

/*
 * Gravity Still Works (JanitorAI script)
 * v0.1.0
 *
 * Cause and effect for bodies and objects. Physical Momentum Engine keeps
 * positions the same between replies. This one is about whether the next
 * move is possible at all. If both are on, this one gets shorter.
 *
 * Idea from Akkun's prompts: https://asd-58.gitbook.io/akkun-prompts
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
  MAX_TOKENS: 175,

  // Smaller limit when Physical Momentum already added a note.
  COMPACT_TOKENS: 110,

  // How much has to match before it says anything.
  MIN_SCORE: 3
};

const MARKER = "[PHYSICS]";
const LEAD = "Bodies and objects obey physics. Every change needs a cause someone could see happen.";
const CLOSE = "If a move cannot work, let it visibly fail. Magic or powers from the card follow their own rules.";

// Each rule adds its line only when the recent chat matches it.
// "min" is how many times it has to show up first.
const RULES = [
  {
    id: "hands",
    weight: 3,
    rx: /\b(?:both hands|hands? (?:is |are )?full|one hand|free hand|other hand|hold(?:s|ing) (?:a|an|the|my|his|her|their)|carr(?:y|ies|ied|ying)|cuffed|hands (?:tied|bound))\b/gi,
    line: "A full or tied hand cannot take anything else. Something gets put down, dropped or handed over first."
  },
  {
    id: "grab",
    weight: 2,
    rx: /\b(?:pick(?:s|ed)? up|draw(?:s)? (?:a|an|the|my|his|her|their)|drew (?:a|an|the|my|his|her|their)|pull(?:s|ed)? out|snatch(?:es|ed)?|reach(?:es|ed|ing)? for|thr(?:ow|ows|ew)(?! (?:\w+ )?an? (?:smile|look|glance|party|fit))|toss(?:es|ed)?|catch(?:es)?|caught)\b/gi,
    line: "Order matters: get in reach, touch it, then use it. An item has to come from somewhere already on the page."
  },
  {
    id: "barrier",
    weight: 3,
    rx: /\b(?:locked|barricad\w+|behind (?:the|a) (?:door|wall|glass|counter|car|table)|through (?:the|a) (?:door|wall|window|bars|gap|vent)|cage[ds]?|bars|fence)\b/gi,
    line: "Solid things block people, hands and bullets the way they really would. Go around, open it or break it."
  },
  {
    id: "fall",
    weight: 2,
    rx: /\b(?:f(?:e|a)ll(?:s|ing)?(?! (?:in love|asleep|for|silent|quiet))|drop(?:s|ped|ping)?(?! (?:by|in|it)\b)|climb(?:s|ed|ing)?|jump(?:s|ed|ing)?|ledge|roof(?:top)?|stairs|balanc(?:e|es|ed|ing)|slip(?:s|ped))\b/gi,
    line: "Weight, height and footing count. Dropped things land somewhere and stay there."
  },
  {
    id: "far",
    weight: 2,
    rx: /\b(?:across the (?:room|street|hall|yard|bar)|far (?:side|end|away)|down the (?:hall|street|stairs)|out of reach|(?:other|next) room|\w+ (?:feet|meters|metres|yards) away)\b/gi,
    line: "Distance takes time to cross. Nobody is suddenly close without the steps in between."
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
  const crowded = ["[PHYSICAL MOMENTUM]"].some(marker => scenario.includes(marker));
  const limit = crowded ? CONFIG.COMPACT_TOKENS : CONFIG.MAX_TOKENS;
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
const active = score >= CONFIG.MIN_SCORE;

if (active && !scenarioBefore.includes(MARKER)) {
  // Only ever added to the end. Nothing on the card gets replaced.
  context.character.scenario += "\n\n" + buildNote(found, budget(scenarioBefore));
}

if (CONFIG.DEBUG) console.log(MARKER, { active, score, found: found.map(rule => rule.id) });
