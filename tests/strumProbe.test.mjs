// The strum-pattern drill against the metronome, end to end, on synthesised
// takes whose answers are known.
//
// The author's report: the drill "doesn't match the metronome well and
// mis-detects strums, so correct playing looks wrong". This drives every stage
// between the speaker and the score with the shipping code (see
// tests/strumProbe.lib.mjs for what is real and what is modelled) over a matrix
// of sample rates, input levels, tempos, patterns, players and latencies, and
// holds the result to a stated tolerance.
//
// Run alone: node tests/run.mjs strumProbe    (PROBE_VERBOSE=1 for every row)

import {
  renderTake,
  analyse,
  detection,
  levelOf,
  runDrill,
  mean,
  sd,
  PLAYERS,
  LATENCIES,
} from './strumProbe.lib.mjs';
import { DOWN_DETECTION_LAG_MS, UP_DETECTION_LAG_MS } from '../src/lib/strumPattern.ts';

const CEIL = { hotMissed: 500, hotExtras: 220, hotClicks: 300 };
const VERBOSE = !!process.env.PROBE_VERBOSE;
let failures = 0;
const check = (label, ok, detail) => {
  if (!ok) failures += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${detail ? ` - ${detail}` : ''}`);
};
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-');

const CASES = [];
{
  const plan = [
    [60, ['D-DU-UD-', 'DUDUDUDU', '16.D-D-D-DUD-D-D-DU']],
    [90, ['D-DU-UD-', 'DUDUDUDU']],
    [120, ['D-DU-UD-', 'DUDUDUDU']],
    [160, ['D-D-D-D-']],
  ];
  let k = 0;
  for (const rate of [44100, 48000]) {
    for (const hot of [false, true]) {
      for (const [bpm, sources] of plan) {
        for (const source of sources) {
          // Every case is played on time once, and once by one of the others in turn.
          CASES.push({ rate, hot, bpm, source, player: PLAYERS[0], seed: 101 + k * 7 });
          CASES.push({ rate, hot, bpm, source, player: PLAYERS[1 + (k % (PLAYERS.length - 1))], seed: 102 + k * 7 });
          k += 1;
        }
      }
    }
  }
}

const started = Date.now();
const rows = [];
for (const c of CASES) {
  const take = renderTake(c);
  const heard = analyse(take);
  const det = detection(take, heard);
  const runs = LATENCIES.map((lat, i) => ({ lat, ...runDrill(take, heard, lat, c.seed * 31 + i) }));
  rows.push({ c, det, runs, level: levelOf(take), clicks: take.clicks.length });
}
const seconds = ((Date.now() - started) / 1000).toFixed(1);

const label = (c) =>
  `${c.rate / 1000}k ${c.hot ? '+14dB' : 'nom  '} ${String(c.bpm).padStart(3)} ${c.source.padEnd(19)} ${c.player.name}`;
if (VERBOSE) {
  for (const { c, det, runs, clicks } of rows) {
    const scored = runs.filter((x) => x.scored);
    const rot = scored.filter((x) => x.rotated).length;
    const scores = scored.map((x) => x.score);
    console.log(
      `  ${label(c)}  clicks ${clicks - det.clicksMissed}/${clicks}+${det.clicksFalse}` +
        `  strums -${det.missed.D}D -${det.missed.U}U +${det.extras}` +
        `  scored ${scored.length}/${runs.length} rot ${rot}` +
        (scores.length ? `  score ${Math.min(...scores)}-${Math.max(...scores)}` : ''),
    );
  }
}

console.log(`\nStrum probe: ${CASES.length} takes x ${LATENCIES.length} latency set-ups (${seconds}s)\n`);

const levels = (hot) => rows.filter((r) => r.c.hot === hot).map((r) => r.level.median).sort((a, b) => a - b);
const lv = (xs) => `rms median ${xs[0].toFixed(3)}-${xs[xs.length - 1].toFixed(3)}`;
console.log(`  input: nominal ${lv(levels(false))}, +14 dB ${lv(levels(true))}`);

const all = rows.flatMap((r) => r.runs.map((x) => ({ ...x, c: r.c })));
const scored = all.filter((x) => x.scored);
const unscored = all.length - scored.length;
const rotated = scored.filter((x) => x.rotated);
const share = (set, pred) => `${set.filter(pred).length}/${set.length}`;
console.log(`  runs dealt and scored: ${scored.length}/${all.length}` +
  ` (nominal ${share(all.filter((x) => !x.c.hot), (x) => x.scored)}, +14 dB ${share(all.filter((x) => x.c.hot), (x) => x.scored)})`);
console.log('  bar-origin rotations, by tempo (output latency reported | not reported):');
for (const bpm of [60, 90, 120, 160]) {
  const at = scored.filter((x) => x.c.bpm === bpm);
  console.log(`    ${bpm} BPM: ${share(at.filter((x) => x.lat.reported), (x) => x.rotated)} | ${share(at.filter((x) => !x.lat.reported), (x) => x.rotated)}`);
}
console.log('  by output latency (reported | not reported):');
for (const out of [10, 40, 150, 250]) {
  const at = scored.filter((x) => x.lat.out === out);
  console.log(`    ${out} ms: ${share(at.filter((x) => x.lat.reported), (x) => x.rotated)} | ${share(at.filter((x) => !x.lat.reported), (x) => x.rotated)}`);
}

// An unreported output latency (WebKit) cannot be seen by anything in the page.
// Once it and the input latency together pass half a beat, the bar line is a
// beat out whatever the drill does, so those runs are counted apart.
const unknowable = (x) => !x.lat.reported && x.lat.out + x.lat.input >= (30000 / x.c.bpm);
const rotatedKnowable = rotated.filter((x) => !unknowable(x));
const rotatedBlind = rotated.filter(unknowable);
console.log(`  rotations: ${rotatedKnowable.length} that the drill could have seen, ${rotatedBlind.length} beyond half a beat of unreported latency`);

const sum0 = (set, f) => set.reduce((n, r) => n + f(r), 0);
const hotRuns = all.filter((x) => x.c.hot);
const sighted = scored.filter((x) => !unknowable(x));
const heardTotal = sum0(sighted, (x) => x.heardCount);
const droppedTotal = sum0(sighted, (x) => x.dropped);
const settled = scored.filter((x) => !x.rotated && x.heardFirst);
const firstLost = settled.filter((x) => x.missedFirst > 0).length;
console.log(`  strokes the analyser heard that the drill then did not credit: ${droppedTotal}/${heardTotal}`);
console.log(`  unrotated runs whose first strum was heard but lost to the deal opening: ${firstLost}/${settled.length}`);

const sum = (set, f) => set.reduce((n, r) => n + f(r), 0);
const detOf = (hot) => {
  const set = rows.filter((r) => r.c.hot === hot);
  return {
    takes: set.length,
    D: sum(set, (r) => r.det.missed.D),
    U: sum(set, (r) => r.det.missed.U),
    extras: sum(set, (r) => r.det.extras),
    clicksMissed: sum(set, (r) => r.det.clicksMissed),
    clicksFalse: sum(set, (r) => r.det.clicksFalse),
    clicks: sum(set, (r) => r.clicks),
  };
};
const nominal = detOf(false);
const hot = detOf(true);
for (const [name, d] of [['nominal', nominal], ['+14 dB ', hot]]) {
  console.log(`  detection, ${name}: strums ${d.D} down + ${d.U} up missed, ${d.extras} extra;` +
    ` clicks ${d.clicksMissed}/${d.clicks} missed, ${d.clicksFalse} false (${d.takes} takes)`);
}

// Offset error from one unrotated run per take: once the bar line is right,
// latency does not enter the offsets.
const errs = { D: [], U: [] };
const errsBy = {};
for (const r of rows) {
  const x = r.runs.find((y) => y.scored && !y.rotated);
  if (!x) continue;
  for (const dir of ['D', 'U']) {
    errs[dir].push(...x.errors[dir]);
    const key = `${r.c.hot ? '+14 dB ' : 'nominal'} ${dir}`;
    (errsBy[key] ??= []).push(...x.errors[dir]);
  }
}
console.log(`  offset error, down: mean ${f1(mean(errs.D))} ms, sd ${f1(sd(errs.D))} ms (n ${errs.D.length})`);
console.log(`  offset error, up:   mean ${f1(mean(errs.U))} ms, sd ${f1(sd(errs.U))} ms (n ${errs.U.length})`);
for (const [k, v] of Object.entries(errsBy).sort()) console.log(`    ${k}: mean ${f1(mean(v))} sd ${f1(sd(v))} (n ${v.length})`);
console.log(`  (the matcher takes ${DOWN_DETECTION_LAG_MS} ms off a down and ${UP_DETECTION_LAG_MS} ms off an up)`);
if (rotated.length && VERBOSE) {
  console.log('  first rotated runs:');
  for (const x of rotated.slice(0, 12)) {
    console.log(`    ${label(x.c)} out ${x.lat.out}${x.lat.reported ? '' : ' unreported'} in ${x.lat.input}: by ${x.rotation}`);
  }
}

console.log('\nTolerance\n');
// Not asserted, and said out loud: at nominal level the click is never heard, so
// no run is dealt (the 6 Dec laptop session heard 1 click in 50 strums), and the
// offset bias above is the matcher's lag figures against this synth's strings.
console.log(`  known gap: nominal level deals ${all.filter((x) => !x.c.hot && x.scored).length}/${all.filter((x) => !x.c.hot).length} runs; offsets unasserted`);
check('every run at the +14 dB input hears the click, and is dealt and scored',
  hotRuns.every((x) => x.scored), `${hotRuns.filter((x) => !x.scored).length}/${hotRuns.length} not scored`);
check('no bar origin is rotated, 60-160 BPM, up to 290 ms round trip, where the latency is reported or under half a beat',
  rotatedKnowable.length === 0, `${rotatedKnowable.length}/${scored.length - rotatedBlind.length} rotated`);
check('no deal loses a first strum the analyser heard', firstLost === 0, `${firstLost}/${settled.length}`);
check('every stroke the analyser heard in a dealt bar is credited to its slot', droppedTotal === 0,
  `${droppedTotal}/${heardTotal}`);
// Ceilings on what the detector does today, so that it does not get worse. They
// are not goals: the numbers are the 8 Dec measurement on this synth.
check(`strums missed at +14 dB stay within ${CEIL.hotMissed}, extras within ${CEIL.hotExtras}`,
  hot.D + hot.U <= CEIL.hotMissed && hot.extras <= CEIL.hotExtras, `${hot.D + hot.U} missed, ${hot.extras} extra`);
check(`clicks missed at +14 dB stay within ${CEIL.hotClicks}, none invented at either level`,
  hot.clicksMissed <= CEIL.hotClicks && hot.clicksFalse + nominal.clicksFalse === 0,
  `${hot.clicksMissed} missed, ${hot.clicksFalse + nominal.clicksFalse} false`);

process.exit(failures ? 1 : 0);
