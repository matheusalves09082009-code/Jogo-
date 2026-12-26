// Testes no navegador real: cada grupo abre o jogo em uma página própria e roda em paralelo.
// Uso: npm test   (precisa do Playwright com Chromium instalado)
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url); let pw; try { pw = req('playwright'); } catch { pw = createRequire('/')('playwright'); }
const URL_JOGO = new URL('../index.html', import.meta.url).href, CHAVE = 'arena-dos-campeoes';
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let falhas = 0; const diz = (ok, n, d = '') => { if (!ok) falhas++; console.log(`${ok ? 'ok   ' : 'FALHA'} ${n}${d !== '' ? '  [' + d + ']' : ''}`); };

async function abrir(op = {}, dados) {
  const c = await nav.newContext({ viewport: { width: 640, height: 320 }, ...op }), p = await c.newPage(), erros = []; p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  if (dados !== undefined) await p.addInitScript(([k, d]) => { if (localStorage[k] === undefined) localStorage[k] = d; }, [CHAVE, dados]);
  await p.goto(URL_JOGO); await pronto(p); return { p, c, erros };
}
/** Espera o título e troca o laço por quadros manuais: o teste não depende da velocidade da máquina. */
const pronto = async (p) => { await p.waitForFunction("window.arena && arena.estado === 'titulo'", null, { timeout: 60000 }); await p.evaluate(() => { const a = arena; a.r.setAnimationLoop(null); a.res.quadro = () => {}; a.r.render = () => {}; a.composer = null; window.rodar = (s) => { for (let i = 0; i < s * 30; i++) a.quadro(a.ultimo + 1000 / 30); }; window.ir = (x, z, r) => { a.pos.set(x, a.lobby.mundo.altura(x, z), z); a.vel.set(0, 0); if (r !== undefined) a.rumo = r; a.cam.alinhar(a.rumo, a.pos); }; }); };
const cfg = JSON.stringify({ cfg: { qualidade: 'baixa' } });

const grupos = {
  async 'teclado, colisão e escada'() {
    const { p, erros } = await abrir({}, cfg); await p.click('#jogar'); const r = await p.evaluate(() => {
      const a = arena, t = a.entrada.teclas, o = {}; rodar(1); const z0 = a.pos.z; t.add('w'); rodar(1); o.andou = z0 - a.pos.z; o.fase = a.heroi.animador.pesos.correr; rodar(6); o.estatua = Math.hypot(a.pos.x, a.pos.z); t.clear();
      ir(0, -16, Math.PI); t.add('w'); rodar(2.4); o.alto = a.pos.y; rodar(4); o.porta = a.pos.z; t.clear(); rodar(1); o.parou = a.vel.length();
      // empurra o herói em 48 direções a partir de vários pontos: ninguém pode sair da fortaleza
      o.fora = 0; for (let i = 0; i < 48; i++) { ir(i % 3 ? 0 : 12, i % 3 ? 14 : -12, (i / 48) * 6.283); for (let k = 0; k < 330; k++) { a.vel.set(Math.sin(a.rumo) * 5.6, Math.cos(a.rumo) * 5.6); const c = a.cam.yaw; a.cam.yaw = a.rumo + Math.PI; a.moverHeroi(1 / 30, { x: 0, y: -1 }); a.cam.yaw = c; } const q = a.pos, terraco = Math.abs(q.x) < 13.4 && q.z > -36 && q.z < -25; if (Math.hypot(q.x, q.z) > 37.5 && !terraco) o.fora++; } return o; });
    diz(r.andou > 3, 'W anda para a frente', r.andou.toFixed(1) + ' m'); diz(r.fase > 0.9, 'animação passa para corrida'); diz(r.estatua > 3, 'estátua bloqueia', r.estatua.toFixed(2)); diz(Math.abs(r.alto - 2.4) < 0.05, 'escadaria leva ao terraço', r.alto.toFixed(2)); diz(r.porta > -36 && r.porta < -34, 'porta do castelo bloqueia', r.porta.toFixed(1)); diz(r.parou === 0, 'para ao soltar'); diz(r.fora === 0, 'ninguém atravessa a muralha', r.fora); diz(!erros.length, 'sem erros no console', erros.join('|'));
  },
  async 'locais, moradores e coroas acessíveis'() {
    const { p, erros } = await abrir({}, cfg); await p.click('#jogar'); const r = await p.evaluate(() => {
      const a = arena, m = a.lobby.mundo, preso = (x, z) => { const q = { x, z, y: m.altura(x, z) }; m.resolver(q, 0.38); return Math.hypot(q.x - x, q.z - z); }, o = { l: [], n: [], c: [] };
      // busca em grade a partir do início: prova que existe caminho andando
      const P = 0.5, vis = new Set(['0,29']), f = [[0, 29]]; while (f.length) { const [i, j] = f.pop(); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + u) * P, z = (j + v) * P, k = i + u + ',' + (j + v); if (vis.has(k) || Math.hypot(x, z) > 40 || Math.abs(m.altura(x, z) - m.altura(i * P, j * P)) > 0.6 || preso(x, z) > 0.12) continue; vis.add(k); f.push([i + u, j + v]); } }
      const chega = (x, z, r) => { for (const k of vis) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i * P - x, j * P - z) < r) return true; } return false; };
      for (const l of a.lobby.locais) { o.l.push([l.id, chega(l.ponto.x, l.ponto.z, 1.2)]); ir(l.ponto.x, l.ponto.z); rodar(0.2); a.interagir(); o.l.at(-1).push(a.paineis.aberto === l.id); a.fechar(); }
      for (const n of a.lobby.npcs) { const g = n.grupo.position; o.n.push([n.id, chega(g.x, g.z, 2.3)]); } for (const c of a.lobby.coroas) o.c.push([c.id, chega(c.o.position.x, c.o.position.z, 0.9)]); return o; });
    r.l.forEach(([n, a, b]) => diz(a && b, `local ${n}: caminho e painel`, `${a},${b}`)); r.n.forEach(([n, a]) => diz(a, `morador ${n} alcançável`)); r.c.forEach(([n, a]) => diz(a, `coroa ${n} alcançável`)); diz(!erros.length, 'sem erros no console', erros.join('|'));
  },
  async 'toque: joystick, câmera e botões'() {
    const { p, c, erros } = await abrir({ hasTouch: true, isMobile: true, viewport: { width: 740, height: 360 } }, cfg); await p.tap('#jogar'); await p.evaluate(() => rodar(1)); const s = await c.newCDPSession(p), toque = (type, pts) => s.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    await toque('touchStart', [{ x: 120, y: 260, id: 1 }]); await toque('touchMove', [{ x: 120, y: 190, id: 1 }]); await p.waitForFunction('arena.entrada.my < -0.5'); const a = await p.evaluate(() => { const z = arena.pos.z; rodar(1); return z - arena.pos.z; }); diz(a > 3, 'joystick move o herói', a.toFixed(1));
    await toque('touchStart', [{ x: 120, y: 190, id: 1 }, { x: 560, y: 200, id: 2 }]); await toque('touchMove', [{ x: 120, y: 190, id: 1 }, { x: 460, y: 200, id: 2 }]); await p.waitForFunction('Math.abs(arena.entrada.dx) > 0.2'); /* o navegador entrega o movimento no quadro seguinte */ const y = await p.evaluate(() => { const y0 = arena.cam.yaw, v = arena.vel.length(); rodar(0.4); return [arena.cam.yaw - y0, v]; }); diz(Math.abs(y[0]) > 0.3 && y[1] > 3, 'gira a câmera enquanto anda', y[0].toFixed(2)); await toque('touchEnd', []); const v = await p.evaluate(() => { rodar(1); return arena.vel.length(); }); diz(v === 0, 'soltar para o herói');
    const m = []; for (let i = 0; i < 3; i++) { await p.tap('#cameraBt'); m.push(await p.evaluate(() => { rodar(2); const c = arena.cam; return [c.modo, c.cam.position.distanceTo(arena.pos)]; })); } diz(m[0][0] === 'isometrica' && m[1][0] === 'livre' && m[2][0] === 'terceira', 'as três câmeras alternam', m.map((x) => x[0] + ' ' + x[1].toFixed(1)).join(', ')); diz(m[0][1] > 15, 'isométrica fica elevada');
    const sv = await p.evaluate(() => { const c = arena.cam; let pior = 0, ant = c.cam.position.clone(); rodar(1); ant.copy(c.cam.position); arena.trocarCamera(); for (let i = 0; i < 60; i++) { rodar(1 / 30); pior = Math.max(pior, c.cam.position.distanceTo(ant)); ant.copy(c.cam.position); } return pior; }); diz(sv < 2.5, 'transição de câmera sem salto', sv.toFixed(2) + ' m por quadro');
    await p.tap('#configBt'); diz(await p.isVisible('#painel h2'), 'configurações abrem por toque'); await p.tap('[data-v=media]'); diz((await p.evaluate(() => arena.perfil)) === 'media', 'qualidade muda na hora'); await p.tap('.fechar'); diz(await p.isHidden('#painel'), 'painel fecha'); diz(!erros.length, 'sem erros no console', erros.join('|'));
  },
  async 'missões, loja e salvamento'() {
    const { p, erros } = await abrir({}, cfg); await p.click('#jogar'); const r = await p.evaluate(() => { const a = arena, d = a.save.d, o = {}; a.receber('coroas'); o.cedo = d.moedas; for (const c of a.lobby.coroas) { ir(c.o.position.x, c.o.position.z); rodar(0.1); } o.coroas = d.stats.coroas.length; a.receber('coroas'); a.receber('coroas'); o.moedas = d.moedas; o.nivel = d.nivel; a.abrir('mercador'); a.paineis.acao('prova', 'real'); a.paineis.acao('comprar'); a.paineis.acao('comprar'); o.depois = d.moedas; a.paineis.acao('prova', 'sol'); a.paineis.acao('comprar'); o.semSaldo = d.moedas; a.fechar(); o.capa = d.capa; return o; });
    diz(r.cedo === 0, 'recompensa não sai antes da hora'); diz(r.coroas === 7, 'sete coroas coletadas'); diz(r.moedas === 400, 'recompensa paga uma única vez', r.moedas); diz(r.nivel === 2, 'experiência sobe o nível'); diz(r.depois === 200 && r.capa === 'real', 'compra desconta e veste', r.depois); diz(r.semSaldo === 200, 'sem saldo não compra');
    await p.reload(); await pronto(p); const s = await p.evaluate(() => ({ m: arena.save.d.moedas, c: arena.save.d.capa, k: arena.lobby.coroas.filter((c) => c.o.visible).length })); diz(s.m === 200 && s.c === 'real' && s.k === 0, 'progresso sobrevive à atualização da página', JSON.stringify(s));
    // reproduz a falha do Chromium em file://: o LocalStorage volta vazio e a cópia tem de salvar o progresso
    const moedas = () => p.evaluate(() => arena.save.d.moedas); await p.evaluate(async () => { await arena.save.gravar(); localStorage.clear(); Storage.prototype.setItem = () => {}; }); await p.reload(); await pronto(p); const m = await moedas(); diz(m === 200, 'cópia recupera o progresso se o LocalStorage sumir', m);
    await p.click('#jogar'); await p.evaluate(() => arena.abrir('config')); const ap = p.locator('[data-a=apagar]'); await ap.click(); await Promise.all([p.waitForEvent('load'), ap.click()]); await pronto(p); const z = await p.evaluate(() => [arena.save.d.moedas, arena.save.d.capa, arena.save.d.stats.coroas.length].join()); diz(z === '0,carmesim,0', 'apagar progresso limpa as duas cópias', z);
    diz(!erros.length, 'sem erros no console', erros.join('|'));
  },
  async 'dados corrompidos ou antigos'() {
    const a = await abrir({}, '{quebrado'); diz(await a.p.evaluate(() => arena.save.d.moedas === 0), 'dados ilegíveis não travam o jogo'); const b = await abrir({}, JSON.stringify({ moedas: 77, stats: { metros: 5 } })); diz(await b.p.evaluate(() => arena.save.d.moedas === 77 && arena.save.d.stats.locais.length === 0 && arena.save.d.cfg.sens === 1), 'dados antigos ganham os campos novos'); diz(!a.erros.length && !b.erros.length, 'sem erros no console', [...a.erros, ...b.erros].join('|'));
  },
};
const filtro = process.argv[2], lista = Object.entries(grupos).filter(([n]) => !filtro || n.includes(filtro)); await Promise.all(lista.map(([n, fn]) => fn().catch((e) => diz(false, n, e.message.slice(0, 300))))); await nav.close(); console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo'); process.exit(falhas ? 1 : 0);
