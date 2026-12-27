// Grade 1 ear training: the path, the questions and the judging. The cases are shared with Arpely (src/ear).
import { cases } from '../src/ear/cases.ts';

let failed = 0;
for (const [name, run] of cases) {
  try { run(); console.log(`PASS  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}: ${e.message}`); }
}
process.exit(failed ? 1 : 0);
