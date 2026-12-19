// Engine health: thrust, temperature, asymmetric pull and the engine note.

export function engineThrustPct(enginePct) {
  return Math.max(0, Math.min(100, enginePct));
}

export function engineThrustLoss(enginePct) {
  return Math.round((1 - Math.max(0, Math.min(100, enginePct)) / 100) * 54);
}

export function engineLine(damage) {
  const right = Math.round(damage.rightEngine ?? 100);
  const left = Math.round(damage.leftEngine ?? 100);
  if (right < 100) {
    return {
      label: `RIGHT ENGINE ${right}%`,
      detail: `thrust down ${engineThrustLoss(right)}%`,
      color: right < 60 ? '#d9432f' : '#ffb23e',
    };
  }
  if (left < 100) {
    return {
      label: `LEFT ENGINE ${left}%`,
      detail: `thrust down ${engineThrustLoss(left)}%`,
      color: left < 60 ? '#d9432f' : '#ffb23e',
    };
  }
  return { label: 'ENGINES 100%', detail: 'both turning clean', color: '#3f9a6a' };
}

export function engineTemps(state, damage, mods = {}) {
  const base = 62 + state.throttle * 46 + (state.alt < 200 ? 4 : 0);
  const cooling = mods.coolingAdd ?? 0;
  const leftCool = Math.max(20, Math.min(130, base - cooling + (100 - (damage.leftEngine ?? 100)) * 0.28));
  const rightCool = Math.max(20, Math.min(130, base - cooling + (100 - (damage.rightEngine ?? 100)) * 0.36));
  return {
    leftCool: Math.round(leftCool),
    rightCool: Math.round(rightCool),
    hot: leftCool > 108 || rightCool > 108,
  };
}

export function asymmetricPull(damage) {
  const left = engineThrustPct(damage.leftEngine ?? 100);
  const right = engineThrustPct(damage.rightEngine ?? 100);
  return (right - left) * 0.02;
}

export function engineNote(throttle, speed, damage) {
  const rpm = 1500 + throttle * 1300 + speed * 4;
  const rough = (100 - (damage.rightEngine ?? 100)) * 0.02;
  return { rpm: Math.round(rpm), rough, frequencyHz: 55 + throttle * 95 + rough * 12 };
}
