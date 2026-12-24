import { Cafe, comparePlans, DEFAULTS } from "./src/cafe.js";
import { Floor } from "./src/floor.js";
import { PLANS } from "./src/plans.js";
import { SCENARIOS } from "./src/scenarios.js";

const $ = (id) => document.getElementById(id);
const controls = $("controls");
const floor = new Floor($("floor"));
const calm = matchMedia("(prefers-reduced-motion: reduce)");

let cafe;
let paused = false;
let owed = 0; // simulated seconds not yet played
let day = 1;

const TERMS = [
  ["Barista", "A server. Each one can handle one request at a time."],
  ["Customer", "A request, such as someone opening a page. Some take longer than others."],
  ["Giving up", "A timeout. The browser stops waiting and shows an error."],
  ["Noticing who is away", "A health check. Traffic stops going to a server that is down."],
  ["Coming back", "A retry. Helpful once, but many at the same time make an overload worse."],
  ["Turning people away", "Load shedding. A quick no for some keeps the wait short for the rest."],
];

function readOptions() {
  const data = new FormData(controls);
  return {
    plan: data.get("plan"),
    baristas: Number(data.get("baristas")),
    crowd: Number(data.get("crowd")),
    lineLimit: Number(data.get("lineLimit")),
    trainee: data.has("trainee"),
    breakTime: data.has("breakTime"),
    watchful: data.has("watchful"),
    comeBack: data.has("comeBack"),
  };
}

function writeOptions(options) {
  for (const [name, value] of Object.entries({ ...DEFAULTS, ...options })) {
    const field = controls.elements[name];
    if (!field) continue;
    if (field.type === "checkbox") field.checked = value;
    else field.value = value;
  }
}

function restart() {
  cafe = new Cafe({ ...readOptions(), seed: day });
  owed = 0;
  floor.reset();
  setPaused(false);
}

function setPaused(value) {
  paused = value;
  $("pause").textContent = paused ? "Resume" : "Pause";
}

function showScore() {
  const { served, lost, averageWait } = cafe.summary();
  $("served").textContent = served;
  $("lost").textContent = lost;
  $("wait").textContent = `${averageWait.toFixed(1)}s`;
  $("clock").textContent = cafe.done ? "Closed" : `${Math.max(0, Math.ceil(cafe.config.shift - cafe.time))}s`;
}

const percent = (share) => `${Math.round(share * 100)}%`;

function describe(results, current) {
  const ranked = [...results].sort((a, b) => b.servedShare - a.servedShare);
  const best = ranked[0];
  const worst = ranked.at(-1);
  if (percent(best.servedShare) === percent(worst.servedShare)) {
    return `Every plan serves ${percent(best.servedShare)} of customers here. The seating plan isn't what decides this one, so try changing the baristas or the crowd.`;
  }
  const gap = Math.round((best.servedShare - worst.servedShare) * 100);
  const base = `${PLANS[best.plan].name} serves the most people, ${percent(best.servedShare)}. ${PLANS[worst.plan].name} serves ${percent(worst.servedShare)} with the same staff and the same customers.`;
  if (gap <= 3) return `${base} That is a small gap, so staffing matters more than the plan today.`;
  return current === best.plan ? `${base} You are using the best plan.` : base;
}

function showComparison() {
  const options = readOptions();
  const results = comparePlans(options, 40);
  $("lesson").textContent = describe(results, options.plan);
  $("table").replaceChildren(
    ...results.map((result) => {
      const row = document.createElement("tr");
      row.className = result.plan === options.plan ? "current" : "";
      row.innerHTML = '<th scope="row"></th><td><div class="bar"><i></i><span></span></div></td><td></td>';
      row.cells[0].textContent = PLANS[result.plan].name;
      row.querySelector("i").style.width = percent(result.servedShare);
      row.querySelector("span").textContent = percent(result.servedShare);
      row.cells[2].textContent = `${result.averageWait.toFixed(1)}s`;
      return row;
    }),
  );
}

function showLabels() {
  const { baristas, crowd, lineLimit } = readOptions();
  $("baristasOut").textContent = baristas;
  $("crowdOut").textContent = crowd;
  $("lineLimitOut").textContent = lineLimit || "Never";
}

function markScenario(index) {
  [...$("scenarios").children].forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
}

function refresh() {
  showLabels();
  restart();
  showComparison();
}

for (const [key, { name, term, about }] of Object.entries(PLANS)) {
  const label = document.createElement("label");
  label.innerHTML = '<input type="radio" name="plan"><span></span><small></small>';
  label.children[0].value = key;
  label.children[1].textContent = name;
  label.children[2].textContent = `${about} Engineers call this "${term.toLowerCase()}".`;
  $("plans").append(label);
}
SCENARIOS.forEach(({ name, options }, index) => {
  const button = document.createElement("button");
  button.textContent = name;
  button.addEventListener("click", () => {
    writeOptions({ ...options, plan: readOptions().plan });
    markScenario(index);
    refresh();
  });
  $("scenarios").append(button);
});
for (const [term, meaning] of TERMS) {
  const item = document.createElement("div");
  item.append(
    Object.assign(document.createElement("dt"), { textContent: term }),
    Object.assign(document.createElement("dd"), { textContent: meaning }),
  );
  $("terms").append(item);
}

let settling;
controls.addEventListener("input", (event) => {
  if (event.target.name !== "plan") markScenario(-1);
  showLabels();
  clearTimeout(settling);
  settling = setTimeout(refresh, 200);
});
controls.addEventListener("submit", (event) => event.preventDefault());
$("start").addEventListener("click", () => {
  day++;
  restart();
});
$("pause").addEventListener("click", () => setPaused(!paused));

let last = performance.now();
function frame(now) {
  const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000)); // a hidden tab must not fast-forward
  last = now;
  if (!paused) {
    owed += seconds * Number($("speed").value);
    while (owed >= 0.1 && !cafe.done) {
      cafe.tick();
      owed -= 0.1;
    }
    if (cafe.done) owed = 0;
  }
  floor.draw(cafe, seconds, calm.matches);
  showScore();
  requestAnimationFrame(frame);
}

writeOptions({ ...SCENARIOS[0].options, plan: "random" });
markScenario(0);
refresh();
requestAnimationFrame(frame);
