// Layout, palette and pacing constants for Thistlewood Garden.
// Everything the game measures in one place: the canvas, the twelve beds, the clock and the can.

export const VIEW = { width: 1280, height: 720 };

// A muted cottage-garden palette: moss greens, warm soil, cream stone, brass highlights.
export const PALETTE = {
  skyDayTop: '#8fc4c0',
  skyDayLow: '#d7e6c4',
  skyDuskTop: '#4a5a7a',
  skyDuskLow: '#e2a86a',
  skyNightTop: '#1d2637',
  skyNightLow: '#3b4a5e',
  grass: '#6f9a54',
  grassDark: '#567c3f',
  grassLight: '#88b266',
  path: '#b39a72',
  pathDark: '#9a8260',
  soil: '#5a4030',
  soilWet: '#3d2a20',
  soilDry: '#7a5a3f',
  stone: '#c9c2ae',
  stoneDark: '#9a9382',
  wood: '#8a5f3c',
  woodDark: '#654329',
  roof: '#a4563f',
  roofDark: '#7d3f2e',
  cream: '#f3e8cf',
  ink: '#2a2118',
  inkSoft: '#5b4a37',
  gold: '#e8c15a',
  goldDeep: '#b8902f',
  water: '#6fb7d8',
  leaf: '#4f8f45',
  leafLight: '#7fbe5c',
  panel: 'rgba(38, 32, 24, 0.88)',
  panelLight: 'rgba(248, 240, 222, 0.94)',
};

// The clock: gates open at 6:00 and the day settles at 21:00 in about two and a half minutes.
export const DAY = {
  startMinutes: 6 * 60,
  endMinutes: 21 * 60,
  minutesPerSecond: 6.2,
  duskFadeMinutes: 240,
};

export const CAN = { capacity: 6 };

export const START = {
  coins: 42,
  selectedSeed: 'sunbell',
  seeds: { sunbell: 4, rootbeet: 3, dawnwheat: 2 },
};

// Four beds across, three down, laid out between the cottage and the market stall.
const BED_COLS = 4;
const BED_ROWS = 3;
const BED_W = 132;
const BED_H = 80;
const BED_GAP_X = 56;
const BED_GAP_Y = 52;
const BED_LEFT = 372;
const BED_TOP = 206;

export const BEDS = [];
for (let row = 0; row < BED_ROWS; row += 1) {
  for (let col = 0; col < BED_COLS; col += 1) {
    BEDS.push({
      id: `bed-${row}-${col}`,
      col,
      row,
      x: BED_LEFT + col * (BED_W + BED_GAP_X),
      y: BED_TOP + row * (BED_H + BED_GAP_Y),
      w: BED_W,
      h: BED_H,
    });
  }
}

export const PLACES = {
  cottage: { x: 56, y: 118, w: 268, h: 176 },
  well: { x: 104, y: 452, w: 92, h: 92 },
  stall: { x: 1082, y: 208, w: 154, h: 128 },
  bench: { x: 1060, y: 470, w: 140, h: 62 },
};

// The walkable band between the top readout and the tool tray.
export const FIELD = { x: 34, y: 132, w: 1212, h: 448 };

export const PLAYER = {
  startX: 268,
  startY: 372,
  speed: 148,
  radius: 15,
  reach: 74,
};

export const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 8;
