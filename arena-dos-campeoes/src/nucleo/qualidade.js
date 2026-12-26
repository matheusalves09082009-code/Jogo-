// Perfis gráficos e resolução dinâmica: o jogo cede nitidez antes de perder fluidez.
export const PERFIS = {
  baixa: { nome: 'Baixa', px: 1, sombra: 0, area: 0, luzes: 0, relevo: false, part: 0.4, capim: 0.25, brilho: false, longe: 260 },
  media: { nome: 'Média', px: 1.4, sombra: 1024, area: 20, luzes: 3, relevo: true, part: 0.75, capim: 0.6, brilho: false, longe: 1200 },
  alta: { nome: 'Alta', px: 2, sombra: 2048, area: 27, luzes: 5, relevo: true, part: 1, capim: 1, brilho: true, longe: 1200 },
};
export function detectar() {
  const toque = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 4, nuc = navigator.hardwareConcurrency || 4;
  if (toque) return mem <= 3 || nuc <= 4 ? 'baixa' : 'media'; return mem >= 8 && nuc >= 8 ? 'alta' : 'media';
}
export class ResolucaoDinamica {
  constructor(aplicar) { this.aplicar = aplicar; this.f = 1; this.soma = 0; this.n = 0; this.fps = 60; this.espera = 3; }
  quadro(dt) {
    if (dt > 0.25) return; this.soma += dt; this.n++; if (this.soma < 1) return;
    this.fps = this.n / this.soma; this.soma = this.n = 0; if (this.espera-- > 0) return;
    if (this.fps < 42 && this.f > 0.55) { this.f = Math.max(0.55, this.f - 0.12); this.bom = 0; this.aplicar(this.f); this.espera = 2; } else if (this.fps > 56 && this.f < 1) { if ((this.bom = (this.bom || 0) + 1) > 8) { this.f = Math.min(1, this.f + 0.08); this.bom = 0; this.aplicar(this.f); this.espera = 2; } } else this.bom = 0;
  }
}
