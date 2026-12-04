// `npm run sim`: plays the suite and writes sim/report.md.
import { median, writeReport } from "./report.ts";

const REPORT_PATH = "sim/report.md";

const { suite, checks } = writeReport(REPORT_PATH);
for (const config of suite.configs) {
  const placements = config.games.map((g) => g.placements);
  console.log(
    `${config.name}: ${config.games.length} games, placements median ${median(placements)} ` +
      `(min ${Math.min(...placements)}, max ${Math.max(...placements)})`,
  );
}
for (const c of checks) {
  console.log(`${c.id}: ${c.passed ? "pass" : "FAIL"} (${c.measured}, limit ${c.limit})`);
}
console.log(`Report written to ${REPORT_PATH}`);
if (checks.some((c) => !c.passed)) process.exitCode = 1;
