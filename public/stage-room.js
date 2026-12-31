// stage-room.js - the empty room of the firing demonstration (unit-stage.js): a smooth floor that fades into the dark, a light of its own and a camera that keeps one unit big in the picture.
// render3d.js owns the scene; this module only knows how to dress it up and how to put everything back.
import * as THREE from 'three';

const BG = 0x0d1216, FLOOR = 0x4a545d;
/** c: { scene, sun, hemi, ZG, dyn, camera, hide() -> what belongs to the field and has to go } */
export function createRoom(c) {
  const g = new THREE.Group(), floor = new THREE.Mesh(new THREE.CircleGeometry(80 / c.K, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: FLOOR }));
  floor.receiveShadow = true; floor.position.y = -0.004; g.add(floor);
  const fog = new THREE.Fog(BG, 6, 24), bg = new THREE.Color(BG), box = new THREE.Box3(), size = new THREE.Vector3(), at = new THREE.Vector3(), p = new THREE.Vector3(), mid = new THREE.Vector3();
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  let old = null, unit = null, r = 0.3, off = new THREE.Vector3(), t0 = 0, tl = 0;
  const room = {
    on: false, dist: 1, fit: 0, target: at,
    enter(plain) { // plain: only the field goes, the light of the day stays and nothing is put in its place (a scene brings its own: map-view3d.js)
      if (room.on) return;
      room.on = true;
      const cam = c.camera;
      old = { fog: c.scene.fog, bg: c.scene.background, sun: c.sun.intensity, sunC: c.sun.color.clone(), hemi: c.hemi.intensity, hemiS: c.hemi.color.clone(), hemiG: c.hemi.groundColor.clone(), near: cam.near, far: cam.far, hid: c.hide().filter((o) => o && o.visible) };
      for (const o of old.hid) o.visible = false;
      if (plain) { cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); return; }
      c.scene.fog = fog; c.scene.background = bg;
      c.sun.color.set(0xfff4e2); c.hemi.color.set(0xdfeaf5); c.hemi.groundColor.set(0x6a7078); c.hemi.intensity = 1.35;
      cam.near = 0.01; cam.far = 90; cam.updateProjectionMatrix();
      c.ZG.add(g);
    },
    leave() {
      if (!room.on) return;
      room.on = false; unit = null;
      for (const o of old.hid) o.visible = true;
      c.scene.fog = old.fog; c.scene.background = old.bg; c.sun.intensity = old.sun; c.sun.color.copy(old.sunC); c.hemi.intensity = old.hemi; c.hemi.color.copy(old.hemiS); c.hemi.groundColor.copy(old.hemiG);
      const cam = c.camera; cam.near = old.near; cam.far = old.far; if (cam.view) cam.view.offsetX = 0; cam.updateProjectionMatrix();
      c.ZG.remove(g); old = null;
    },
    /** The camera over a whole fight: every unit alive is in the picture, between the two panels of the duel simulator. list: the drawn units, v: { yaw, pitch, zoom, px, py }, snap: at once instead of gliding. */
    lookAll(list, v, snap) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y1 = 0;
      for (const e of list) { e.group.getWorldPosition(p); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); y1 = Math.max(y1, p.y); }
      if (x0 > x1) { x0 = x1 = at.x; z0 = z1 = at.z; }
      const cam = c.camera, cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), hx = (x1 - x0) / 2 + 0.45, hz = (z1 - z0) / 2 + 0.35, tv = Math.tan((cam.fov * Math.PI) / 360), th = tv * cam.aspect * (cam.aspect > 1.2 ? 0.56 : 0.9);
      const wide = Math.abs(cy) * hx + Math.abs(sy) * hz, deep = Math.abs(sy) * hx + Math.abs(cy) * hz, high = y1 > 1.2 ? y1 + 0.9 : 0, want = Math.max(wide / th + deep * Math.cos(v.pitch) * 0.6, (deep * Math.sin(v.pitch) + 0.3) / (tv * 0.72), high / (tv * 1.4)); // a plane flies high above the fight
      const k = snap ? 1 : 0.05; room.fit = snap || !room.fit ? want : room.fit + (want - room.fit) * k;
      p.set((x0 + x1) / 2, Math.max(0.12, high * 0.45), (z0 + z1) / 2); mid.lerp(p, k); if (snap) mid.copy(p);
      const d0 = room.dist, d = room.dist = Math.max(0.5, room.fit / v.zoom), pan = d * tv * 2, cp = Math.cos(v.pitch);
      if (v.cursor) { // a turn of the wheel: the ground under the cursor stays under it (measured with the camera of the last picture)
        // the field view has posed the camera in between: set it back to the last picture of this room first
        if (cam.view) { cam.view.offsetY = cam.view.offsetX = 0; cam.updateProjectionMatrix(); }
        cam.up.set(0, 1, 0); cam.position.set(at.x + d0 * cp * sy, at.y + d0 * Math.sin(v.pitch), at.z + d0 * cp * cy); cam.lookAt(at); cam.updateMatrixWorld(true);
        ray.setFromCamera(v.cursor, cam);
        if (ray.ray.intersectPlane(ground, hit)) {
          const k = 1 - d / d0, x = at.x + (hit.x - at.x) * k - mid.x, z = at.z + (hit.z - at.z) * k - mid.z;
          v.px = (x * cy - z * sy) / pan; v.py = (x * sy + z * cy) / pan;
        }
        v.cursor = null;
      }
      at.set(mid.x + (v.px * cy + v.py * sy) * pan, mid.y, mid.z + (-v.px * sy + v.py * cy) * pan);
      g.position.set(at.x / c.K, 0, at.z / c.K); unit = null; fog.near = d * 1.5 + 2; fog.far = d * 5 + 10;
      if (cam.view) { cam.view.offsetY = cam.view.offsetX = 0; cam.updateProjectionMatrix(); }
      cam.up.set(0, 1, 0); cam.position.set(at.x + d * cp * sy, at.y + d * Math.sin(v.pitch), at.z + d * cp * cy); cam.lookAt(at); cam.updateMatrixWorld(true);
    },
    /** The free camera of a map (map-editor.js). v: { x, y, h, d, yaw, pitch } in the units of the field (h: height of the point it looks at; it does not follow the ground, or the picture would hop over every hill), shift: how much of the width a panel on the left covers, grab: { cx, cy, x, y, z }: the point of the ground that stays under the pointer (as -1..1 of the picture). */
    lookFree(v, toWorld, toField) {
      const cam = c.camera, d = room.dist = v.d * toWorld(0, 0).distanceTo(toWorld(1, 0)), cp = Math.cos(v.pitch); unit = null;
      if (cam.view) { cam.view.offsetY = 0; cam.view.offsetX = -cam.view.fullWidth * (v.shift || 0) * 0.5; }
      cam.near = Math.max(0.03, d * 0.02); cam.far = 2500; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0);
      const pose = () => { 
        at.copy(toWorld(v.x, v.y, v.h ?? 0)); cam.position.set(at.x + d * cp * Math.sin(v.yaw), at.y + d * Math.sin(v.pitch), at.z + d * cp * Math.cos(v.yaw));
        const under = toWorld(...toField(cam.position)).y + d * Math.sin(v.pitch) * 0.45; if (cam.position.y < under) { at.y += under - cam.position.y; cam.position.y = under; } // it never dives into a hill
        cam.lookAt(at); cam.updateMatrixWorld(true);
      };
      pose();
      if (v.grab) { ray.setFromCamera({ x: v.grab.cx, y: v.grab.cy }, cam); ground.constant = -toWorld(v.grab.x, v.grab.y, v.grab.z ?? 0).y; if (ray.ray.direction.y < -0.03 && ray.ray.intersectPlane(ground, hit)) { const q = toField(hit); v.x = Math.max(v.lim[0], Math.min(v.lim[1], v.x + v.grab.x - q[0])); v.y = Math.max(v.lim[2], Math.min(v.lim[3], v.y + v.grab.y - q[1])); pose(); } }
    },
    /** The camera over a fixed piece of ground (a tactical strike). o: its middle in the world, r: radius, up: height of the middle of the picture (world units). */
    lookFrame(o, r, up, v) {
      const now = performance.now() / 1000, cam = c.camera, d = room.dist = r / Math.tan((cam.fov * Math.PI) / 360) / Math.min(1, cam.aspect) / v.zoom, yaw = v.yaw + (v.held ? 0 : Math.sin(now * 0.2) * 0.12), cp = Math.cos(v.pitch);
      at.set(o.x, o.y + up, o.z); g.position.set(o.x / c.K, 0, o.z / c.K); unit = null; fog.near = d * 1.5 + 2; fog.far = d * 5 + 10;
      if (cam.view) { cam.view.offsetY = 0; cam.view.offsetX = cam.view.fullWidth > 900 ? cam.view.fullWidth * 0.1 : 0; cam.updateProjectionMatrix(); }
      cam.up.set(0, 1, 0); cam.position.set(at.x + d * cp * Math.sin(yaw), Math.max(o.y + 0.05, at.y + d * Math.sin(v.pitch)), at.z + d * cp * Math.cos(yaw)); cam.lookAt(at); cam.updateMatrixWorld(true);
    },
    /** The camera of this frame. e: the drawn unit, v: { yaw, pitch, zoom } as the visitor turned it, shake 0..1. */
    look(e, v, shake) {
      if (!e) return;
      const now = performance.now() / 1000;
      if (unit !== e || now - t0 < 0.6) { // measured at the start of a show, until the model stands in its pose: how big the unit is and where its middle lies
        const first = unit !== e; if (first) { unit = e; t0 = now; } e.group.updateMatrixWorld(true);
        e.group.traverse((o) => { if (o.isSkinnedMesh) o.boundingBox = null; }); // three.js keeps the box of a skinned figure from its first measuring: taken before its bones stood, it stayed wrong (the camera far away)
        box.setFromObject(e.group); box.getSize(size);
        r = Math.max(0.02, Math.hypot(size.x, size.y, size.z) / 2); box.getCenter(off); e.group.getWorldPosition(p); off.sub(p); off.x = off.z = 0;
        if (first) at.copy(p).add(off);
      }
      e.group.getWorldPosition(p).add(off); p.x += r * 0.35; // a little room ahead of it, where the shots go
      const far = at.distanceTo(p), ease = 1 - Math.exp(-Math.min(0.1, now - tl) * 7.7); tl = now; // by the time passed, so an uneven picture rate does not shake it
      if (far > r * 6) at.copy(p); else at.lerp(p, ease);
      g.position.set(at.x / c.K, 0, at.z / c.K);
      const cam = c.camera, d = room.dist = (r * 1.25) / Math.sin((cam.fov * Math.PI) / 360) / Math.min(1, cam.aspect) / v.zoom, yaw = v.yaw + (v.held ? 0 : Math.sin((now - t0) * 0.35) * 0.22), cp = Math.cos(v.pitch);
      fog.near = d * 1.5 + 1; fog.far = d * 5 + 6;
      if (cam.view) { cam.view.offsetY = cam.view.fullHeight * (cam.view.fullWidth > 900 ? 0.05 : -0.1); cam.view.offsetX = cam.view.fullWidth > 900 && !v.mid ? cam.view.fullWidth * 0.1 : 0; /* the stats stand on the right; in the workshop a panel stands on each side */ cam.updateProjectionMatrix(); } // the field view pushes the picture far up for the bars at the bottom; here only a little, for the name
      cam.up.set(0, 1, 0);
      cam.position.set(at.x + d * cp * Math.sin(yaw), Math.max(0.01, at.y + d * Math.sin(v.pitch)), at.z + d * cp * Math.cos(yaw));
      const s = shake * d * 0.012; cam.position.x += s * Math.sin(now * 53); cam.position.y += s * Math.sin(now * 71 + 1);
      cam.lookAt(at); cam.updateMatrixWorld(true);
    },
  };
  return room;
}
