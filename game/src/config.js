// GOLDEN TURF — match configuration: canvas, pitch geometry, teams, timing.
// Every other module reads its numbers from here, so the game's shape lives in one place.

export const VIEW = { width: 1280, height: 720 };

/** The playable pitch, centred in the view with stadium around it. */
export const PITCH = {
  x: 90,
  y: 96,
  width: 1100,
  height: 528,
  goalWidth: 132, // the mouth of each goal, along the goal line
  goalDepth: 26, // how far the net box sticks out behind the line
  boxWidth: 176, // penalty box depth from each goal line
  boxHeight: 300,
  sixWidth: 62,
  sixHeight: 168,
  spotFromLine: 118, // penalty spot distance
  centreRadius: 74,
};

/** Match length in real seconds; the stadium clock scales it to a 90:00 display. */
export const MATCH_SECONDS = 180;
export const CLOCK_SCALE = 90 / MATCH_SECONDS; // display minutes per real second

export const TEAM_HOME = {
  name: 'COMETS',
  fullName: 'Azure Comets',
  kit: '#2e7fe0',
  kitDark: '#1756a5',
  trim: '#ffffff',
  skin: ['#f2c79b', '#c68863', '#8a5a3b', '#f7d7ae', '#6e452a'],
};

export const TEAM_AWAY = {
  name: 'WOLVES',
  fullName: 'Crimson Wolves',
  kit: '#d8404f',
  kitDark: '#9c2434',
  trim: '#ffd9dc',
  skin: ['#c68863', '#f2c79b', '#6e452a', '#f7d7ae', '#8a5a3b'],
};

/** Formation slots as fractions of pitch width/height, for a team attacking +x. */
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50, label: 'KEEPER' },
  { role: 'DF', x: 0.20, y: 0.24, label: 'BACK' },
  { role: 'DF', x: 0.20, y: 0.76, label: 'BACK' },
  { role: 'MF', x: 0.38, y: 0.50, label: 'ENGINE' },
  { role: 'FW', x: 0.55, y: 0.38, label: 'STRIKER' },
  { role: 'FW', x: 0.55, y: 0.64, label: 'WINGER' },
];

export const PLAYER = {
  radius: 13,
  walkSpeed: 168,
  sprintSpeed: 252,
  staminaDrain: 26, // per second while sprinting
  staminaRegen: 13,
  reach: 17, // how close the ball must be to control it
};

export const BALL = {
  radius: 8,
  friction: 0.42, // fraction of velocity kept per second is exp(-friction)
  dribbleSpeed: 0.92, // ball carrier keeps this share of ball speed glued
  passSpeed: 520,
  shotSpeed: 760,
  maxShotCharge: 1.6,
};

export const GOAL_CELEBRATION_SECONDS = 3.4;
export const KICKOFF_SECONDS = 1.1;
