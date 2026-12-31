/*
 * Runs every script the way JanitorAI would: one isolated run per message, with
 * the chat oldest first or newest first, with and without dates.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const files = fs.readdirSync(".").filter((f) => f.endsWith(".js") && !["other.js", "janitor_checkup.js"].includes(f));
const source = Object.fromEntries(files.map((f) => [f, fs.readFileSync(f, "utf8")]));
const tokens = (text) => Math.ceil(text.length / 4);

// What the site tells people to send, straight from the module pages.
const site = Object.fromEntries(
  fs.readdirSync("src/data/modules").filter((f) => f !== "index.ts").map((f) => {
    const text = fs.readFileSync("src/data/modules/" + f, "utf8");
    const pick = (rx) => { const m = text.match(rx); return m ? vm.runInNewContext(m[1]) : undefined; };
    return [pick(/createScriptSource\(('[^']+')/), {
      marker: pick(/marker:\s*('(?:\\.|[^'])*'|"(?:\\.|[^"])*")/),
      message: pick(/testMessage:\s*('(?:\\.|[^'])*'|"(?:\\.|[^"])*"|`[^`]*`)/),
      card: pick(/testCard:\s*('(?:\\.|[^'])*'|"(?:\\.|[^"])*")/),
    }];
  }),
);

const CALM = [
  "The white cat naps in the garage beside the storage boxes.",
  "I have begun knitting by the window. The spinning wheel hums and the kettle is nearly ready.",
  "She has an excellent cellphone plan, and we discuss boundaries at work over a long lunch.",
  "He is courageous about his spine, and we talk about gardens and roses all afternoon.",
  "They laugh at the party, drink fruit punch and he throws me a smile before he drops by the kitchen.",
];

function run(file, chat, { newestFirst = false, dates = false, card = "", scenario = "", extra = {} } = {}) {
  const list = chat.map((message, i) => ({ message, is_bot: i % 2 === 0, ...(dates && { date: new Date(1e12 + i * 6e4).toISOString() }) }));
  if (newestFirst) list.reverse();
  const context = {
    character: { name: "Vex", personality: card, scenario, example_dialogs: "" },
    chat: { last_messages: Object.freeze(list.map(Object.freeze)), last_message: chat.at(-1), message_count: chat.length, ...extra },
  };
  vm.runInNewContext(source[file], { context, console: { log() {} } }, { timeout: 1000 });
  assert.equal(context.character.personality, card, "personality was changed");
  assert.equal(context.character.example_dialogs, "", "examples were changed");
  assert.ok(context.character.scenario.startsWith(scenario), "scenario was replaced");
  return context.character.scenario.slice(scenario.length);
}

const filler = (n) => Array.from({ length: n }, (_, i) => `${CALM[i % CALM.length]} Day ${i}.`);

for (const file of files) {
  const guide = site[file];

  test(`${file}: valid, starts with use worker, uses nothing JanitorAI blocks`, () => {
    new vm.Script(source[file]);
    assert.ok(source[file].startsWith('"use worker";'));
    const code = source[file].replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    assert.doesNotMatch(code, /\b(?:fetch|setTimeout|setInterval|XMLHttpRequest|localStorage|eval|require)\s*\(|\basync\b|\bawait\b|\bimport\b|new Function/);
  });

  test(`${file}: depth fits what JanitorAI allows`, () => {
    const depth = Number(source[file].match(/HISTORY_DEPTH\s*[:=]\s*(\d+)/)[1]);
    assert.ok(depth >= 1 && depth <= 10, String(depth));
  });

  test(`${file}: survives an empty chat`, () => {
    vm.runInNewContext(source[file], { context: {}, console: { log() {} } });
    run(file, [""]);
  });

  if (!guide) continue;

  test(`${file}: the test message on its page works`, () => {
    const out = run(file, [guide.message], { card: guide.card });
    assert.ok(out.includes(guide.marker), `${guide.marker} missing for: ${guide.message}`);
  });

  test(`${file}: same result whichever way the chat is sorted`, () => {
    for (const chat of [[...filler(30), guide.message], [...filler(30), guide.message, CALM[0]], ["ok", guide.message, "I wait here.", "ok"]]) {
      const opts = { card: guide.card };
      const want = run(file, chat, opts);
      assert.equal(run(file, chat, { ...opts, newestFirst: true, dates: true }), want);
      assert.equal(run(file, chat, { ...opts, dates: true }), want);
      if (chat[0] !== chat.at(-1)) assert.equal(run(file, chat, { ...opts, newestFirst: true }), want);
    }
  });

  test(`${file}: stays inside its token limit`, () => {
    const max = Number(source[file].match(/MAX_TOKENS\s*[:=]\s*(\d+)/)[1]);
    const everything = Object.values(site).map((s) => s?.message).filter(Boolean).slice(0, 23).join(" ");
    for (const chat of [[guide.message], [everything], [everything, everything, guide.message]]) {
      const size = tokens(run(file, chat, { card: guide.card }).trim().replace(/\n\[DIALOGUE MODULE BUDGET:.*\]$/, ""));
      assert.ok(size <= max + 1, `${size} > ${max}`);
    }
  });

  if (!["hands_off_me.js", "same_guy_every_time.js"].includes(file)) {
    test(`${file}: quiet when nothing is going on, and forgets old scenes`, () => {
      for (const card of ["", guide.card ?? ""]) {
        for (let i = 1; i <= CALM.length; i++) assert.equal(run(file, CALM.slice(0, i), { card }), "", CALM[i - 1]);
        assert.equal(run(file, [guide.message, ...filler(20)], { card }), "");
      }
    });
  }
}

test("scripts that read the card give the same answer in any order", () => {
  const readers = ["same_guy_every_time.js", "malice_aforethought.js", "historical_equipment.js", "dynamic_escalation_engine.js", "godcomplex.js", "say_something_horrible.js", "the_quiet_part.js", "youre_cooked.js"];
  const bare = (text) => text.replace(/\n?\[DIALOGUE MODULE BUDGET:.*?\]/g, "");
  const chat = ["He punches me. Blood runs from the wound.", "I am trapped and helpless. He threatens to kill me. I refuse to obey. We fight and I fire a shot in the bar."];
  for (const card of ["Dominant, sadistic.", "Ruthless mafia boss with a god complex. Guarded.", "A kind baker."]) {
    for (const file of readers) {
      const alone = bare(run(file, chat, { card, scenario: "A rainy town." })).trim();
      for (const other of files) {
        if (other === file || (readers.slice(5, 7).concat(readers[1]).includes(file) && readers.includes(other))) continue;
        const scenario = "A rainy town." + bare(run(other, chat, { card, scenario: "A rainy town." }));
        assert.equal(bare(run(file, chat, { card, scenario })).trim(), alone, `${file} after ${other}, ${card}`);
      }
    }
  }
});
