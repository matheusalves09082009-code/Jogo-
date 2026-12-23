// Vida selvagem: aparece conforme o bioma, pasta, foge, levanta voo. Observar registra no bestiário.
import { FAUNA, HABITAT, ESPECIES } from './data.js';
import { biomeName, heightAt, move, walkable, pathDist } from './world.js';
import { dist, lerp } from './util.js';
const rand = (a, b) => a + Math.random() * (b - a);

export function createFauna(G, api) {
  const F = []; let t = 0, seen = 0; const { S } = G;
  const add = (id, x, z) => { const d = FAUNA[id]; F.push({ id, def: { ...d, alt: .8, nome: ESPECIES[id][0] }, fauna: 1, x, z, y: heightAt(x, z), hp: d.hp, r: .3, fx: 1, fz: 0, st: 'calmo', t: rand(0, 3), wx: 0, wz: 0, lift: 0, k: Math.random() * 9, hurt: 0, kx: 0, kz: 0, ameaca: 0, cd: 1, a: api.actor(id) }); };
  const drop = e => { e.a.kill(); F.splice(F.indexOf(e), 1); };
  function populate() {
    const L = G.lead; for (const e of [...F]) if (dist(e, L) > 46 || e.lift > 15) drop(e); if (F.length > 15 || G.boss) return;
    const a = Math.random() * 6.283, q = rand(20, 30), x = L.x + Math.cos(a) * q, z = L.z + Math.sin(a) * q, h = heightAt(x, z); if (!walkable(x, z) || Math.hypot(x, z) < 26) return; const b = biomeName(x, z), list = h < .85 && b !== 'pantano' && b !== 'cinzas' && b !== 'neve' ? HABITAT.praia : HABITAT[b]; let id = list[Math.floor(Math.random() * list.length)];
    if (FAUNA[id].noite && G.world.night < .5) id = list[0]; if (F.some(e => e.id === id && Math.random() < .8)) return; const n = Math.max(1, Math.round(FAUNA[id].g * rand(.6, 1.2))); for (let i = 0; i < n; i++) { const p = { x: x + rand(-2.5, 2.5), z: z + rand(-2.5, 2.5) }; if (walkable(p.x, p.z)) { move(p, 0, 0, .5); add(id, p.x, p.z); } }
  }
  function step(dt) {
    if ((t -= dt) < 0) { t = .7; populate(); populate(); populate(); } const L = G.lead;
    for (const e of [...F]) {
      const d = e.def, D = dist(e, L); e.t -= dt; e.k += dt; e.hurt = Math.max(0, e.hurt - dt); move(e, e.kx * dt, e.kz * dt, .3); e.kx *= Math.exp(-8 * dt); e.kz *= Math.exp(-8 * dt); const calm = L.sneak ? .55 : 1;
      if (D < 10 && !G.S.especies.includes(e.id)) { e.vis = (e.vis || 0) + dt; if (e.vis > .5) api.discover(e.id); } let v = 0;
      if (e.st === 'voo') { e.lift += dt * 3.4; e.x += e.wx * 8 * dt; e.z += e.wz * 8 * dt; v = 8; }
      else if (d.bravo && (e.hurt > 0 || e.furia)) { e.furia = 1; e.cd -= dt; const dx = L.x - e.x, dz = L.z - e.z; e.wx = dx / D; e.wz = dz / D; v = D > 1 ? 1 : 0; if (D < 1.3 && e.cd < 0) { e.cd = 1.4; api.hitHero(L, d.bravo + G.S.lv, e); } if (D > 20) e.furia = 0; }
      else if ((d.medo && D < d.medo * calm) || e.hurt > 0 || (e.st === 'foge' && D < d.medo * 2.2)) {
        if (d.ave) { e.st = 'voo'; const a = Math.atan2(e.z - L.z, e.x - L.x) + rand(-.6, .6); e.wx = Math.cos(a); e.wz = Math.sin(a); api.sfx('asas'); for (const o of F) if (o !== e && o.id === e.id && dist(o, e) < 7) o.hurt = .1; } else { if (e.st !== 'foge' || e.t < 0) { const a = Math.atan2(e.z - L.z, e.x - L.x) + rand(-.7, .7); e.wx = Math.cos(a); e.wz = Math.sin(a); e.t = rand(.4, .9); } e.st = 'foge'; v = 1; }
      } else { if (e.st !== 'calmo') e.st = 'calmo'; if (e.t < 0) { e.t = rand(1.5, 5); const go = Math.random() < .45, a = Math.random() * 6.283; e.wx = Math.cos(a); e.wz = Math.sin(a); e.anda = go; } v = e.anda ? .2 : 0; }
      if (v && e.st !== 'voo') { const ox = e.x, oz = e.z; move(e, e.wx * d.v * v * dt, e.wz * d.v * v * dt, .3); if (Math.hypot(e.x - ox, e.z - oz) < d.v * v * dt * .3) e.t = -1; e.fx = e.wx; e.fz = e.wz; } if (e.st === 'voo') { e.fx = e.wx; e.fz = e.wz; } e.v = v;
    }
  }
  function draw(dt) { for (const e of F) { e.y = lerp(e.y, heightAt(e.x, e.z), 1 - Math.exp(-14 * dt)); const [dir, flip] = api.facing(e); if (e.st === 'voo') e.a.play('fly', e.k * 2.6 % 1, dir, flip); else if (e.v > 0) e.a.play('run', e.k * (e.v < .5 ? 1.1 : 2.1) % 1, dir, flip); else e.a.play('idle', e.k * .22 % 1, dir, flip); e.a.place(e.x, Math.max(e.y, -.1), e.z, e.lift); e.a.tint(0xffffff, e.hurt > 0 ? .6 : 0); } }
  function hit(e, dmg) { e.hp -= dmg; e.hurt = .2; if (e.hp > 0) return; const d = e.def; if (d.carne) api.gain('carne', d.carne); if (d.pele) api.gain('pele', d.pele); G.addXp(3); drop(e); }
  return { list: F, step, draw, hit, clear() { while (F.length) drop(F[0]); } };
}
