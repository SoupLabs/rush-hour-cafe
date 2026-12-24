import assert from "node:assert/strict";
import { test } from "node:test";
import { Cafe, comparePlans, makeCustomers, DEFAULTS } from "../src/cafe.js";
import { PLANS } from "../src/plans.js";
import { SCENARIOS } from "../src/scenarios.js";

const planNames = Object.keys(PLANS);
const byPlan = (options, days = 40) => Object.fromEntries(comparePlans(options, days).map((r) => [r.plan, r]));

test("the same seed gives the same day", () => {
  assert.deepEqual(new Cafe({ seed: 9 }).run(), new Cafe({ seed: 9 }).run());
  assert.notDeepEqual(new Cafe({ seed: 9 }).run(), new Cafe({ seed: 10 }).run());
});

test("every plan faces the same customers", () => {
  const days = planNames.map((plan) => new Cafe({ plan }).customers.map((c) => [c.arrives, c.order.name]));
  for (const day of days) assert.deepEqual(day, days[0]);
});

test("about the expected number of customers arrive", () => {
  let total = 0;
  for (let seed = 0; seed < 300; seed++) total += makeCustomers({ ...DEFAULTS, seed, crowd: 40, rush: 1 }).length;
  assert.ok(Math.abs(total / 300 - 120) < 3, `got ${total / 300}`); // 40 a minute for 3 minutes
});

test("everyone is either served or lost, in every scenario", () => {
  for (const { options } of SCENARIOS) {
    for (const plan of planNames) {
      const cafe = new Cafe({ ...options, plan });
      const { served, lost } = cafe.run();
      assert.equal(served + lost, cafe.customers.length);
    }
  }
});

test("nobody waits longer than their patience", () => {
  for (const plan of planNames) {
    const cafe = new Cafe({ plan, crowd: 80 });
    cafe.run();
    for (const c of cafe.customers.filter((c) => c.status === "served")) assert.ok(c.wait <= DEFAULTS.patience + 1e-6);
  }
});

test("round robin visits the lines in order", () => {
  const state = { turn: 0 };
  const open = [0, 1, 2].map((id) => ({ id }));
  assert.deepEqual([1, 2, 3, 4].map(() => PLANS.turns.choose(open, state).id), [0, 1, 2, 0]);
});

test("peeking at two beats choosing at random, and one shared line serves the most", () => {
  const result = byPlan(SCENARIOS[0].options);
  assert.ok(result.peek.servedShare > result.random.servedShare);
  for (const plan of planNames) assert.ok(result.shared.servedShare >= result[plan].servedShare);
});

test("noticing who is away saves customers", () => {
  const options = { baristas: 5, crowd: 36, breakTime: true };
  assert.ok(byPlan({ ...options, watchful: true }).turns.lost < byPlan(options).turns.lost);
});

test("a line limit shortens the wait when the café is overloaded", () => {
  const options = { crowd: 80 };
  assert.ok(byPlan({ ...options, lineLimit: 2 }).shortest.averageWait < byPlan(options).shortest.averageWait);
});

test("a café whose only barista is away still finishes the day", () => {
  const cafe = new Cafe({ baristas: 1, breakTime: true, watchful: true });
  cafe.run();
  assert.ok(cafe.done);
});

test("unknown plans are rejected", () => {
  assert.throws(() => new Cafe({ plan: "toString" }), /Unknown plan/);
});
