import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

// script, marker, max tokens, message that has to wake it up
const scripts = [
  ["hands_off_me.js", "[HANDS OFF]", 170, "He grabs my collar and swings at me. I try to duck."],
  ["you_werent_there.js", "[WHO KNOWS WHAT]", 165, "I lie to him about the money. Nobody knows I hid it while he was out."],
  ["world_doesnt_wait.js", "[WORLD MOVES]", 160, "I say nothing."],
  ["talk_like_a_person.js", "[REAL SPEECH]", 160, "Start talking. Tell me what happened, he shouts at her."],
  ["raw_cut.js", "[RAW CUT]", 165, "It was like a storm, like a knife, as if the air broke, as though time stopped, like a dream."],
  ["gravity_still_works.js", "[PHYSICS]", 175, "I am holding a crate with both hands behind the locked door, and I reach for the knife across the room."],
  ["hold_it_there.js", "[HOLD THE TENSION]", 160, "Don't move, he says, hand on his gun. I almost say something, then look away."],
  ["grudge_ledger.js", "[GRUDGE LEDGER]", 160, "You sold me out last week and you still owe me."],
  ["somebody_heard_that.js", "[WITNESSES]", 165, "I fire a shot into the ceiling of the crowded bar and fired again, people scream."],
  ["count_your_bullets.js", "[SUPPLIES]", 160, "I have two bullets left and no time to reload."],
];

const CALM = "We talk about the garden for a while and she shows me the roses she planted in spring.";
const tokens = (text) => Math.ceil(text.length / 4);

function run(files, messages, { scenario = "", lastMessage } = {}) {
  const context = {
    character: { scenario },
    chat: { last_messages: messages.map((message) => ({ message })), last_message: lastMessage ?? messages[0] },
  };
  for (const file of [files].flat()) {
    vm.runInNewContext(fs.readFileSync(file, "utf8"), { context, console });
  }
  return context.character.scenario;
}

for (const [file, marker, max, wake] of scripts) {
  test(`${file} wakes up and stays in budget`, () => {
    const out = run(file, [wake], { scenario: "Card." });
    assert.ok(out.startsWith("Card.\n\n" + marker), out);
    assert.match(out, /\n- /);
    assert.ok(tokens(out.slice(7)) <= max, String(tokens(out.slice(7))));
  });

  test(`${file} respects a shared budget`, () => {
    const card = "[CONTEXT BUDGET: per_script=90]";
    assert.ok(tokens(run(file, [wake], { scenario: card }).slice(card.length + 2)) <= 90);
  });

  test(`${file} never adds itself twice or breaks on nothing`, () => {
    assert.equal(run([file, file], [wake]).split(marker).length, 2);
    assert.equal(run(file, []), "");
    vm.runInNewContext(fs.readFileSync(file, "utf8"), { context: {}, console });
  });

  if (file !== "hands_off_me.js") {
    test(`${file} shuts up in a calm chat`, () => assert.equal(run(file, [CALM, CALM]), ""));
  }
}

test("hands off is short when calm", () => {
  const out = run("hands_off_me.js", [CALM]);
  assert.match(out, /HANDS OFF/);
  assert.doesNotMatch(out, /\n- /);
});

test("a fight with nobody around has no witnesses", () => {
  assert.equal(run("somebody_heard_that.js", ["He punches me and I scream in the empty cabin."]), "");
});

test("forgiving someone clears the grudge until it happens again", () => {
  assert.equal(run("grudge_ledger.js", ["I forgive you.", "You betrayed me."]), "");
  assert.match(run("grudge_ledger.js", ["You betrayed me again.", "I forgive you."]), /GRUDGE/);
});

test("message order does not matter when last_message is there", () => {
  const out = run("world_doesnt_wait.js", [CALM, "ok"], { lastMessage: "ok" });
  assert.match(out, /WORLD MOVES/);
});

test("one dash is fine", () => {
  assert.equal(run("raw_cut.js", ["He stopped \u2014 then left."]), "");
  assert.match(run("raw_cut.js", ["a \u2014 b \u2014 c \u2014 d \u2014 e \u2014 f"]), /em dashes/);
});

test("a long speech gets called out", () => {
  assert.match(run("talk_like_a_person.js", ['"' + "word ".repeat(60) + '"']), /gave a speech/);
});

test("physics gets shorter next to physical momentum", () => {
  const card = "[PHYSICAL MOMENTUM]";
  const out = run("gravity_still_works.js", [scripts[5][3]], { scenario: card });
  assert.ok(tokens(out.slice(card.length + 2)) <= 110);
});

test("enough shots means a reload", () => {
  assert.match(run("count_your_bullets.js", ["He fired. She fired. He fires again. She fires."]), /reload/);
});
