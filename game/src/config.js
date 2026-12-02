// Velocity Vale GP — tuning constants. One job: every number that shapes the race lives here.
export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 640;
export const HUD_HEIGHT = 54;

export const TOTAL_LAPS = 3;
export const ROAD_HALF_WIDTH = 34; // half the asphalt width, in world px
export const TRACK_SAMPLES = 720; // centerline samples around the closed loop

// The circuit: control points of a closed Catmull-Rom loop, clockwise, start on the bottom straight.
export const TRACK_POINTS = [
  [300, 522], [520, 534], [716, 502], [828, 424], [802, 302], [882, 192],
  [764, 108], [566, 138], [436, 88], [282, 118], [152, 198], [192, 330], [142, 428],
];

export const CAR_LENGTH = 32;
export const CAR_WIDTH = 17;
export const CAR_RADIUS = 15;

export const ENGINE_ACCEL = 215; // px/s^2 at full throttle
export const BRAKE_DECEL = 330;
export const REVERSE_MAX = 62;
export const TOP_SPEED = 268; // px/s on asphalt
export const GRASS_TOP_SPEED = 92; // px/s off the asphalt
export const ROLLING_DRAG = 0.55; // 1/s velocity bleed with no throttle
export const GRASS_DRAG = 2.1;
export const STEER_RATE = 3.1; // rad/s at full lock, scaled by speed
export const KMH_PER_PX = 0.86; // display conversion: top speed reads about 231 km/h

export const COUNTDOWN_SECONDS = 3.2;

// The grid: player in scarlet, three rivals with their own pace and racing line offset.
export const DRIVERS = [
  { name: 'YOU', color: '#e53935', dark: '#8e1414', offset: 0, pace: 1.0 },
  { name: 'AZU', color: '#1e88e5', dark: '#0d47a1', offset: -13, pace: 0.94 },
  { name: 'MIO', color: '#fdd835', dark: '#b79b00', offset: 13, pace: 0.905 },
  { name: 'KEN', color: '#8e24aa', dark: '#4a1063', offset: -4, pace: 0.865 },
];
