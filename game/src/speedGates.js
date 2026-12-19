// Speed gates along the course. Holding a gate inside its band pays +400 and
// extends the discipline streak; arriving off-speed breaks it.

export const GATE_POINTS = 400;

export function createSpeedGates(sortie, rng) {
  const gates = [];
  const n = sortie.gateCount;
  for (let i = 0; i < n; i += 1) {
    const s = sortie.courseLength * (0.12 + (i / Math.max(1, n)) * 0.8) + rng.range(-0.04, 0.04);
    const bandLow = i % 4 === 3 ? 70 : 72;
    const bandHigh = i % 4 === 3 ? 86 : 84;
    gates.push({
      id: `gate-${i + 1}`,
      index: i + 1,
      s: Math.max(0.1, Math.min(sortie.courseLength - 0.12, s)),
      lat: rng.range(-0.07, 0.07),
      bandLow,
      bandHigh,
      held: false,
      missed: false,
    });
  }
  return gates.sort((a, b) => a.s - b.s);
}

export function checkSpeedGates(state, gates) {
  const events = [];
  for (const gate of gates) {
    if (gate.held || gate.missed) continue;
    if (state.s >= gate.s) {
      const onSpeed = state.ias >= gate.bandLow && state.ias <= gate.bandHigh;
      if (onSpeed) {
        gate.held = true;
        events.push({ type: 'gate', good: true, gate, points: GATE_POINTS, label: `SPEED GATE ${gate.index} HELD` });
      } else {
        gate.missed = true;
        events.push({ type: 'gate', good: false, gate, points: 0, label: `SPEED GATE ${gate.index} OFF SPEED` });
      }
    }
  }
  return events;
}

export function nextGate(gates, state) {
  return gates.find((g) => !g.held && !g.missed && g.s >= state.s - 0.01) ?? null;
}

export function gateProgress(gates) {
  return { held: gates.filter((g) => g.held).length, total: gates.length };
}

export function gateCallout(gate, state) {
  if (!gate) return null;
  const meters = Math.max(0, Math.round((gate.s - state.s) * 1852));
  return {
    title: `SPEED GATE ${gate.index}`,
    detail: `BAND ${gate.bandLow}-${gate.bandHigh} KT - ${meters} M`,
    onSpeed: state.ias >= gate.bandLow && state.ias <= gate.bandHigh,
  };
}
