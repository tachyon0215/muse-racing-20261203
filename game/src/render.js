// Velocity Vale GP — canvas renderer. One job: draw the circuit, the cars and every HUD readout.
import { HUD_HEIGHT, ROAD_HALF_WIDTH, TOTAL_LAPS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { MODE_COUNTDOWN, MODE_FINISHED, MODE_PAUSED, MODE_RACING, MODE_TITLE, formatTime, playerCar, positionOf, speedKmh, standings } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawWorld(ctx, world) {
  drawGrass(ctx, world);
  drawTrack(ctx, world);
  for (const tree of world.trees) drawTree(ctx, tree);
  const order = [...world.cars].sort((a, b) => a.y - b.y);
  for (const car of order) drawCar(ctx, car);
  drawHud(ctx, world);
  if (world.mode === MODE_TITLE) drawTitle(ctx, world);
  if (world.mode === MODE_COUNTDOWN) drawCountdown(ctx, world);
  if (world.mode === MODE_PAUSED) drawPause(ctx);
  if (world.mode === MODE_FINISHED) drawResults(ctx, world);
}

function drawGrass(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  g.addColorStop(0, '#37963d');
  g.addColorStop(1, '#2a7a30');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Mowing stripes, clipped inside the infield and aprons alike: simple rotated bands.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#ffffff';
  for (let x = -VIEW_HEIGHT; x < VIEW_WIDTH + VIEW_HEIGHT; x += 92) {
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 46, 0); ctx.lineTo(x + 46 + VIEW_HEIGHT * 0.36, VIEW_HEIGHT); ctx.lineTo(x + VIEW_HEIGHT * 0.36, VIEW_HEIGHT);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  for (const p of world.grassPatches) {
    ctx.fillStyle = p.dark ? 'rgba(20,80,24,0.20)' : 'rgba(190,255,170,0.13)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  // Grandstand block along the bottom straight.
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(352, 596, 250, 34);
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(352, 596, 250, 7);
  ctx.fillStyle = '#ffecb3';
  for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) ctx.fillRect(360 + i * 11, 608 + j * 10, 5, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('VELOCITY VALE GRANDSTAND', 477, 592);
}

function trackPath(ctx, world) {
  const s = world.track.samples;
  ctx.beginPath();
  ctx.moveTo(s[0].x, s[0].y);
  for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y);
  ctx.closePath();
}

function drawTrack(ctx, world) {
  const w2 = ROAD_HALF_WIDTH * 2;
  // Kerb: white underlay, then red dashes, then asphalt.
  trackPath(ctx, world);
  ctx.strokeStyle = '#f5f5f5';
  ctx.lineWidth = w2 + 14;
  ctx.lineJoin = 'round';
  ctx.stroke();
  trackPath(ctx, world);
  ctx.strokeStyle = '#d32f2f';
  ctx.lineWidth = w2 + 14;
  ctx.setLineDash([26, 26]);
  ctx.stroke();
  ctx.setLineDash([]);
  trackPath(ctx, world);
  ctx.strokeStyle = '#3c4148';
  ctx.lineWidth = w2;
  ctx.stroke();
  // Edge lines.
  for (const side of [-1, 1]) {
    const s = world.track.samples;
    ctx.beginPath();
    for (let i = 0; i <= s.length; i++) {
      const sm = s[i % s.length];
      const x = sm.x + sm.nx * side * (ROAD_HALF_WIDTH - 3);
      const y = sm.y + sm.ny * side * (ROAD_HALF_WIDTH - 3);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Dashed centre line.
  trackPath(ctx, world);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 22]);
  ctx.stroke();
  ctx.setLineDash([]);
  drawFinishLine(ctx, world);
  // Start gantry label.
  const s0 = world.track.samples[0];
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('START / FINISH', s0.x, s0.y + ROAD_HALF_WIDTH + 30);
}

function drawFinishLine(ctx, world) {
  // A checkered band across the asphalt at sample 0 — crossing it is what counts laps.
  const s0 = world.track.samples[0];
  const cols = 8, rows = 4;
  const cw = (ROAD_HALF_WIDTH * 2) / cols, ch = 9;
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(Math.atan2(s0.ty, s0.tx));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#f8f8f8';
      ctx.fillRect(-ch * rows / 2 + r * ch, -ROAD_HALF_WIDTH + c * cw, ch, cw);
    }
  }
  ctx.restore();
}

function drawTree(ctx, t) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.arc(t.x + 3, t.y + 4, t.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1b5e20';
  ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e7d32';
  ctx.beginPath(); ctx.arc(t.x - 2, t.y - 2, t.r * 0.62, 0, Math.PI * 2); ctx.fill();
}

function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  rr(ctx, -15, -6, 32, 17, 6); ctx.fill();
  // Wheels.
  ctx.fillStyle = '#111';
  for (const [wx, wy] of [[-11, -10], [9, -10], [-11, 6], [9, 6]]) ctx.fillRect(wx, wy, 8, 5);
  // Body.
  ctx.fillStyle = car.color;
  rr(ctx, -16, -8.5, 32, 17, 6); ctx.fill();
  ctx.fillStyle = car.dark;
  rr(ctx, -16, -8.5, 10, 17, 5); ctx.fill(); // tail
  rr(ctx, 9, -8.5, 7, 17, 3); ctx.fill(); // nose band
  // Cockpit and driver helmet.
  ctx.fillStyle = '#263238';
  rr(ctx, -4, -5.5, 10, 11, 4); ctx.fill();
  ctx.fillStyle = '#eceff1';
  ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  // Front wheels turned with steering.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(12, -1, 4, 2);
  ctx.restore();
  // Name tag for the player so screenshots read instantly.
  if (car.isPlayer) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    const label = '▼ YOU';
    const wdt = ctx.measureText(label).width + 8;
    ctx.fillRect(car.x - wdt / 2, car.y - 34, wdt, 13);
    ctx.fillStyle = '#ffeb3b';
    ctx.fillText(label, car.x, car.y - 24);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,14,10,0.78)';
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 8); ctx.stroke();
}

function drawHud(ctx, world) {
  const p = playerCar(world);
  ctx.fillStyle = 'rgba(8,14,10,0.85)';
  ctx.fillRect(0, 0, VIEW_WIDTH, HUD_HEIGHT);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`LAP ${Math.min(p.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 16, 35);
  ctx.fillStyle = '#ffeb3b';
  ctx.fillText(`POS ${positionOf(world, p)}/4`, 170, 35);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(`TIME ${formatTime(world.raceTime)}`, 436, 35);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#90caf9';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`LAST ${formatTime(p.lastLap)}`, 700, 34);
  ctx.fillStyle = '#a5d6a7';
  ctx.fillText(`BEST ${formatTime(p.bestLap)}`, 944, 34);
  // Standings strip, right side.
  const rows = standings(world);
  panel(ctx, 796, 64, 148, 8 + rows.length * 19);
  ctx.font = 'bold 12px monospace';
  rows.forEach((car, i) => {
    ctx.fillStyle = car.color;
    ctx.fillRect(806, 76 + i * 19, 10, 10);
    ctx.fillStyle = car.isPlayer ? '#ffeb3b' : '#e0e0e0';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1} ${car.name}${car.finished ? ' ✓' : ''}`, 822, 85 + i * 19);
  });
  // Speed readout, bottom right: the big number screenshots must show.
  panel(ctx, 742, 540, 202, 86);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${speedKmh(p)}`, 822, 584);
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#ffeb3b';
  ctx.fillText('km/h', 896, 584);
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#bdbdbd';
  ctx.fillText(p.offTrack && world.mode === MODE_RACING ? 'OFF TRACK — SLOW!' : 'SPEED', 843, 606);
  // Speed bar.
  ctx.fillStyle = '#37474f';
  ctx.fillRect(758, 592, 170, 6);
  ctx.fillStyle = p.offTrack ? '#ef5350' : '#66bb6a';
  ctx.fillRect(758, 592, Math.min(170, Math.abs(p.speed) / 268 * 170), 6);
  if (world.messageTimer > 0 && world.message) {
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffeb3b';
    ctx.fillText(world.message, VIEW_WIDTH / 2, 120);
  }
}

function drawTitle(ctx, world) {
  panel(ctx, 196, 128, 568, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffeb3b';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('VELOCITY VALE', 480, 196);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px monospace';
  ctx.fillText('GRAND PRIX', 480, 234);
  ctx.font = '15px monospace';
  ctx.fillStyle = '#c8e6c9';
  ctx.fillText(`Out-drive AZU, MIO and KEN over ${TOTAL_LAPS} laps of the Vale circuit.`, 480, 272);
  ctx.fillText('Cross the checkered START / FINISH line to count each lap.', 480, 294);
  ctx.fillText('Grass is slow — keep all four wheels on the asphalt.', 480, 316);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('ENTER or CLICK to start the countdown', 480, 356);
  ctx.font = '13px monospace';
  ctx.fillStyle = '#bdbdbd';
  ctx.fillText('Drive: ↑↓←→ / WASD · Mouse: hold + point · P pause · R restart', 480, 388);
}

function drawCountdown(ctx, world) {
  const n = Math.ceil(world.countdown);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, HUD_HEIGHT, VIEW_WIDTH, VIEW_HEIGHT - HUD_HEIGHT);
  ctx.fillStyle = n <= 1 ? '#69f0ae' : '#ffeb3b';
  ctx.font = 'bold 120px monospace';
  ctx.fillText(n >= 1 ? `${n}` : 'GO!', 480, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('LIGHTS OUT SOON — HOLD YOUR LINE', 480, 380);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('PAUSED', 480, 320);
  ctx.font = '16px monospace';
  ctx.fillText('P to resume · R to restart the race', 480, 356);
}

function drawResults(ctx, world) {
  panel(ctx, 252, 150, 456, 320);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffeb3b';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('🏁 RACE COMPLETE', 480, 202);
  const p = playerCar(world);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`YOU FINISHED P${positionOf(world, p)} OF 4`, 480, 238);
  ctx.font = 'bold 15px monospace';
  const rows = standings(world);
  rows.forEach((car, i) => {
    const y = 278 + i * 30;
    ctx.fillStyle = car.color;
    ctx.fillRect(300, y - 13, 12, 12);
    ctx.fillStyle = car.isPlayer ? '#ffeb3b' : '#e0e0e0';
    ctx.textAlign = 'left';
    const detail = car.finished ? formatTime(car.finishTime) : `lap ${Math.min(car.lap, TOTAL_LAPS)} — still running`;
    ctx.fillText(`P${i + 1}  ${car.name.padEnd(4)} ${detail}`, 326, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a5d6a7';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(`YOUR BEST LAP ${formatTime(p.bestLap)}`, 480, 414);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px monospace';
  ctx.fillText('Press R or ENTER to race again', 480, 446);
}
