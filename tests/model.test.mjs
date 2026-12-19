import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cardiacSurvivalPct, strokeNeuronsLostM, traumaGoldenHourSurvivalPct, evaluateCommunity } from '../web/js/model.js';

const data = JSON.parse(fs.readFileSync(new URL('../web/data/communities.json', import.meta.url), 'utf8'));
const fsj = data.communities.find((c) => c.id === 'fort-st-james');
const fn = data.communities.find((c) => c.id === 'fort-nelson');

test('dataset parses real nh_er archive (>= 50 snapshots, 18 facilities)', () => {
  assert.ok(data.archive_summary.snapshot_count >= 50);
  assert.equal(data.archive_summary.facilities_monitored, 18);
  assert.ok(data.archive_summary.total_non_open_events >= 1);
  assert.equal(data.communities.length, 8);
});

test('explicit zero annualClosureHrs yields zero locum and zero medevac cost', () => {
  const r = evaluateCommunity(fsj, { annualClosureHrs: 0 });
  assert.equal(r.annualLocumCad, 0);
  assert.equal(r.annualMedevacCad, 0);
  assert.equal(r.estMedevacTrips, 0);
});

test('explicit zero dispatchLagMin isolates pure drive time', () => {
  const r = evaluateCommunity(fsj, { dispatchLagMin: 0, speedKmh: 62 });
  assert.ok(Math.abs(r.detourDriveMin - 60) < 1e-6);
  assert.ok(Math.abs(r.divertedTotalMin - 60) < 1e-6);
});

test('winter speed strictly increases diversion time over dry summer', () => {
  const dry = evaluateCommunity(fsj, { speedKmh: 85 });
  const snow = evaluateCommunity(fsj, { speedKmh: 50 });
  assert.ok(snow.divertedTotalMin > dry.divertedTotalMin);
  assert.ok(snow.extraNeuronsLostM > dry.extraNeuronsLostM);
});

test('stroke neuron loss equals 1.9M per extra minute (Saver 2006)', () => {
  assert.ok(Math.abs(strokeNeuronsLostM(10) - 19.0) < 1e-9);
  assert.equal(strokeNeuronsLostM(0), 0);
});

test('cardiac survival decays monotonically with delay', () => {
  assert.ok(cardiacSurvivalPct(10) > cardiacSurvivalPct(25));
  assert.ok(cardiacSurvivalPct(25) > cardiacSurvivalPct(50));
});

test('trauma survival drops sharply past the 60-min golden hour', () => {
  assert.ok(traumaGoldenHourSurvivalPct(30) > 80);
  assert.ok(traumaGoldenHourSurvivalPct(120) < 20);
});

test('Fort Nelson ground diversion exceeds the 270-min tPA stroke window in snow', () => {
  const r = evaluateCommunity(fn, { speedKmh: 50, dispatchLagMin: 18 });
  assert.equal(r.exceedsTpaWindow, true);
  assert.equal(r.exceedsGoldenHour, true);
});

test('higher locum hourly rate increases annualLocumCad linearly', () => {
  const a = evaluateCommunity(fsj, { locumCadHr: 250 });
  const b = evaluateCommunity(fsj, { locumCadHr: 500 });
  assert.ok(Math.abs(b.annualLocumCad / a.annualLocumCad - 2.0) < 1e-6);
});

test('netCostDiffCad equals annualLocumCad minus annualMedevacCad', () => {
  const r = evaluateCommunity(fsj);
  assert.ok(Math.abs(r.netCostDiffCad - (r.annualLocumCad - r.annualMedevacCad)) < 1e-6);
});

test('all 8 communities flag exceedsGoldenHour under ice storm (35 km/h)', () => {
  for (const c of data.communities) {
    const r = evaluateCommunity(c, { speedKmh: 35, dispatchLagMin: 18 });
    assert.equal(r.exceedsGoldenHour, true, `${c.id} did not exceed 60 min`);
  }
});

test('diverted cardiac survival is strictly <= local survival', () => {
  for (const c of data.communities) {
    const r = evaluateCommunity(c);
    assert.ok(r.divCardiacPct <= r.localCardiacPct);
  }
});
