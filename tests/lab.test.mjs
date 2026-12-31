import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseChat } from "../src/lab/chat.ts";
import { crashTest } from "../src/lab/crash.ts";
import { autopsy, treatment } from "../src/lab/autopsy.ts";
import { weld } from "../src/lab/weld.ts";

const files = fs.readdirSync(".").filter((f) => f.endsWith(".js") && !["other.js", "janitor_checkup.js"].includes(f));
const load = (f) => ({ slug: f, name: f, code: fs.readFileSync(f, "utf8") });
const all = files.map(load);

const CHAT = parseChat(`bot: The bar is crowded.
me: I sit down and order a beer.
bot: He walks over and shoves you.
me: I grab him, punch him in the jaw and he bleeds on the floor. I try to pull my gun.
bot: People scream.
me: I fire into the ceiling of the crowded bar and fire again. You sold me out and you still owe me.`);

const squash = (text) => text.replace(/\s+/g, " ").trim();

test("reads labels, and keeps extra lines in the same message", () => {
  assert.deepEqual(parseChat("me: hi\nthere\n\nbot: yo"), [
    { isBot: false, text: "hi\nthere" },
    { isBot: true, text: "yo" },
  ]);
});

test("with no labels the bot goes first", () => {
  assert.deepEqual(parseChat("hello\n\nhey").map((m) => m.isBot), [true, false]);
  assert.deepEqual(parseChat("  \n "), []);
});

test("crash test runs once per message you sent", () => {
  const report = crashTest(CHAT, all);
  assert.equal(report.turns.length, 3);
  assert.deepEqual(report.broken, []);
  assert.ok(report.turns[1].hits.some((h) => h.slug === "hands_off_me.js"));
  assert.ok(report.turns[2].hits.some((h) => h.slug === "somebody_heard_that.js"));
  assert.ok(report.silent.length > 0);
  assert.equal(report.peak, Math.max(...report.turns.map((t) => t.tokens)));
});

test("a script that throws is reported and the rest still run", () => {
  const report = crashTest(CHAT, [{ slug: "bad", name: "bad", code: "throw new Error('no')" }, load("hands_off_me.js")]);
  assert.deepEqual(report.broken, [{ slug: "bad", error: "no" }]);
  assert.equal(report.turns[0].hits.length, 1);
});

test("welded file does exactly what the separate scripts do", () => {
  const one = crashTest(CHAT, [{ slug: "w", name: "w", code: weld(all) }]);
  const many = crashTest(CHAT, all);
  assert.deepEqual(one.broken, []);
  one.turns.forEach((turn, i) => {
    assert.equal(squash(turn.hits[0].note), squash(many.turns[i].hits.map((h) => h.note).join(" ")));
  });
});

test("weld starts with use worker once and survives a crash", () => {
  const code = weld([{ slug: "bad", name: "bad", code: '"use worker";\nthrow new Error("x")' }, load("hands_off_me.js")]);
  assert.ok(code.startsWith('"use worker";'));
  assert.equal(code.split('"use worker"').length, 2);
  assert.equal(crashTest(CHAT, [{ slug: "w", name: "w", code }]).turns[0].hits.length, 1);
  assert.equal(weld([]), "");
});

test("autopsy finds the problem and the script for it", () => {
  const { wounds, marks } = autopsy("You feel your heart race. He smirks. She smirks. The air smells of ozone.");
  assert.deepEqual(wounds.map((w) => w.id).sort(), ["hijack", "smirk", "stock"]);
  assert.deepEqual(treatment(wounds).sort(), ["hands-off-me", "raw-cut", "stop-fucking-smirking"]);
  marks.reduce((end, m) => (assert.ok(m.start >= end), m.end), 0);
});

test("autopsy leaves normal writing and dialogue alone", () => {
  assert.deepEqual(autopsy('He put the cup down. "Do you think you know me? You feel sick?" he said.').wounds, []);
  assert.deepEqual(autopsy("").marks, []);
});

test("autopsy catches speeches and repeats", () => {
  const speech = `"${"word and more ".repeat(20)}"`;
  assert.ok(autopsy(speech).wounds.some((w) => w.id === "speech"));
  const echo = autopsy("He leaned on the old wooden door. Later he leaned on the old wooden door again.");
  assert.deepEqual(echo.wounds.map((w) => [w.id, w.count]), [["echo", 2]]);
});

test("scripts that share a budget line are not counted twice", () => {
  const add = (word) => ({ slug: word, name: word, code: `context.character.scenario = context.character.scenario.replace(/\\n?\\[DIALOGUE MODULE BUDGET: \\d+\\/360\\]/, "") + "\\n${word}\\n[DIALOGUE MODULE BUDGET: 9/360]"` });
  assert.deepEqual(crashTest(CHAT, [add("one"), add("two")]).turns[0].hits.map((h) => h.note), ["one", "two"]);
});

test("code that does not even parse is reported, not thrown", () => {
  const report = crashTest(CHAT, [{ slug: "bad", name: "bad", code: "const = 1" }, load("hands_off_me.js")]);
  assert.equal(report.broken[0].slug, "bad");
  assert.equal(report.turns[0].hits.length, 1);
});
