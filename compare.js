import { comparePlans } from "./src/cafe.js";
import { PLANS } from "./src/plans.js";
import { SCENARIOS } from "./src/scenarios.js";

for (const { name, options } of SCENARIOS) {
  console.log(`\n${name}`);
  console.table(
    Object.fromEntries(
      comparePlans(options, 40).map((r) => [
        PLANS[r.plan].name,
        {
          "served %": Math.round(r.servedShare * 100),
          "average wait (s)": Number(r.averageWait.toFixed(1)),
          "slowest 5% wait over (s)": Number(r.slowWait.toFixed(1)),
        },
      ]),
    ),
  );
}
