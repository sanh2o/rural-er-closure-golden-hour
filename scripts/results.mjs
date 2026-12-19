import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateCommunity } from '../web/js/model.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'web/data/communities.json'), 'utf8'));

const header = 'id,community,detour_km,winter_total_min,extra_min,extra_stroke_neurons_M,trauma_drop_pts,annual_locum_cad,annual_medevac_cad,nh_closed_snaps';
const lines = [header];
for (const c of data.communities) {
  const e = evaluateCommunity(c, { speedKmh: 50, dispatchLagMin: 18 });
  lines.push([
    c.id, `"${c.name}"`, c.detour_km.toFixed(0), e.divertedTotalMin.toFixed(1),
    e.extraMin.toFixed(1), e.extraNeuronsLostM.toFixed(1), e.traumaDropPts.toFixed(1),
    e.annualLocumCad.toFixed(0), e.annualMedevacCad.toFixed(0), c.nh_observed_closed_snaps,
  ].join(','));
}
fs.writeFileSync(path.join(root, 'results/results.csv'), lines.join('\n') + '\n', 'utf8');

const arch = data.archive_summary;
const md = [
  '# Results — Rural ER Closure Detour & Golden-Hour Clock · BC',
  '',
  `- Archived Northern Health ER status snapshots parsed: **${arch.snapshot_count}** (${arch.facilities_monitored} facilities)`,
  `- Observed non-open (Temporarily Closed) snapshot readings: **${arch.total_non_open_events}**`,
  `- Communities modeled under winter snowpack (50 km/h + 18 min EMS lag): **${data.communities.length}** (all 8 exceed 60-min golden hour)`,
  '',
].join('\n');
fs.writeFileSync(path.join(root, 'results/RESULTS.md'), md, 'utf8');
console.log(`Wrote ${data.communities.length} community rows to results/results.csv and results/RESULTS.md`);
