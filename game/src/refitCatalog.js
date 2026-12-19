// Eighteen refit cards in six families of three. Six of the cards are storm-tagged:
// owning three of those gives STORM EYES 3/6 and makes gusts 10% softer.

export const REFIT_FAMILIES = [
  { id: 'long-legs', name: 'LONG LEGS', icon: 'fuel', index: 1 },
  { id: 'sea-legs', name: 'SEA LEGS', icon: 'wave', index: 2 },
  { id: 'engine-care', name: 'ENGINE CARE', icon: 'wrench', index: 3 },
  { id: 'storm-eyes', name: 'STORM EYES', icon: 'eye', index: 4 },
  { id: 'instruments', name: 'INSTRUMENTS', icon: 'speed', index: 5 },
  { id: 'rescue-kit', name: 'RESCUE KIT', icon: 'medevac', index: 6 },
];

export const REFITS = [
  { id: 'lean-mixture', name: 'LEAN MIXTURE', family: 'long-legs', familyStep: 'LONG LEGS 1/6', tier: 1, rarity: 'COMMON', desc: 'Burn 8% less at cruise', effect: { fuelBurnMult: 0.92 }, storm: false },
  { id: 'cruise-prop', name: 'CRUISE PROP', family: 'long-legs', familyStep: 'LONG LEGS 2/6', tier: 2, rarity: 'UNCOMMON', desc: 'Burn 12% less, +4 kt cruise', effect: { fuelBurnMult: 0.88, speedAdd: 4 }, storm: false },
  { id: 'long-range-tanks', name: 'LONG RANGE TANKS', family: 'long-legs', familyStep: 'LONG LEGS 3/6', tier: 3, rarity: 'RARE', desc: '+15% usable fuel aboard', effect: { fuelMult: 1.15 }, storm: false },
  { id: 'reinforced-chine', name: 'REINFORCED CHINE', family: 'sea-legs', familyStep: 'SEA LEGS 1/6', tier: 1, rarity: 'COMMON', desc: 'Hull damage taken down 20%', effect: { hullDamageMult: 0.8 }, storm: false },
  { id: 'float-struts', name: 'FLOAT STRUTS', family: 'sea-legs', familyStep: 'SEA LEGS 2/6', tier: 2, rarity: 'UNCOMMON', desc: 'Float damage taken down 25%', effect: { floatDamageMult: 0.75 }, storm: false },
  { id: 'bilge-pumps', name: 'BILGE PUMPS', family: 'sea-legs', familyStep: 'SEA LEGS 3/6', tier: 3, rarity: 'RARE', desc: 'Water landings forgive 12% sink', effect: { waterSinkMult: 0.88 }, storm: false },
  { id: 'cooler-baffles', name: 'COOLER BAFFLES', family: 'engine-care', familyStep: 'ENGINE CARE 1/6', tier: 1, rarity: 'COMMON', desc: 'Engines run 15% cooler', effect: { coolingAdd: 15 }, storm: false },
  { id: 'twin-magnetos', name: 'TWIN MAGNETOS', family: 'engine-care', familyStep: 'ENGINE CARE 2/6', tier: 2, rarity: 'UNCOMMON', desc: 'Thrust up 6% on both engines', effect: { thrustMult: 1.06 }, storm: false },
  { id: 'feather-prop', name: 'FEATHER PROP', family: 'engine-care', familyStep: 'ENGINE CARE 3/6', tier: 3, rarity: 'RARE', desc: 'Single-engine drag down 30%', effect: { asymDragMult: 0.7 }, storm: false },
  { id: 'barometer', name: 'BAROMETER', family: 'storm-eyes', familyStep: 'STORM EYES 1/6', tier: 1, rarity: 'COMMON', desc: 'Cell warnings arrive 5 s earlier', effect: { warnLeadSec: 5 }, storm: true },
  { id: 'doppler-pod', name: 'DOPPLER POD', family: 'storm-eyes', familyStep: 'STORM EYES 2/6', tier: 2, rarity: 'UNCOMMON', desc: 'Gust cells show 30% farther out', effect: { cellSightMult: 1.3 }, storm: true },
  { id: 'storm-eyes', name: 'STORM EYES', family: 'storm-eyes', familyStep: 'STORM EYES 3/6', tier: 3, rarity: 'RARE', desc: 'Gusts 10% softer in the core', effect: { gustMult: 0.9 }, storm: true },
  { id: 'wind-vane', name: 'WIND VANE', family: 'instruments', familyStep: 'INSTRUMENTS 1/6', tier: 1, rarity: 'COMMON', desc: 'Crosswind callout updates every second', effect: { windRefresh: 1 }, storm: true },
  { id: 'glide-computer', name: 'GLIDE COMPUTER', family: 'instruments', familyStep: 'INSTRUMENTS 2/6', tier: 2, rarity: 'UNCOMMON', desc: 'Glideslope ring 20% wider', effect: { glideTolMult: 1.2 }, storm: true },
  { id: 'flare-gun-sight', name: 'FLARE GUN SIGHT', family: 'instruments', familyStep: 'INSTRUMENTS 3/6', tier: 3, rarity: 'RARE', desc: 'Flares arc true in a 32 kt gust', effect: { flareWindMult: 0.6 }, storm: false },
  { id: 'hoist-winch', name: 'HOIST WINCH', family: 'rescue-kit', familyStep: 'RESCUE KIT 1/6', tier: 1, rarity: 'COMMON', desc: 'Patient lift takes 20 s less', effect: { liftTimeMult: 0.8 }, storm: false },
  { id: 'stretcher-bay', name: 'STRETCHER BAY', family: 'rescue-kit', familyStep: 'RESCUE KIT 2/6', tier: 2, rarity: 'UNCOMMON', desc: 'Rescue bonus +500 per soul', effect: { rescueBonus: 500 }, storm: false },
  { id: 'sea-anchor', name: 'SEA ANCHOR', family: 'rescue-kit', familyStep: 'RESCUE KIT 3/6', tier: 3, rarity: 'RARE', desc: 'Holds the hull in a 2 m swell', effect: { swellMult: 0.75 }, storm: true },
];

export function refitById(id) {
  return REFITS.find((r) => r.id === id) ?? null;
}

export function refitCount() {
  return REFITS.length;
}

export function stormRefitCount() {
  return REFITS.filter((r) => r.storm).length;
}

export function familyName(familyId) {
  return REFIT_FAMILIES.find((f) => f.id === familyId)?.name ?? familyId;
}

export function familyIcon(familyId) {
  return REFIT_FAMILIES.find((f) => f.id === familyId)?.icon ?? 'refit';
}

export function stormEyesCount(ownedIds) {
  return ownedIds.reduce((n, id) => n + (refitById(id)?.storm ? 1 : 0), 0);
}

export function gustSoftening(ownedIds) {
  const n = stormEyesCount(ownedIds);
  return Math.max(0.7, 1 - n * (0.10 / 3));
}

export function refitModifiers(ownedIds) {
  const mods = {
    fuelBurnMult: 1,
    fuelMult: 1,
    speedAdd: 0,
    hullDamageMult: 1,
    floatDamageMult: 1,
    waterSinkMult: 1,
    coolingAdd: 0,
    thrustMult: 1,
    asymDragMult: 1,
    warnLeadSec: 0,
    cellSightMult: 1,
    gustMult: 1,
    windRefresh: 2,
    glideTolMult: 1,
    flareWindMult: 1,
    liftTimeMult: 1,
    rescueBonus: 0,
    swellMult: 1,
  };
  for (const id of ownedIds) {
    const r = refitById(id);
    if (!r) continue;
    for (const [k, v] of Object.entries(r.effect)) {
      if (k.endsWith('Mult') || k === 'gustMult' || k === 'swellMult') mods[k] *= v;
      else mods[k] += v;
    }
  }
  mods.gustMult *= gustSoftening(ownedIds);
  return mods;
}

export function unownedRefits(ownedIds) {
  const owned = new Set(ownedIds);
  return REFITS.filter((r) => !owned.has(r.id));
}

/** Pick one refit offer, preferring lower tiers early and storm cards when asked. */
export function rollRefitOffer(ownedIds, rng, opts = {}) {
  const pool = unownedRefits(ownedIds);
  if (pool.length === 0) return null;
  const maxTier = opts.maxTier ?? 2;
  const weighted = pool.map((r) => {
    let w = r.tier === 1 ? 5 : r.tier === 2 ? 3 : 1.4;
    if (r.tier > maxTier) w *= 0.25;
    if (opts.preferStorm && r.storm) w *= 1.6;
    return { r, w };
  });
  const total = weighted.reduce((s, x) => s + x.w, 0);
  let pick = rng.next() * total;
  for (const item of weighted) {
    pick -= item.w;
    if (pick <= 0) return item.r;
  }
  return weighted[weighted.length - 1].r;
}

export function refitCardLines(refit) {
  return {
    name: refit.name,
    desc: refit.desc,
    familyStep: refit.familyStep,
    rarity: refit.rarity,
  };
}
