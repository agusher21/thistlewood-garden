// The almanac: which season it is, what day of it, what the sky is doing and what tomorrow
// holds. The season is the garden's whole economy, so it lives in its own small module.

import { DAY, DAYS_PER_SEASON, SEASON_NAMES } from './config.js';

// A tiny deterministic generator so a seeded day always brings the same weather.
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const WEATHER = {
  clear: { name: 'Clear sky', rain: 0, growth: 1, icon: 'sun' },
  bright: { name: 'Bright sun', rain: 0, growth: 1.12, icon: 'sun' },
  overcast: { name: 'Overcast', rain: 0, growth: 0.95, icon: 'cloud' },
  drizzle: { name: 'Drizzle', rain: 26, growth: 1.05, icon: 'rain' },
  downpour: { name: 'Downpour', rain: 52, growth: 1.0, icon: 'rain' },
};

export function seasonName(state) {
  return SEASON_NAMES[state.season] ?? SEASON_NAMES[0];
}

export function seasonNumber(state) {
  return state.season + 1;
}

export function daysLeftInSeason(state) {
  return DAYS_PER_SEASON - state.dayInSeason + 1;
}

/** Advances the calendar by one morning and rolls the weather. */
export const FAIR_DAY = 8;

/** The harvest fair closes every season: prices and orders pay better for one day. */
export function isFairDay(state) {
  return state.dayInSeason === FAIR_DAY;
}

export function daysToFair(state) {
  return (FAIR_DAY - state.dayInSeason + DAYS_PER_SEASON) % DAYS_PER_SEASON;
}

/** Three mornings of weather, so the calendar can be read as a plan rather than a surprise. */
export function rollForecast(state, rng) {
  const days = [];
  let probe = { season: state.season };
  for (let i = 0; i < 3; i += 1) {
    days.push(rollWeather(probe, rng));
    probe = { season: (probe.season + (i === 2 ? 1 : 0)) % 4 };
  }
  return days;
}

export function advanceCalendar(state, rng) {
  const before = state.season;
  state.dayInSeason += 1;
  if (state.dayInSeason > DAYS_PER_SEASON) {
    state.dayInSeason = 1;
    state.season = (state.season + 1) % SEASON_NAMES.length;
    if (state.season === 0) state.year += 1;
  }
  state.weather = rollWeather(state, rng);
  state.forecast = rollForecast(state, rng);
  return { seasonChanged: state.season !== before, season: seasonName(state), day: state.dayInSeason };
}

export function rollWeather(state, rng) {
  const r = rng();
  if (state.season === 3) return r < 0.42 ? 'overcast' : r < 0.72 ? 'drizzle' : 'clear';
  if (state.season === 2) return r < 0.3 ? 'drizzle' : r < 0.55 ? 'downpour' : 'overcast';
  if (state.season === 1) return r < 0.45 ? 'bright' : r < 0.8 ? 'clear' : 'overcast';
  return r < 0.34 ? 'drizzle' : r < 0.62 ? 'clear' : 'bright';
}

export function weatherInfo(state) {
  return WEATHER[state.weather] ?? WEATHER.clear;
}

export function weatherByKey(key) {
  return WEATHER[key] ?? WEATHER.clear;
}

/** 6:00 through 21:00 as a readable garden clock. */
export function clockText(minutes) {
  const total = Math.floor(minutes);
  const hour = Math.floor(total / 60) % 24;
  const minute = total % 60;
  const suffix = hour >= 12 ? 'pm' : 'am';
  const shown = hour % 12 === 0 ? 12 : hour % 12;
  return `${shown}:${String(minute).padStart(2, '0')} ${suffix}`;
}

/** How much of the working day is spent, 0 at dawn and 1 at dusk. */
export function dayProgress(state) {
  const span = DAY.endMinutes - DAY.startMinutes;
  return Math.min(1, Math.max(0, (state.minutes - DAY.startMinutes) / span));
}

/** 0 in flat daylight, 1 at full dusk: how far the light has fallen. */
export function duskAmount(state) {
  const left = DAY.endMinutes - state.minutes;
  if (left >= DAY.duskFadeMinutes) return 0;
  return Math.min(1, Math.max(0, 1 - left / DAY.duskFadeMinutes));
}
