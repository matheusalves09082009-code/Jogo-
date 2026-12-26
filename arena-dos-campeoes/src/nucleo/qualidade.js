// Perfis gráficos e resolução dinâmica: o jogo cede nitidez antes de perder fluidez.
export const PERFIS = {
  baixa: { nome: 'Baixa', px: 1, fixa: 1024, move: 0, area: 0, macia: false, part: 0.4, capim: 0.25, brilho: false, longe: 260 },
  media: { nome: 'Média', px: 1.35, fixa: 2048, move: 512, area: 9, macia: false, part: 0.7, capim: 0.6, brilho: false, longe: 1200 },
  alta: { nome: 'Alta', px: 1.75, fixa: 2048, move: 1024, area: 13, macia: true, part: 1, capim: 1, brilho: true, longe: 1200 },
};
export function detectar() {
  const toque = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 4, nuc = navigator.hardwareConcurrency || 4;
  if (toque) return mem <= 3 || nuc <= 4 ? 'baixa' : 'media'; return mem >= 8 && nuc >= 8 ? 'alta' : 'media';
}
const ORDEM = ['baixa', 'media', 'alta'];
/** O perfil n degraus abaixo do escolhido. */
export const abaixo = (nome, n) => ORDEM[Math.max(0, ORDEM.indexOf(nome) - n)];

/** Mede a cada meio segundo. Lento: corta a resolução na medida do atraso. Ainda lento no mínimo: desce um degrau de efeitos. */
export class ResolucaoDinamica {
  constructor(aplicar, rebaixar) { this.aplicar = aplicar; this.rebaixar = rebaixar; this.fps = 60; this.zerar(); }
  zerar() { this.f = 1; this.soma = this.n = this.bom = this.ruim = 0; this.espera = 3; }
  mudar(f) { this.f = f; this.bom = this.ruim = 0; this.espera = 1; this.aplicar(f); }
  quadro(dt) {
    if (dt > 1) { this.soma = this.n = 0; return; } // voltou de outra aba
    this.soma += dt; this.n++; if (this.soma < 0.5) return;
    const fps = (this.fps = this.n / this.soma); this.soma = this.n = 0; if (this.espera-- > 0) return;
    if (fps < 46) {
      this.bom = 0; if (++this.ruim < 2 && fps > 30) return; // um tropeço isolado não conta
      if (this.f > 0.6) this.mudar(Math.max(0.6, this.f * Math.min(0.9, Math.max(0.72, Math.sqrt(fps / 54)))));
      else if (this.ruim >= 4 && fps < 40) { this.ruim = 0; this.rebaixar(); } // quem rebaixa também zera
    } else { this.ruim = 0; if (fps > 56 && this.f < 1) { if (++this.bom > 16) this.mudar(Math.min(1, this.f + 0.07)); } else this.bom = 0; }
  }
}
