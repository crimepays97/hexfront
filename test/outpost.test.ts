import { describe, expect, it } from "vitest"
// @ts-ignore
import { createRt, oilRate, rtStep, fortCheck, RT } from "../public/rt.js"
// @ts-ignore
import { DT, simUnit, stepBattle } from "../public/sim.js"
// @ts-ignore
import { metres } from "../public/metres.js"
import { POST, ROAD, postEyes, postStep, postGoal, roadDir, roadPace } from "../public/outpost.js"
// @ts-ignore
import { FRONT, withFront } from "../public/maps/classic-front.js"
// @ts-ignore
import { CLASSIC_V2 } from "../public/maps/classic-v2.js"
// @ts-ignore
import { ASSETS } from "../public/map-assets.js"
// @ts-ignore
import { badgeOf, postAlert, postInfo, postNews } from "../public/post-mark.js"
// @ts-ignore
import { oilInfo } from "../public/money-info.js"
import { RT as FOGGY } from "../public/rt.js";
FOGGY.fog = true; // these rules rest while the fog is out of the game (test/nebel-aus.test.ts)

// without houses: units would go and take those before the bases instead of what is tested here
const match = () => { const b: any = createRt(3, { probe: true, alt: true, houses: false, factions: ["aegis", "krasny"] }); b.units = []; b.oil = [9e5, 9e5]; return b }
const man = (b: any, team: number, x: number, y: number, o: any = {}) => { const u = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team, x, y, ...o }, 0); b.units.push(u); return u }
const heldMatch = () => { const b = match(); for (const z of b.posts) z.own = z.home; return b } // each side has taken the two in front of its base
const run = (b: any, secs: number) => { const ev: any[] = []; for (let i = 0, n = Math.round(secs / DT); i < n; i++) { b.tick++; postStep(b, ev) } return ev }
const post = (b: any, kind: string, home: number) => b.posts.find((z: any) => z.kind === kind && z.home === home)

describe("filling stations and radio masts in front of the town (new Classic)", () => {
  it("two on each side, mirrored, nobody's at the start: no oil and no sight from them; other modes have none", () => {
    const b = match(); expect(b.posts.length).toBe(5) // and the great radio tower of the map in the middle
    for (const kind of ["fuel", "mast"]) { const [p, q] = [post(b, kind, 0), post(b, kind, 1)]; expect([p.own, q.own]).toEqual([-1, -1]); expect(p.x + q.x).toBe(b.w); expect(p.y).toBe(q.y) }
    const rig = 2; // Krasny Vektor begins with a derrick
    expect(oilRate(b, 0)).toBe(0); expect(oilRate(b, 1)).toBe(rig); expect(postEyes(b, 0)).toEqual([]); expect(postEyes(b, 1)).toEqual([])
    for (const o of [{}, { probe: true }]) { const c: any = createRt(3, { ...o, factions: ["aegis", "krasny"] }); expect(c.posts).toBeUndefined(); expect(oilRate(c, 0)).toBe(0) }
  })
  it("nobody's post: his own men take it by themselves, the enemy can be first, both together block it", () => {
    const b = match(), z = post(b, "fuel", 0), u = man(b, 0, z.x - 600, z.y - 290); expect(postGoal(b, u)).toMatchObject({ hold: false })
    for (let i = 0; i < 60 * 40 && z.own < 0; i++) rtStep(b, []); expect(z.own).toBe(0); expect(oilRate(b, 0)).toBe(POST.oil)
    const c = match(), q = post(c, "mast", 0); const foe = man(c, 1, q.x, q.y + 150); run(c, 8); man(c, 0, q.x, q.y - 150); run(c, 30); expect(q).toMatchObject({ own: -1, both: true })
    foe.dead = true; run(c, 1); expect(q.take).toBe(0); expect(q.p).toBeLessThan(0.1) // what the enemy had begun is lost
    run(c, POST.mastSecs - 1.5); expect(q.own).toBe(-1); run(c, 2); expect(q.own).toBe(0) // the radio mast takes 10 s
  })
  it("nobody's post in the picture: neutral words; the enemy taking the one before my base is told, the one before his own is not", () => {
    const b = match(), mem: any = {}; expect(postInfo(post(b, "fuel", 0), 0, "de").sheet).toContain("Neutral"); expect(postInfo(post(b, "mast", 1), 0, "en").sheet).toContain("Whoever holds it"); expect(JSON.stringify(postInfo(post(b, "mast", 1), 0, "de"))).not.toContain("undefined")
    postNews(mem, b, 0, 600); post(b, "fuel", 1).own = 1; expect(postNews(mem, b, 0, 600)).toEqual([])
    post(b, "fuel", 0).own = 1; const [n] = postNews(mem, b, 0, 600); expect(postAlert(n, "de")).toEqual(["Gegner hält die Tankstelle", "Nimm sie ihm ab."])
    post(b, "mast", 0).own = 0; expect(postAlert(postNews(mem, b, 0, 600)[0], "de")).toEqual(["Funkmast eingenommen", ""])
  })
  it("alone at a post: taken after 20 s, five units after 5 s, and the oil changes hands", () => {
    for (const [n, secs] of [[1, POST.secs], [5, POST.fast]]) {
      const b = heldMatch(), z = post(b, "fuel", 0); for (let i = 0; i < n; i++) man(b, 1, z.x + 20 * i, z.y + 150)
      run(b, secs - 0.5); expect(z.own).toBe(0)
      const ev = run(b, 1); expect(z.own).toBe(1); expect(ev).toEqual([{ k: "post", team: 1, kind: "fuel", x: z.x, y: z.y }])
      expect(oilRate(b, 0)).toBe(0); expect(oilRate(b, 1)).toBe(2 + 2 * POST.oil)
    }
  })
  it("units of both sides: nothing moves; the holder back alone: what was begun is lost", () => {
    const b = heldMatch(), z = post(b, "mast", 1), foe = man(b, 0, z.x, z.y + 150); run(b, 8); const p = z.p; expect(p).toBeGreaterThan(0.1)
    man(b, 1, z.x, z.y - 150); run(b, 10); expect(z).toMatchObject({ own: 1, both: true, p }); expect(badgeOf(z).take).toBeNull()
    foe.dead = true; run(b, 1); expect(z).toMatchObject({ own: 1, take: -1, p: 0, both: false })
  })
  it("aircraft, the dead and the strategy attack do not take a post", () => {
    const b = heldMatch(), z = post(b, "fuel", 0); man(b, 1, z.x, z.y, { t: "dro", w: undefined }); man(b, 1, z.x, z.y).dead = true; man(b, 1, z.x, z.y).tac = 2
    run(b, 30); expect(z).toMatchObject({ own: 0, p: 0 })
  })
  it("the radio mast uncovers enemies near it, behind houses too, for whoever holds it", () => {
    const b = heldMatch(), z = post(b, "mast", 1), near = man(b, 1, z.x - 1500, z.y), far = man(b, 1, z.x + 2300, z.y)
    stepBattle(b, []); expect([near.hid, far.hid]).toEqual([true, true])
    z.own = 0; stepBattle(b, []); expect([near.hid, far.hid]).toEqual([false, true])
  })
  it("a unit without a goal takes back a near post, a far one it leaves alone", () => {
    const b = heldMatch(), z = post(b, "fuel", 0), u = man(b, 0, z.x - 600, z.y - 290), v = man(b, 0, z.x - 600, 5600); expect(postGoal(b, u)).toBeNull(); z.own = 1
    expect(postGoal(b, u)).toMatchObject({ hold: false }); expect(postGoal(b, v)).toBeNull()
    for (let i = 0; i < 60 * 40 && z.own; i++) rtStep(b, []); expect(z.own).toBe(0)
  })
  it("the walls of the posts are solid: no emplacement stands in them, nobody walks through and nobody stays stuck", () => {
    const b = heldMatch(), z = post(b, "fuel", 0); b.money = [9e9, 9e9]; expect(fortCheck(b, 0, { key: "mg", x: z.x, y: z.y })).toBe("half")
    z.own = 0; const men = [-90, -30, 0, 40, 90].map((y) => man(b, 0, z.x - 500, z.y + y)); const mast = post(b, "mast", 0); men.push(...[-40, 0, 40].map((y) => man(b, 0, mast.x - 500, mast.y + y)))
    const walls = b.city.filter((c: any) => c.mh === Infinity && !c.low && c.x < b.city.$town.x0); expect(walls.length).toBe(4)
    for (let i = 0; i < 60 * 9; i++) { rtStep(b, []); for (const u of men) for (const c of walls) expect(Math.abs(u.x - c.x) < c.hw && Math.abs(u.y - c.y) < c.hh).toBe(false) }
    for (const u of men) expect(u.x).toBeGreaterThan(z.x + 250)
  })
})

describe("the roads between base and town", () => {
  it("units near a road take it and march 25 % faster on it, the others keep their line; aircraft and the town: no change", () => {
    const b = heldMatch(), on = man(b, 0, 1000, FRONT.roads[0]), off = man(b, 0, 1000, 3050), air = man(b, 0, 1000, FRONT.roads[0], { t: "dro", w: undefined }), town = man(b, 0, 9000, FRONT.roads[0])
    expect([on, off, air, town].map((u) => roadPace(b, u))).toEqual([ROAD.fast, 1, 1, 1]); expect([off, air, town].map((u) => roadDir(b, u))).toEqual([null, null, null])
    const side = man(b, 0, 1000, FRONT.roads[0] - 400); const x = [on.x, off.x]; for (let i = 0; i < 600; i++) rtStep(b, [])
    expect((on.x - x[0]) / (off.x - x[1])).toBeCloseTo(ROAD.fast, 1); expect(Math.abs(side.y - FRONT.roads[0])).toBeLessThan(ROAD.half); expect(Math.abs(off.y - 3050)).toBeLessThan(60)
  })
  it("both ends of the field are mirror images, the map of the editor stays as it is, and the town is the same", () => {
    const n = CLASSIC_V2.items.length, m = withFront(CLASSIC_V2), add = m.items.slice(n), half = add.length / 2; expect(CLASSIC_V2.items.length).toBe(n); expect(FRONT.w).toBe(m.w)
    m.items.slice(0, n).forEach((it: any, i: number) => { const o = CLASSIC_V2.items[i]; expect({ ...it, y: o.y }).toEqual(o); if (it.y !== o.y) expect(Math.min(o.x, m.w - o.x)).toBeLessThan(6001) })
    for (let i = 0; i < half; i++) { expect(ASSETS[add[i].a], add[i].a).toBeTruthy(); expect([add[i].a, add[i].x + add[i + half].x, add[i].y]).toEqual([add[i + half].a, m.w, add[i + half].y]) }
    for (const k of Object.keys(m.layers.road).map(Number)) { const c = Math.floor(k / 1000); if (c < 60) expect(m.layers.road[(m.w / 100 - 1 - c) * 1000 + (k % 1000)]).toBe("dirt") }
    const b = heldMatch(); expect(b.city.$town).toEqual({ x0: 6396, x1: 14004 }); expect(b.city.$nav).toEqual(b.city.$town); expect((createRt(3, { probe: true, alt: true }) as any).hz.ids.length).toBe(270); expect(RT.wAlt).toBe(m.w)
    const solid = b.city.deco.filter((d: any) => d.solid && d.x > 200 && d.x < 5700); for (const y of FRONT.roads) for (const d of solid) expect(Math.abs(d.y - y), `${d.kind} ${d.x} ${d.y}`).toBeGreaterThan(d.r + 80)
  })
})

describe("what the player reads about the posts", () => {
  it("warnings: being taken (once), lost, won", () => {
    const b = heldMatch(), z = post(b, "fuel", 0), mem: any = {}; expect(postNews(mem, b, 0, 1200)).toEqual([])
    z.take = 1; z.p = 0.2; expect(postNews(mem, b, 0, 1200)).toMatchObject([{ kind: "fuel", what: "hit", own: true }]); expect(postNews(mem, b, 0, 1200)).toEqual([])
    z.own = 1; z.take = -1; z.p = 0; const [a] = postNews(mem, b, 0, 1200); expect(postAlert(a, "de")[0]).toBe("Tankstelle verloren")
    z.own = 0; expect(postAlert(postNews(mem, b, 0, 1200)[0], "en")[0]).toBe("Filling station taken")
  })
  it("the info window and the oil window take their numbers from the rules", () => {
    const b = heldMatch(); for (const l of ["de", "en"]) { expect(postInfo(post(b, "fuel", 0), 0, l).sheet).toContain(`+${POST.oil} `); expect(postInfo(post(b, "mast", 1), 0, l).sheet).toContain(metres(POST.sight, l)) }
    expect(oilInfo(b, 0, "de").sheet).toContain("Tankstellen")
  })
})
