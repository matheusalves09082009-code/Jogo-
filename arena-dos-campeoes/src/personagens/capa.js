// Capa com física de tecido (Verlet): pesa, balança e não atravessa o corpo.
import * as T from 'three';
import { CAMADA, tinta } from '../grafico/tinta.js';

const COL = 9, LIN = 12, PASSO = 1 / 60;
const _v = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), _d = new T.Vector3(), _m = new T.Matrix4();

export class Capa {
  constructor(h, textura, { largura = 0.5, barra = 0.92, compr = null, y = 0.225, z = -0.2 } = {}) {
    // medidas saem do corpo: y e z partem do osso do peito e a barra para um palmo acima do chão
    this.h = h; const n = COL * LIN, pos = h.prop?.pos || {}, yp = (this.yPeito = pos.peito?.[1] ?? 1.27), r = h.prop?.largo ?? 1; y += yp; compr ??= y - 0.2;
    this.p = new Float32Array(n * 3); this.ant = new Float32Array(n * 3); this.local = [];
    this.rest = []; const uv = [], I = [];
    for (let l = 0; l < LIN; l++) for (let c = 0; c < COL; c++) {
      const u = c / (COL - 1), t = l / (LIN - 1), lg = largura + (barra - largura) * t ** 0.8, x = (u - 0.5) * lg;
      // fileira de cima acompanha o contorno dos ombros
      this.local.push(new T.Vector3(x, y - t * compr + (l === 0 ? -0.02 * Math.cos((u - 0.5) * Math.PI) + 0.02 : 0), z + Math.abs(u - 0.5) ** 2 * 0.3 - t * 0.12));
      uv.push(u, 1 - t);
      if (l && c) { const i = l * COL + c; I.push(i - COL - 1, i - COL, i, i - COL - 1, i, i - 1); }
    }
    const liga = (a, b, r) => this.rest.push([a * 3, b * 3, this.local[a].distanceTo(this.local[b]), r]);
    for (let l = 0; l < LIN; l++) for (let c = 0; c < COL; c++) {
      const i = l * COL + c;
      if (l) liga(i - COL, i, 1); if (c) liga(i - 1, i, 0.9);
      if (l && c) { liga(i - COL - 1, i, 0.35); liga(i - COL, i - 1, 0.35); }
      if (l > 1) liga(i - 2 * COL, i, 0.25); if (c > 1) liga(i - 2, i, 0.3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
    this.material = tinta({ map: textura, dupla: true, vertexColors: false });
    this.malha = new T.Mesh(g, this.material); this.malha.castShadow = true; this.malha.layers.enable(CAMADA.move); this.malha.frustumCulled = false;
    // esferas/cápsulas do corpo: [osso a, osso b, raio]
    this.capsulas = [['peito', 'pescoco', 0.185], ['quadril', 'peito', 0.18], ['coxaE', 'canelaE', 0.12], ['coxaD', 'canelaD', 0.12], ['canelaE', 'peE', 0.105], ['canelaD', 'peD', 0.105], ['bracoE', 'antebracoE', 0.1], ['bracoD', 'antebracoD', 0.1]].map(([a, b, q]) => [a, b, q * r]);
    this.acum = 0; this.t = 0; this.reiniciar();
  }
  trocarTextura(t) { const m = this.material.userData.u.uMapa; m.value.dispose(); m.value = t; }
  reiniciar() {
    this.h.grupo.updateMatrixWorld(true); _m.copy(this.h.corpo.matrixWorld);
    this.local.forEach((l, i) => { _v.copy(l).applyMatrix4(_m).toArray(this.p, i * 3); }); this.ant.set(this.p);
  }
  atualizar(dt, chao = 0, vento = 1) {
    const { p, ant, h } = this;
    h.grupo.updateWorldMatrix(true, true);
    const esc = h.corpo.matrixWorld.getMaxScaleOnAxis(), peito = h.ossos.peito;
    // ombros presos ao peito
    const fixos = [];
    for (let c = 0; c < COL; c++) { _v.copy(this.local[c]); _v.y -= this.yPeito; fixos.push(_v.applyMatrix4(peito.matrixWorld).clone()); }
    if (fixos[0].distanceTo(_v.fromArray(p, 0)) > 1.5) { this.reiniciar(); return; }
    // em saltos e quedas, o tecido acompanha parte da subida e da descida em vez de ficar em pé
    const yp = peito.matrixWorld.elements[13], dy = yp - (this.yp ?? yp); this.yp = yp; if (Math.abs(dy) > 0.03 && Math.abs(dy) < 1) for (let i = COL; i < COL * LIN; i++) { p[i * 3 + 1] += dy * 0.72; ant[i * 3 + 1] += dy * 0.72; }
    const caps = this.capsulas.map(([a, b, r]) => [new T.Vector3().setFromMatrixPosition(h.ossos[a].matrixWorld), new T.Vector3().setFromMatrixPosition(h.ossos[b].matrixWorld), r * esc]);
    const frente = _d.set(0, 0, 1).transformDirection(h.corpo.matrixWorld).clone();
    this.acum = Math.min(this.acum + dt, PASSO * 3);
    while (this.acum >= PASSO) {
      this.acum -= PASSO; this.t += PASSO;
      const raj = (Math.sin(this.t * 1.3) * 0.5 + Math.sin(this.t * 2.9 + 1) * 0.3 + 0.35) * 1.7 * vento;
      for (let i = COL; i < COL * LIN; i++) {
        const k = i * 3, l = Math.floor(i / COL) / LIN, turb = Math.sin(this.t * 4 + i * 0.9) * 0.6 * vento;
        for (let e = 0; e < 3; e++) {
          const v = (p[k + e] - ant[k + e]) * 0.968; ant[k + e] = p[k + e];
          const f = e === 1 ? -9.8 : (e === 0 ? raj * 0.7 + turb : -raj * 0.5 + turb * 0.5) * l - (e === 0 ? frente.x : frente.z) * 0.9;
          p[k + e] += v + f * PASSO * PASSO;
        }
      }
      for (let it = 0; it < 7; it++) {
        for (let c = 0; c < COL; c++) fixos[c].toArray(p, c * 3);
        for (const [a, b, d0, r] of this.rest) {
          const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
          const ma = a < COL * 3 ? 0 : 1, mb = b < COL * 3 ? 0 : 1; if (!ma && !mb) continue;
          const f = ((d - d0 * esc) / d) * r / (ma + mb);
          if (ma) { p[a] += dx * f; p[a + 1] += dy * f; p[a + 2] += dz * f; }
          if (mb) { p[b] -= dx * f; p[b + 1] -= dy * f; p[b + 2] -= dz * f; }
        }
        if (it % 2 === 0) for (let i = COL; i < COL * LIN; i++) {
          _v.fromArray(p, i * 3);
          for (const [a, b, r] of caps) {
            _a.copy(b).sub(a); const t = Math.max(0, Math.min(1, _b.copy(_v).sub(a).dot(_a) / _a.lengthSq()));
            _b.copy(a).addScaledVector(_a, t); _d.copy(_v).sub(_b); const d = _d.length();
            if (d < r && d > 1e-5) _v.addScaledVector(_d, (r - d) / d);
          }
          // nunca passa para a frente do corpo
          _b.copy(_v).sub(h.grupo.position); const f = _b.x * frente.x + _b.z * frente.z;
          if (f > 0.02) { _v.x -= frente.x * (f - 0.02); _v.z -= frente.z * (f - 0.02); }
          if (_v.y < chao + 0.03) _v.y = chao + 0.03;
          _v.toArray(p, i * 3);
        }
      }
    }
    for (let c = 0; c < COL; c++) fixos[c].toArray(p, c * 3);
    this.malha.geometry.attributes.position.needsUpdate = true; this.malha.geometry.computeVertexNormals();
  }
}
