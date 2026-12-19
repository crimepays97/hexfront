// model-cockpit.js - the pilot's view from inside a helicopter: an eye point that rides with the fuselage (it banks and pitches with it) and a small
// cockpit around it: glare shield with instrument panel, two screens, dials, the centre console, the cyclic stick and the collective lever with two
// gloved hands on them, the sleeves, canopy frame rails. Everything is drawn in field units relative to the eye (x forward, y sideways, z up).
// Looks only; render3d.js (followStep) reads `eye` and places the camera on it. The pilot himself sits behind the eye (his head is behind the near plane).
import * as THREE from 'three';
import { parts, PAL } from './model-parts.js';

const PANEL = '#1d2124', PANEL_L = '#2a3034', SCR_A = '#2f6f8a', SCR_B = '#3f8a5a', RIM = '#14171a', GLOVE = '#26292b', LEATHER = '#3a342c';

/** Adds the cockpit to group g. x, y, z: the pilot's eyes in the model's field units (Z = flying height of the model). Returns the eye object. */
export function buildCockpit({ g, mat, S, sh, x, y = 0, z, Z = 26, bare = false }) {
  const eye = new THREE.Object3D();
  eye.position.set(x * S, (Z + z) * S, y * S);
  g.add(eye);
  // two helper points on the centre line, 6 ahead and 3 above the eye: the camera takes its direction and its roll from them, whatever the axes of the model are
  const nose = new THREE.Object3D(), crown = new THREE.Object3D();
  nose.position.set((x + 6) * S, (Z + z) * S, y * S); crown.position.set(x * S, (Z + z + 3) * S, y * S);
  g.add(nose, crown); eye.userData.nose = nose; eye.userData.crown = crown;
  if (bare) return { eye, cockpit: null }; // an open helicopter: only the eye point, the frame and the pilot are the model's own
  const c = new THREE.Group();
  c.position.copy(eye.position);
  g.add(c);
  const P = parts(S), sleeve = sh?.T ?? '#4a5240', trim = sh?.C ?? '#8a8d86';
  P.at(0, 0, 0, -0.8, () => { // everything hangs below the line of sight: a thin glare shield, the panel under it, the hands low in the picture
    // ---- glare shield and the instrument panel below it ----
    P.bev(1.9, 0, 1.3, 3.1, -0.55, 0.28, RIM, 0.1); // the glare shield: a dark lip above the panel
    P.bev(2.15, 0, 0.9, 3.0, -1.75, 1.2, PANEL, 0.14); // the panel itself, tilted look by two stacked boxes
    P.bev(1.95, 0, 0.5, 2.7, -1.95, 1.0, PANEL_L, 0.1);
    P.box(2.02, -0.75, 0.12, 0.95, -1.35, 0.7, SCR_A); P.box(2.02, 0.75, 0.12, 0.95, -1.35, 0.7, SCR_B); // two screens
    P.box(1.98, -0.75, 0.06, 1.1, -1.4, 0.8, RIM); P.box(1.98, 0.75, 0.06, 1.1, -1.4, 0.8, RIM); // their frames (drawn under, the screens in front)
    for (const [dy, dz] of [[-0.18, -1.7], [0.18, -1.7], [-0.52, -1.7], [0.52, -1.7], [0, -1.96]]) P.tube([2.0, dy, dz], [2.07, dy, dz], 0.16, 0.16, '#d9d6c8', 8); // dials
    for (const dy of [-1.15, -0.95, 0.95, 1.15]) P.tube([2.0, dy, -1.0], [2.06, dy, -1.0], 0.06, 0.06, '#d94f3a', 5); // warning lights
    // ---- centre console between the knees, with the throttle quadrant ----
    P.bev(1.0, 0, 1.6, 0.9, -2.15, 0.9, PANEL, 0.1);
    P.box(1.2, 0.1, 0.8, 0.12, -1.65, 0.3, LEATHER);
    // ---- cyclic stick: from the floor between the knees to a grip with a trigger and a hat switch ----
    P.tube([1.0, 0, -2.4], [1.12, 0, -1.2], 0.2, 0.17, RIM, 6);
    P.bev(1.14, 0, 0.5, 0.42, -1.2, 0.62, GLOVE, 0.14); // grip
    P.box(1.34, 0, 0.1, 0.12, -1.0, 0.1, '#d94f3a'); // switch
    // ---- collective lever on the left: arm, grip and a twist grip ----
    P.tube([0.1, -1.3, -2.3], [1.15, -1.45, -1.5], 0.16, 0.14, RIM, 6);
    P.bev(1.2, -1.45, 0.7, 0.4, -1.55, 0.3, GLOVE, 0.1);
    // ---- the hands and the sleeves: gloved fists round the stick and the lever, arms back to the shoulders ----
    P.bev(1.2, 0.02, 0.55, 0.7, -1.0, 0.5, GLOVE, 0.16); // right hand on the stick
    P.tube([0.05, 0.75, -1.0], [1.05, 0.15, -1.05], 0.34, 0.28, sleeve, 7); P.tube([1.05, 0.15, -1.05], [1.2, 0.04, -1.04], 0.28, 0.24, GLOVE, 7);
    P.bev(1.3, -1.45, 0.6, 0.55, -1.3, 0.4, GLOVE, 0.14); // left hand on the lever
    P.tube([0.05, -1.0, -1.05], [1.1, -1.4, -1.35], 0.34, 0.28, sleeve, 7); P.tube([1.1, -1.4, -1.35], [1.3, -1.45, -1.4], 0.28, 0.24, GLOVE, 7);
    P.box(1.6, 0, 0.5, 0.2, -1.75, 0.15, trim); // a strip of the faction's colour on the panel
    // ---- canopy frame: rails along the roof and the posts at the sides, a windshield bow ahead ----
    for (const s of [-1, 1]) {
      P.tube([2.6, s * 1.5, 0.9], [-0.8, s * 1.9, 1.5], 0.16, 0.16, RIM, 6);
      P.tube([2.6, s * 1.5, 0.9], [2.1, s * 1.7, -1.4], 0.18, 0.18, RIM, 6);
      P.tube([-0.8, s * 1.9, 1.5], [-1.0, s * 2.05, -1.2], 0.16, 0.16, RIM, 6);
    }
    P.tube([2.6, -1.5, 0.9], [2.6, 1.5, 0.9], 0.15, 0.15, RIM, 6);
  });
  P.flush(c, mat);
  // the windscreen: a thin, slightly blue pane leaning back over the panel, with a faint streak of light across it, so the view reads as seen through glass
  const pane = new THREE.MeshBasicMaterial({ color: '#7fa8b8', transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide });
  const wind = new THREE.Mesh(new THREE.BoxGeometry(0.03 * S, 3.2 * S, 3.4 * S), pane); wind.position.set(2.75 * S, 0.45 * S, 0); wind.rotation.z = 0.42; c.add(wind);
  const streak = new THREE.Mesh(new THREE.BoxGeometry(0.035 * S, 2.6 * S, 0.22 * S), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }));
  streak.position.set(2.76 * S, 0.5 * S, 0.7 * S); streak.rotation.z = 0.42; streak.rotation.x = 0.5; c.add(streak);
  c.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  eye.userData.cockpit = c;
  return { eye, cockpit: c };
}
