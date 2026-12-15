// Hangerő-szorzók hangonként (1.0 = alap hangerő, 0.5 = fele olyan hangos, 1.3 = kicsit ráemelve)
const SFX_VOLUMES = {
  flip: 0.9,
  tick: 0.75,
  reroll: 0.85,
  bomb_tick: 0.8,
  explosion: 0.75,
  win: 0.85,
  lose: 0.85,
  danger: 0.9,
  end: 0.85,
  event: 0.85,

  // QTE eseményhangok
  mindenkiiszik: 0.8,
  cigiszunet: 0.85,
  traktor: 0.7,
  teliszulinap: 0.85,
  telefonkezelo: 0.85,
  hanyas: 0.8,
  sor: 0.85,
  magyarpeter: 0.8
};

// Fájlnevek a soundeffects/ mappából
const SFX_FILES = {
  flip: 'soundeffects/kartya.wav',
  tick: 'soundeffects/tick.wav',
  reroll: 'soundeffects/reroll.wav',
  bomb_tick: 'soundeffects/bomb_tick.wav',
  explosion: 'soundeffects/explosion.wav',
  win: 'soundeffects/win.wav',
  lose: 'soundeffects/lose.wav',
  end: 'soundeffects/end.wav',

  mindenkiiszik: 'soundeffects/mindenkiiszik.wav',
  cigiszunet: 'soundeffects/cigiszunet.wav',
  traktor: 'soundeffects/traktor.wav',
  hanyas: 'soundeffects/hanyas.wav',
  sor: 'soundeffects/sor.wav',
  magyarpeter: 'soundeffects/magyarpeter.wav'
};