"use worker";

/*
 * Count Your Bullets (JanitorAI script)
 * v0.1.0
 *
 * Supplies that run down. It does not invent a number. If the story gave a
 * count it says to stick to it, and if not it says to keep it believable.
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
  HISTORY_DEPTH: 10,

  // Biggest note it is allowed to add, roughly.
  MAX_TOKENS: 160,

  // How much has to match before it says anything.
  MIN_SCORE: 3,

  // After this many narrated shots it starts pushing the empty magazine.
  MANY_SHOTS: 4
};

const MARKER = "[SUPPLIES]";
const LEAD = "What got used up earlier is still used up.";
const CLOSE = "Do not recite an inventory. Let it show when someone reaches for a thing and it is not there.";

/** Shots the recent chat actually narrated, for a rough sense of how much is gone. */
function shotsFired(all) {
  return (all.join(" ").match(/\b(?:fires?|fired|shoots?|shot (?:at|him|her|them)|pulls? the trigger|pulled the trigger|squeezes? off)\b/gi) || []).length;
}

function lotsOfShots(all) {
  return shotsFired(all) >= CONFIG.MANY_SHOTS;
}

// Each rule adds its line only when the recent chat matches it.
// "min" is how many times it has to show up first.
const RULES = [
  {
    id: "many",
    weight: 4,
    when: lotsOfShots,
    line: "A lot of shots have been fired. A reload or an empty click is due, and reloading takes a moment."
  },
  {
    id: "ammo",
    weight: 3,
    rx: /\b(?:ammo|ammunition|bullets?|rounds?|magazine|clip|reload(?:s|ed|ing)?|shells?|arrows?|quiver|bolts|chambers?|out of (?:shots|rounds|bullets))\b/gi,
    line: "If a count was given, keep to it. If not, never let ammo be endless."
  },
  {
    id: "gear",
    weight: 3,
    rx: /\b(?:battery|batteries|flashlight|torch(?:es)?|fuel|gas tank|potions?|bandages?|med-?kit|grenades?|supplies|rations|last (?:one|match|cigarette|bullet|arrow))\b/gi,
    line: "Consumables are gone once used. Getting more has to happen in the story."
  },
  {
    id: "worn",
    weight: 2,
    rx: /\b(?:jam(?:s|med)|dull(?:ed)?|chipped|cracked blade|bent|dented|empty|running (?:low|out)|ran out|almost out)\b/gi,
    line: "Worn or jammed gear stays that way until someone fixes it, clears it or swaps it."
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
const active = score >= CONFIG.MIN_SCORE;

if (active && !scenarioBefore.includes(MARKER)) {
  // Only ever added to the end. Nothing on the card gets replaced.
  context.character.scenario += "\n\n" + buildNote(found, budget(scenarioBefore));
}

if (CONFIG.DEBUG) console.log(MARKER, { active, score, found: found.map(rule => rule.id) });
