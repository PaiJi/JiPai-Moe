import assert from "node:assert/strict";
import test from "node:test";
import { isNightWatchActivity, runBehaviour } from "../src/scripts/scene/winter/penguinBehaviour.ts";

function outing(role, options = {}) {
  const events = [];
  function* play(name) {
    events.push(name);
    yield;
    events.push(`${name}:done`);
  }
  const task = runBehaviour({
    role,
    available: () => true,
    interrupted: () => false,
    perform: play,
    stumble: () => play("stumble"),
    retreat: () => play("retreat"),
    ...options,
  });
  return { events, task };
}

function finish(task) {
  for (let i = 0; i < 10; i++) if (task.next().done) return;
  assert.fail("The outing never finished");
}

test("skip unavailable activities and prefer a different one from the previous outing", () => {
  const { task, events } = outing("private", {
    previous: "chase",
    available: name => name !== "hide",
  });
  finish(task);
  assert.deepEqual(events, ["slide", "slide:done", "retreat", "retreat:done"]);
});

test("repeat the only available activity, or return home when none are possible", () => {
  const patrol = outing("skipper", { previous: "patrol", available: name => name === "patrol" });
  finish(patrol.task);
  assert.equal(patrol.events[0], "patrol");
  const idle = outing("rico", { available: () => false });
  finish(idle.task);
  assert.deepEqual(idle.events, ["retreat", "retreat:done"]);
});

test("taking the ball interrupts only its owner and never cancels the recovery", () => {
  let taken = false;
  const rico = outing("rico", { available: name => name === "build", interrupted: () => taken });
  const analyst = outing("kowalski");
  rico.task.next();
  analyst.task.next();
  taken = true;
  finish(rico.task);
  finish(analyst.task);
  assert.deepEqual(rico.events, ["build", "stumble", "stumble:done", "retreat", "retreat:done"]);
  assert.deepEqual(analyst.events, ["survey", "survey:done", "retreat", "retreat:done"]);
});

test("isNightWatchActivity restricts normal nights and expands on holiday nights", () => {
  for (const name of ["patrol", "sneak", "survey", "hide"]) {
    assert.equal(isNightWatchActivity(name, false), true);
    assert.equal(isNightWatchActivity(name, true), true);
  }
  for (const name of ["chase", "fish"]) {
    assert.equal(isNightWatchActivity(name, false), false);
    assert.equal(isNightWatchActivity(name, true), true);
  }
  for (const name of ["slide", "build"]) {
    assert.equal(isNightWatchActivity(name, false), false);
    assert.equal(isNightWatchActivity(name, true), false);
  }
});
