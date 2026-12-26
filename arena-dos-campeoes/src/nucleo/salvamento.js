// Progresso permanente em LocalStorage. Campos novos recebem o valor padrão sem apagar os antigos.
// Aberto direto do arquivo (file://), o Chromium às vezes devolve o LocalStorage vazio ao recarregar.
// Por isso há uma cópia em IndexedDB, e vale a gravação mais recente das duas.
const CHAVE = 'arena-dos-campeoes';
const PADRAO = {
  versao: 1, criado: 0, gravado: 0, nivel: 1, xp: 0, moedas: 0, campeao: 'guerreiro', campeoes: ['guerreiro'],
  capa: 'carmesim', capas: ['carmesim'], camera: 'terceira',
  equipamentos: {}, melhorias: {}, conquistas: [],
  missoes: {}, // id -> true quando a recompensa foi recebida
  stats: { metros: 0, segundos: 0, locais: [], conversas: [], cameras: [], coroas: [], terraco: false, treino: false, derrubados: 0, contras: 0, combos: [], maiorCombo: 0, criaturas: {}, provas: [], recordes: {} },
  cfg: { qualidade: 'auto', sens: 1, inverter: false, canhoto: false, escala: 1, fps: false, tremor: true, numeros: true, vibrar: true, geral: 0.8, musica: 0.6, efeitos: 0.9, ambiente: 0.7 },
};
const junta = (p, d) => { const r = Array.isArray(p) ? [...p] : { ...p }; if (d && typeof d === 'object') for (const k in d) r[k] = p?.[k] && typeof p[k] === 'object' && !Array.isArray(p[k]) ? junta(p[k], d[k]) : d[k]; return r; };

const ler = (t) => { try { const d = JSON.parse(t); return d && typeof d === 'object' ? d : null; } catch { return null; } }; // ilegível conta como vazio

/** Cópia em IndexedDB. Sem suporte ou sem resposta em 4 s, `abrir` devolve null e o jogo segue só com o LocalStorage. */
class Copia {
  static abrir() {
    return new Promise((ok) => {
      const desiste = setTimeout(() => ok(null), 4000), fim = (v) => { clearTimeout(desiste); ok(v); };
      try { const p = indexedDB.open(CHAVE, 1); p.onupgradeneeded = () => p.result.createObjectStore('dados'); p.onsuccess = () => { p.result.onversionchange = () => p.result.close(); fim(new Copia(p.result)); }; p.onerror = () => fim(null); } catch { fim(null); }
    });
  }
  constructor(banco) { this.banco = banco; }
  ler() { return new Promise((ok, erro) => { const p = this.banco.transaction('dados').objectStore('dados').get('save'); p.onsuccess = () => ok(p.result); p.onerror = () => erro(p.error); }); }
  gravar(texto) { return new Promise((ok) => { try { const t = this.banco.transaction('dados', 'readwrite'); t.oncomplete = () => ok(true); t.onerror = t.onabort = () => ok(false); t.objectStore('dados').put(texto, 'save'); t.commit?.(); } catch { ok(false); } }); }
}

export class Salvamento {
  constructor() {
    this.ok = true; this.novo = true; this.sujo = false; this.pronto = false; this.d = junta(PADRAO, {});
    addEventListener('pagehide', () => this.gravar()); document.addEventListener('visibilitychange', () => document.hidden && this.gravar());
  }
  /** Precisa terminar antes de qualquer gravação: gravar antes de ler apagaria o progresso. */
  async carregar() {
    let a = null, b = null; try { a = ler(localStorage.getItem(CHAVE)); } catch { /* armazenamento bloqueado */ }
    this.copia = await Copia.abrir(); try { b = ler(await this.copia?.ler()); } catch { this.copia = null; }
    const d = b && (!a || (b.gravado || 0) > (a.gravado || 0)) ? b : a;
    this.novo = !d; this.d = junta(PADRAO, d || {}); if (!this.d.criado) this.d.criado = Date.now(); this.pronto = true;
  }
  marcar() { this.sujo = true; }
  gravar() {
    if (!this.pronto) return Promise.resolve(false); this.sujo = false; this.d.gravado = Math.max(Date.now(), (this.d.gravado || 0) + 1);
    const texto = JSON.stringify(this.d); let local = true; try { localStorage.setItem(CHAVE, texto); } catch { local = false; }
    this.ok = local || !!this.copia; return this.copia ? this.copia.gravar(texto) : Promise.resolve(local);
  }
  tique(dt) { this.t = (this.t || 0) + dt; if (this.sujo && this.t > 3) { this.t = 0; this.gravar(); } }
  apagar() { const g = this.d.gravado; this.d = junta(PADRAO, {}); this.d.criado = Date.now(); this.d.gravado = g; return this.gravar(); }
  xpPara(n) { return 100 + (n - 1) * 60; }
  ganhar(moedas, xp) { const d = this.d; d.moedas += moedas; d.xp += xp; let subiu = false; while (d.xp >= this.xpPara(d.nivel)) { d.xp -= this.xpPara(d.nivel); d.nivel++; subiu = true; } this.gravar(); return subiu; }
}
