// Every count in the title is derived from the data arrays, so the title formula
// and the live game can never drift apart.

import { SORTIES, totalStages, totalRescues } from './sortieBoard.js';
import { FRONTS } from './stormFronts.js';
import { REFITS } from './refitCatalog.js';
import { FEATS } from './featLedger.js';

export const COUNTS = Object.freeze({
  sorties: SORTIES.length,
  stages: totalStages(),
  fronts: FRONTS.length,
  refits: REFITS.length,
  feats: FEATS.length,
  rescues: totalRescues(),
});

export const TITLE_COUNTS = `${COUNTS.sorties} sorties, ${COUNTS.stages} stages, ${COUNTS.fronts} storm fronts, ${COUNTS.refits} refits, ${COUNTS.feats} feats`;

export const TITLE_LONG = `EMBER WAKE: ${TITLE_COUNTS} - fly a rescue flying boat through Ha Long Bay before Typhoon No. 9, threading gust cells ahead of a closing storm wall`;

export function assertCounts() {
  const expected = { sorties: 9, stages: 18, fronts: 3, refits: 18, feats: 20, rescues: 9 };
  for (const [k, v] of Object.entries(expected)) {
    if (COUNTS[k] !== v) throw new Error(`count mismatch ${k}: ${COUNTS[k]} != ${v}`);
  }
  return true;
}
