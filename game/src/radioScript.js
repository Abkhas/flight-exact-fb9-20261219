// Radio lines for Hanh at Harbour Radio. Lines are selected by event and by the
// live front/wind state; the cover and cockpit lines are the staged states of the
// same radioLine() function.

export const RADIO_SPEAKER = { name: 'HANH', role: 'HARBOUR RADIO', avatar: 'hanh' };

export function radioLine(event, ctx = {}) {
  const front = ctx.frontName ?? 'THE EYEWALL';
  const gust = ctx.gustKt ?? 32;
  const xwind = ctx.xwindKt ?? 12;
  const head = ctx.headKt ?? 15;
  const runway = ctx.runway ?? '27';
  const lane = ctx.runway ?? '24';
  switch (event) {
    case 'cover':
      return {
        ...RADIO_SPEAKER,
        text: `Flare path lit on ${runway}, wind 310 at 19 gusting ${gust}. Come home, Seven.`,
      };
    case 'cockpit':
      return {
        ...RADIO_SPEAKER,
        text: `Swell one metre at Cua Van, wind from the north-east. Lane ${lane} is lit.`,
      };
    case 'intro':
      return {
        ...RADIO_SPEAKER,
        text: `Seven, ${front} is moving. Runway ${runway} is yours when you are ready.`,
      };
    case 'cellWarning':
      return {
        ...RADIO_SPEAKER,
        text: ctx.text ?? `Cell over the Narrows, gusting ${gust}. Bank into it or go around.`,
      };
    case 'bingo':
      return {
        ...RADIO_SPEAKER,
        text: `Seven, you are below bingo for ${runway}. Straight in or press on - your call.`,
      };
    case 'goAround':
      return {
        ...RADIO_SPEAKER,
        text: `Seven, you are sinking fast on ${lane}. Go around or ride it in.`,
      };
    case 'cleanTurn':
      return {
        ...RADIO_SPEAKER,
        text: `Nice turn, Seven. Keep the ball centred and the wall stays behind you.`,
      };
    case 'onRails':
      return {
        ...RADIO_SPEAKER,
        text: `You are on rails, Seven. Do not let the gust catch you wings-level.`,
      };
    case 'finalApproach':
      return {
        ...RADIO_SPEAKER,
        text: ctx.text ?? `Lane ${lane} ahead. Wind ${ctx.windDir ?? 310} at ${ctx.windKt ?? 19}, gusting ${gust}.`,
      };
    case 'landing':
      return {
        ...RADIO_SPEAKER,
        text: ctx.text ?? `Hai Au 07 is down. Welcome back, Seven.`,
      };
    case 'turnaround':
      return {
        ...RADIO_SPEAKER,
        text: `Wall is ${ctx.wallNm ?? '2.8'} NM behind. Every minute on the ramp is a minute closer.`,
      };
    case 'debrief':
      return {
        ...RADIO_SPEAKER,
        text: `Typhoon No. 9 made landfall behind you. Everyone is home.`,
      };
    default:
      return {
        ...RADIO_SPEAKER,
        text: `Hai Au 07, Harbour Radio. ${front} is closing.`,
      };
  }
}

export function radioForState(state, event = 'intro') {
  const runway = state.runway ?? '27';
  const frontName = state.frontName ?? 'THE EYEWALL';
  return radioLine(event, {
    frontName,
    gustKt: Math.round(state.gustKt ?? state.gustNow ?? 32),
    xwindKt: state.xwindKt ?? 12,
    headKt: state.headKt ?? 15,
    runway,
    lane: runway,
    wallNm: (state.wallNm ?? 2.8).toFixed(1),
    text: state.radioText,
    windDir: state.windDirDeg ?? 310,
    windKt: state.windKt ?? 19,
  });
}
