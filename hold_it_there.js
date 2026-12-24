"use worker";

/*
 * Hold It There (JanitorAI script)
 * v0.1.0
 *
 * Slow tension for any kind of scene: standoffs, grudges, bad news, things
 * left unsaid. Stops the bot from fixing it all in one reply.
 *
 * Idea from Akkun's prompts: https://asd-58.gitbook.io/akkun-prompts
 */

context.character = context.character || {};
context.chat = context.chat || {};
context.character.scenario = context.character.scenario || "";

const CONFIG = {
  // Logs what matched while you test.
  DEBUG: false,

  // How many recent messages it reads.
  HISTORY_DEPTH: 6,

  // Biggest note it is allowed to add, roughly.
  MAX_TOKENS: 160,

  // How much has to match before it says anything.
  MIN_SCORE: 4
};

const MARKER = "[HOLD THE TENSION]";
const LEAD = "There is tension here. Hold it. Do not resolve it in this reply.";
const CLOSE = "Restraint over confession. End while it is still tight, with the next move open.";

// Each rule adds its line only when the recent chat matches it.
// "min" is how many times it has to show up first.
const RULES = [
  {
    id: "standoff",
    weight: 4,
    rx: /\b(?:standoff|stand-off|neither of (?:us|them) (?:mov\w+|blink\w+)|stare(?:s|d)? (?:each other|him|her|them|me) down|hand on (?:my|his|her|their) (?:gun|knife|sword|weapon|holster)|don't move|do not move|one more step)\b/gi,
    line: "Nobody swings first for free. Show the small thing that says they are ready to."
  },
  {
    id: "unsaid",
    weight: 4,
    rx: /\b(?:almost (?:says?|said|tells?|told)|wants? to say|wanted to say|chang(?:e|es|ed) the subject|looks? away|looked away|never mind|forget i said|it's nothing|left unsaid)\b/gi,
    line: "Let the thing nobody is saying stay unsaid. They talk around it, badly."
  },
  {
    id: "close",
    weight: 2,
    rx: /\b(?:too close|inches (?:away|from)|leans? in|leaned in|blocks? (?:my|his|her|their|the) (?:way|path|exit|door)|corner(?:s|ed))\b/gi,
    line: "One physical detail is enough. Pick it and leave the rest out."
  },
  {
    id: "pressure",
    weight: 2,
    rx: /\b(?:threat(?:s|en|ens|ened|ening)?|ultimatum|last chance|or else|warn(?:s|ed|ing)?|you have until|choose|decide)\b/gi,
    line: "A threat works better before it happens. Let it sit, then let something ordinary interrupt it."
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

// Newest message first. If the list came in the other way round, flip it.
function readTurns() {
  const list = (Array.isArray(context.chat.last_messages) ? context.chat.last_messages : [])
    .map(messageText)
    .filter(Boolean);
  const latest = messageText(context.chat.last_message);
  if (latest && list[0] !== latest) {
    if (list[list.length - 1] === latest) list.reverse();
    else list.unshift(latest);
  }
  return list.slice(0, CONFIG.HISTORY_DEPTH);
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
const active = score >= CONFIG.MIN_SCORE;

if (active && !scenarioBefore.includes(MARKER)) {
  // Only ever added to the end. Nothing on the card gets replaced.
  context.character.scenario += "\n\n" + buildNote(found, budget(scenarioBefore));
}

if (CONFIG.DEBUG) console.log(MARKER, { active, score, found: found.map(rule => rule.id) });
