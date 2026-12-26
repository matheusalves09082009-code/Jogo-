// Progresso permanente em LocalStorage. Campos novos recebem o valor padrão sem apagar os antigos.
const CHAVE = 'arena-dos-campeoes';
const PADRAO = {
  versao: 1, criado: 0, nivel: 1, xp: 0, moedas: 0, campeao: 'guerreiro', campeoes: ['guerreiro'],
  capa: 'carmesim', capas: ['carmesim'], camera: 'terceira',
  equipamentos: {}, melhorias: {}, conquistas: [],
  missoes: {}, // id -> true quando a recompensa foi recebida
  stats: { metros: 0, segundos: 0, locais: [], conversas: [], cameras: [], coroas: [], terraco: false },
  cfg: { qualidade: 'auto', sens: 1, inverter: false, canhoto: false, escala: 1, fps: false, geral: 0.8, musica: 0.6, efeitos: 0.9, ambiente: 0.7 },
};
const junta = (p, d) => { const r = Array.isArray(p) ? [...p] : { ...p }; if (d && typeof d === 'object') for (const k in d) r[k] = p?.[k] && typeof p[k] === 'object' && !Array.isArray(p[k]) ? junta(p[k], d[k]) : d[k]; return r; };

export class Salvamento {
  constructor() {
    this.ok = true; let d = null; try { d = JSON.parse(localStorage.getItem(CHAVE)); } catch { /* dados ilegíveis: começa do zero, sem travar */ }
    this.novo = !d; this.d = junta(PADRAO, d || {}); if (!this.d.criado) this.d.criado = Date.now(); this.sujo = false;
    addEventListener('pagehide', () => this.gravar()); document.addEventListener('visibilitychange', () => document.hidden && this.gravar());
  }
  marcar() { this.sujo = true; }
  gravar() { try { localStorage.setItem(CHAVE, JSON.stringify(this.d)); this.ok = true; } catch { this.ok = false; } this.sujo = false; return this.ok; }
  tique(dt) { this.t = (this.t || 0) + dt; if (this.sujo && this.t > 3) { this.t = 0; this.gravar(); } }
  apagar() { this.d = junta(PADRAO, {}); this.d.criado = Date.now(); this.gravar(); }
  xpPara(n) { return 100 + (n - 1) * 60; }
  ganhar(moedas, xp) { const d = this.d; d.moedas += moedas; d.xp += xp; let subiu = false; while (d.xp >= this.xpPara(d.nivel)) { d.xp -= this.xpPara(d.nivel); d.nivel++; subiu = true; } this.gravar(); return subiu; }
}
