// rooms.js - rooms behind the panes of the houses "2050" (Bene, 29.12.2026: see-through windows one can look into). No furniture is ever built: every pixel of a pane
// sends its line of sight into a box behind the wall and asks what it meets there (floor, walls, ceiling, a few pieces of furniture). It costs only the pixels of the panes, no triangle.
// Looks only. The pane tells its room through aWind (a pane does not move in the wind): x = place along the wall + 1024 * width of the opening, y = 1000 * (1 + code) + height over the foot of the house.
// code = open left end + 2 * open right end (the glass goes round that corner) + 4 * light (0 day, 1 lamp, 2 plants under light) + 12 * dice (0..19; 20: a ward of the hospital, 21: a shop).
export const STOREY = 58 * 1.7; // kit units, map-theme.js TALL
/** Off in the performance mode (tickWind): the panes are then plain glass as before. */
export const ROOMS = { value: 1 };
/** How bright the rooms are: the high quality mode grades the picture darker, there they need more (hq-tex.js apply). */
export const ROOM_LIGHT = { value: 1 }, HQ_LIGHT = 3.2;
const PAD = 12, Y = 16777216;
/** The 4th number of a corner of a pane, undone in world-kit.js tn(). x: along the opening, w: its width, z: height over the foot, o: { left, right, lit, room }. */
export function roomAt(x, w, z, o) {
  const l = o.left ? 0 : PAD, W = Math.min(1000, Math.round(w + l + (o.right ? 0 : PAD))), code = (o.left ? 1 : 0) + (o.right ? 2 : 0) + 4 * (o.lit || 0) + 12 * o.room;
  return -(Math.round((Math.min(W, x + l) + 1024 * W) * 16) + Math.round((1000 * (1 + code) + Math.min(990, Math.max(0, z - 2))) * 32) * Y);
}
/** [aWind.x, aWind.y] of such a number. */
export const roomWind = (p) => { const e = Math.floor(-p / Y); return [(-p - e * Y) / 16, e / 32]; };

export const ROOM_HV = 'varying vec4 vRoom; varying vec3 vRay;\n';
export const ROOM_V = `
 vRoom = vec4(0.0); vRay = vec3(0.0, 0.0, 1.0);
 if (aWind.y >= 1000.0) { float rw = floor(aWind.x / 1024.0), rc = floor(aWind.y / 1000.0);
   vRoom = vec4(aWind.x - rw * 1024.0, aWind.y - rc * 1000.0, rw, rc);
   mat4 rm = modelMatrix;
   #ifdef USE_INSTANCING
   rm = modelMatrix * instanceMatrix;
   #endif
   vec3 rd = ((rm * vec4(position, 1.0)).xyz - cameraPosition) * mat3(rm), rn = normalize(normal); // line of sight in the axes of the house
   vRay = vec3(dot(rd, vec3(-rn.z, 0.0, rn.x)), rd.y, -dot(rd, rn)); }
`;
export const ROOM_HF = `varying vec4 vRoom; varying vec3 vRay; uniform float uRoom, uRoomL;
float rmH(float a, float b) { return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }
// one piece of furniture: a box from a to b. t: how far the nearest thing is, c: its colour
void rmB(vec3 o, vec3 iv, vec3 a, vec3 b, vec3 col, inout float t, inout vec3 c) {
  vec3 p = (a - o) * iv, q = (b - o) * iv, lo = min(p, q), hi = max(p, q); float n = max(lo.x, max(lo.y, lo.z)), f = min(hi.x, min(hi.y, hi.z));
  if (n < f && n > 0.0 && n < t) { t = n; c = col * (n == lo.y ? 1.0 : n == lo.z ? 0.74 : 0.6); }
}
vec3 rmLook(vec4 rm, vec3 d, float px, out float glow) {
  float code = rm.w - 1.0, dice = floor(code / 12.0), lit = floor(mod(code, 12.0) / 4.0), cl = mod(code, 2.0), cr = floor(mod(code, 4.0) / 2.0);
  float n = max(1.0, floor(rm.z / 150.0 + 0.5)), W = rm.z / n, i = min(n - 1.0, floor(rm.x / W)), s = floor(rm.y / ${STOREY.toFixed(2)}), x = rm.x - i * W, y = rm.y - s * ${STOREY.toFixed(2)};
  float h = rmH(dice + i * 3.0 + 1.0, s + rm.z * 0.01), h2 = fract(h * 17.31), h3 = fract(h * 91.7), H = 92.0, D = 100.0 + 30.0 * h2;
  if (y > H) { glow = 0.0; return vec3(0.16); } // the floor slab between two storeys
  bool flip = h3 > 0.5; if (flip) { x = W - x; d.x = -d.x; float e = cl; cl = cr; cr = e; } if (i > 0.5) { if (flip) cr = 0.0; else cl = 0.0; } if (i < n - 1.5) { if (flip) cl = 0.0; else cr = 0.0; }
  d.z = max(d.z, 0.001); d.x += abs(d.x) < 0.0001 ? 0.0002 : 0.0; d.y += abs(d.y) < 0.0001 ? 0.0002 : 0.0;
  vec3 o = vec3(x, y, 0.0), iv = 1.0 / d; float tx = ((d.x > 0.0 ? W : 0.0) - x) * iv.x, ty = ((d.y > 0.0 ? H : 0.0) - y) * iv.y, tz = D * iv.z, t = min(tx, min(ty, tz)), fine = 1.0 - smoothstep(1.2, 4.0, px);
  vec3 p = o + d * t, c, wall = h < 0.3 ? vec3(0.80, 0.76, 0.68) : h < 0.55 ? vec3(0.62, 0.70, 0.66) : h < 0.8 ? vec3(0.78, 0.66, 0.54) : vec3(0.60, 0.67, 0.74), acc = h2 < 0.25 ? vec3(0.72, 0.30, 0.20) : h2 < 0.5 ? vec3(0.16, 0.40, 0.42) : h2 < 0.75 ? vec3(0.80, 0.56, 0.18) : vec3(0.26, 0.34, 0.52), wood = vec3(0.50, 0.33, 0.19);
  bool ward = dice > 19.5 && dice < 20.5, shop = dice > 20.5; if (ward) { wall = vec3(0.80, 0.86, 0.85); acc = vec3(0.30, 0.62, 0.62); }
  if (t == ty) {
    if (d.y < 0.0) { // boards or tiles, a rug
      c = ward ? vec3(0.60, 0.68, 0.68) : mix(wood, vec3(0.62, 0.50, 0.36), h3); float g = ward ? step(0.94, max(fract(p.x / 20.0), fract(p.z / 20.0))) : step(0.9, fract(p.z / 9.0)); c *= 1.0 - 0.25 * g * fine;
      if (!ward && !shop && abs(p.x - W * 0.5) < W * 0.32 && abs(p.z - 52.0) < 26.0) c = mix(acc, vec3(0.80, 0.76, 0.68), step(abs(fract(p.x / 14.0) - 0.5), 0.18) * 0.5 * fine + 0.25);
    } else { c = vec3(0.74); if (abs(p.z - 50.0) < 5.0 && abs(p.x - W * 0.5) < W * 0.25) c = vec3(1.5, 1.35, 1.0); }
  } else if (t == tz) { // the far wall: a door, a picture
    c = wall; float u = p.x / W; if (abs(p.x - W * 0.82) < 13.0 && p.y < 64.0) c = wood * (0.8 + 0.2 * step(2.0, abs(abs(p.x - W * 0.82) - 9.0))); else if (h3 < 0.7 && abs(u - 0.4) < 0.13 && abs(p.y - 60.0) < 11.0) c = abs(u - 0.4) < 0.115 && abs(p.y - 60.0) < 9.0 ? mix(acc, vec3(0.9, 0.85, 0.7), step(p.y - 58.0, sin(u * 40.0) * 4.0)) : vec3(0.12);
  } else { c = wall * 0.82; if ((d.x < 0.0 ? cl : cr) > 0.5 && p.y > 14.0 && p.y < 74.0 && p.z < 78.0) c = vec3(0.95, 1.08, 1.12); } // round the corner the daylight comes in
  float w = min(W, 170.0);
  if (lit > 1.5) { for (int j = 0; j < 3; j++) { float z = 26.0 + 30.0 * float(j); for (int e = 0; e < 3; e++) { float yy = 8.0 + 24.0 * float(e); rmB(o, iv, vec3(8.0, yy, z), vec3(W - 8.0, yy + 2.0, z + 14.0), vec3(0.8), t, c); rmB(o, iv, vec3(9.0, yy + 2.0, z + 1.0), vec3(W - 9.0, yy + 9.0, z + 13.0), vec3(0.34, 0.62, 0.16) * (0.75 + 0.5 * fine * rmH(floor(p.x / 6.0), float(e))), t, c); } } }
  else if (ward) { for (int j = 0; j < 2; j++) { float q = W * (0.27 + 0.46 * float(j)); rmB(o, iv, vec3(q - 15.0, 8.0, D - 66.0), vec3(q + 15.0, 17.0, D - 4.0), vec3(0.93, 0.95, 0.95), t, c); rmB(o, iv, vec3(q - 15.5, 15.0, D - 64.0), vec3(q + 15.5, 19.0, D - 24.0), acc, t, c); rmB(o, iv, vec3(q - 10.0, 17.0, D - 18.0), vec3(q + 10.0, 21.0, D - 6.0), vec3(1.0), t, c); } rmB(o, iv, vec3(W * 0.5 - 0.8, 6.0, 26.0), vec3(W * 0.5 + 0.8, 84.0, D - 10.0), vec3(0.62, 0.80, 0.80), t, c); }
  else if (shop) { rmB(o, iv, vec3(12.0, 0.0, 30.0), vec3(W * 0.62, 30.0, 46.0), wood * 1.2, t, c); for (int e = 0; e < 4; e++) { float yy = 14.0 + 18.0 * float(e); rmB(o, iv, vec3(6.0, yy, D - 16.0), vec3(W - 34.0, yy + 1.6, D), wood, t, c); rmB(o, iv, vec3(8.0, yy + 1.6, D - 13.0), vec3(W - 36.0, yy + 11.0, D), mix(acc, vec3(0.75, 0.62, 0.3), float(e) / 3.0), t, c); } }
  else if (h < 0.4) { // a living room: sofa, low table, book shelf, plant
    float q = W * 0.42; rmB(o, iv, vec3(q - 33.0, 4.0, D - 42.0), vec3(q + 33.0, 15.0, D - 12.0), acc, t, c); rmB(o, iv, vec3(q - 33.0, 4.0, D - 16.0), vec3(q + 33.0, 28.0, D - 8.0), acc * 0.9, t, c); for (int e = 0; e < 2; e++) { float v = q + (float(e) * 2.0 - 1.0) * 31.0; rmB(o, iv, vec3(v - 3.5, 4.0, D - 42.0), vec3(v + 3.5, 21.0, D - 10.0), acc * 0.95, t, c); }
    rmB(o, iv, vec3(q - 17.0, 11.0, 38.0), vec3(q + 17.0, 13.0, 56.0), wood * 1.5, t, c); rmB(o, iv, vec3(q - 13.0, 0.0, 42.0), vec3(q + 13.0, 11.0, 52.0), wood * 0.5, t, c);
    rmB(o, iv, vec3(W - 11.0, 0.0, 18.0), vec3(W, 66.0, 62.0), wood * 0.9, t, c); rmB(o, iv, vec3(6.0, 0.0, 16.0), vec3(16.0, 11.0, 26.0), vec3(0.9), t, c); rmB(o, iv, vec3(3.0, 13.0, 13.0), vec3(19.0, 36.0, 29.0), vec3(0.22, 0.44, 0.16), t, c);
  } else if (h < 0.65) { // a kitchen: counters, cupboards, a table with stools
    rmB(o, iv, vec3(4.0, 0.0, D - 22.0), vec3(W * 0.66, 29.0, D), vec3(0.88, 0.87, 0.82), t, c); rmB(o, iv, vec3(3.0, 29.0, D - 23.0), vec3(W * 0.67, 31.0, D), wood * 0.8, t, c); rmB(o, iv, vec3(4.0, 52.0, D - 12.0), vec3(W * 0.6, 72.0, D), acc, t, c); rmB(o, iv, vec3(0.0, 0.0, 34.0), vec3(20.0, 62.0, D - 24.0), vec3(0.82, 0.84, 0.84), t, c);
    float q = W * 0.55; rmB(o, iv, vec3(q - 24.0, 22.0, 32.0), vec3(q + 24.0, 24.5, 58.0), wood * 1.6, t, c); for (int e = 0; e < 2; e++) { float v = q + (float(e) * 2.0 - 1.0) * 19.0; rmB(o, iv, vec3(v - 1.5, 0.0, 36.0), vec3(v + 1.5, 22.0, 54.0), wood, t, c); rmB(o, iv, vec3(v - 6.0, 11.0, 18.0), vec3(v + 6.0, 14.0, 29.0), acc, t, c); }
  } else if (h < 0.85) { // a bedroom: bed, blanket, pillows, wardrobe
    float q = W * 0.46; rmB(o, iv, vec3(q - 27.0, 3.0, D - 70.0), vec3(q + 27.0, 14.0, D - 3.0), vec3(0.90, 0.88, 0.84), t, c); rmB(o, iv, vec3(q - 28.0, 9.0, D - 71.0), vec3(q + 28.0, 17.0, D - 26.0), acc, t, c); for (int e = 0; e < 2; e++) { float v = q + (float(e) * 2.0 - 1.0) * 13.0; rmB(o, iv, vec3(v - 10.0, 14.0, D - 21.0), vec3(v + 10.0, 19.0, D - 7.0), vec3(1.0), t, c); } rmB(o, iv, vec3(q - 29.0, 0.0, D - 4.0), vec3(q + 29.0, 32.0, D), wood, t, c);
    rmB(o, iv, vec3(0.0, 0.0, 26.0), vec3(17.0, 70.0, 74.0), wood * 1.4, t, c);
  } else { // a study: desks, screens, shelves
    for (int e = 0; e < 2; e++) { float q = W * (0.28 + 0.4 * float(e)), z = 36.0 + 22.0 * float(e); rmB(o, iv, vec3(q - 21.0, 22.0, z), vec3(q + 21.0, 24.0, z + 22.0), vec3(0.86, 0.80, 0.68), t, c); rmB(o, iv, vec3(q - 20.0, 0.0, z + 1.0), vec3(q - 17.0, 22.0, z + 21.0), vec3(0.3), t, c); rmB(o, iv, vec3(q + 17.0, 0.0, z + 1.0), vec3(q + 20.0, 22.0, z + 21.0), vec3(0.3), t, c); rmB(o, iv, vec3(q - 9.0, 27.0, z + 14.0), vec3(q + 9.0, 39.0, z + 15.5), vec3(0.35, 0.70, 0.86), t, c); }
    rmB(o, iv, vec3(6.0, 0.0, D - 12.0), vec3(W * 0.6, 58.0, D), acc, t, c);
  }
  p = o + d * t; float deep = p.z / D;
  c *= mix(1.12, 0.66, smoothstep(0.0, 1.0, deep)) * (0.72 + 0.28 * smoothstep(0.0, 14.0, min(p.x, W - p.x))) * (0.8 + 0.2 * smoothstep(0.0, 20.0, p.y)); // the day comes in through the window, corners are darker
  glow = lit > 0.5 ? 1.0 : 0.0; return lit > 1.5 ? c * vec3(1.05, 1.1, 0.85) : lit > 0.5 ? c * vec3(1.25, 1.0, 0.66) : c;
}
`;
export const ROOM_F = `
  { vec2 rx = fwidth(vRoom.xy); float ln = floor(mod(vRoom.w - 1.0, 12.0) / 4.0);
    if (vRoom.w > 0.5) {
      if (uRoom > 0.5) { float gl; vec3 rd = normalize(vRay), rc = rmLook(vec4(vRoom.xy, floor(vRoom.zw + 0.5)), rd, max(rx.x, rx.y), gl); rc *= rc; // the colours above are as painted, not linear
        float fr = 0.1 + 0.6 * pow(1.0 - clamp(rd.z, 0.0, 1.0), 4.0); diffuseColor.rgb = rc * 1.15 * uRoomL * (1.0 - fr) + diffuseColor.rgb * fr; totalEmissiveRadiance += rc * gl * 0.7; } // the pane still mirrors the sky, most at flat angles
      else if (ln > 0.5) diffuseColor.rgb = ln > 1.5 ? vec3(0.45, 0.62, 0.2) : vec3(1.0, 0.82, 0.48); } }
`;
