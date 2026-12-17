import { DOCUMENT } from '@angular/common';
import { Injectable, OnDestroy, inject, isDevMode } from '@angular/core';

const REDUZIR = /prefers-reduced-motion:\s*reduce/;

/**
 * Movimento da landing que não cabe em CSS: paralaxe de rolagem e de ponteiro,
 * entrada das seções, luz das gravuras, olhos da Aurora e o "toc" dos cliques.
 * Mexe direto no DOM, fora da renderização do Angular, porque roda a cada
 * quadro. Sob "reduzir movimento" só a entrada em cena continua (por
 * opacidade); o resto fica parado e a página segue completa.
 */
@Injectable()
export class LandingVida implements OnDestroy {
  private readonly doc = inject(DOCUMENT);
  private readonly fim = new AbortController();
  private readonly observadores: { disconnect(): void }[] = [];
  private readonly regrasCaladas: CSSMediaRule[] = [];
  private readonly ponteiro = { x: 0, y: 0, t: -1e9 };
  private audio?: AudioContext;
  private movimento?: boolean;

  /**
   * `false` quando o sistema pede movimento reduzido. Em dev, `?motion=full`
   * devolve o movimento para revisar a página em máquina com as animações do
   * sistema desligadas.
   */
  get anima(): boolean {
    if (this.movimento !== undefined) return this.movimento;
    const win = this.doc.defaultView;
    if (!win) return false;
    const reduz = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const forcado =
      reduz && isDevMode() && new URLSearchParams(win.location.search).get('motion') === 'full';
    if (forcado) this.calaReducaoGlobal();
    return (this.movimento = !reduz || forcado);
  }

  /** Liga o movimento da página inteira. Chamar uma vez, com tudo renderizado. */
  liga(raiz: HTMLElement): void {
    const win = this.doc.defaultView;
    if (!win) return;
    const q = (seletor: string) => Array.from(raiz.querySelectorAll<HTMLElement>(seletor));

    q('.sec, .nums').forEach((s) => this.aoVer(s, () => s.classList.add('vis'), 0.18));
    this.acendeDores(win, q('.dor'));
    raiz.querySelectorAll<HTMLCanvasElement>('canvas[data-peca]').forEach((c) => this.peca(win, c));
    if (!this.anima) return;

    this.ouve('pointermove', (e) => {
      this.ponteiro.x = e.clientX;
      this.ponteiro.y = e.clientY;
      this.ponteiro.t = win.performance.now();
    });
    q('[data-n]').forEach((el) => this.aoVer(el, () => this.conta(win, el), 0.6));
    this.paralaxe(win, q('[data-d]'), q('[data-p]'), raiz.querySelector<HTMLElement>('.luzes'));
    this.lanterna(win, q('.gravura, [data-luz]'));
    this.olhos(win, q('.au'));
    // seção fora da tela não anima (as animações em laço custam um recálculo de estilo por quadro cada)
    q('.hero, .nums, .sec, footer').forEach((s) =>
      this.enquantoVisivel(s, (visivel) => s.classList.toggle('fora', !visivel), 0, '50% 0px'),
    );
  }

  /** Escuta um evento da janela até a página sair. */
  ouve<K extends keyof WindowEventMap>(tipo: K, fn: (e: WindowEventMap[K]) => void): void {
    this.doc.defaultView?.addEventListener(tipo, fn, { passive: true, signal: this.fim.signal });
  }

  /** Roda `fn` uma vez, quando `limiar` do elemento estiver na tela. */
  aoVer(el: Element, fn: () => void, limiar = 0.3): void {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        fn();
      },
      { threshold: limiar },
    );
    io.observe(el);
    this.observadores.push(io);
  }

  /** Avisa toda vez que o elemento entra ou sai da tela. */
  enquantoVisivel(el: Element, fn: (visivel: boolean) => void, limiar = 0, margem = '0px'): void {
    const io = new IntersectionObserver(([e]) => fn(!!e?.isIntersecting), {
      threshold: limiar,
      rootMargin: margem,
    });
    io.observe(el);
    this.observadores.push(io);
  }

  /** Um "toc" curto de som e vibração, no mesmo quadro do clique. */
  toc(): void {
    const win = this.doc.defaultView;
    if (!win) return;
    try {
      const ac = (this.audio ??= new win.AudioContext());
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const ganho = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1500, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.05);
      ganho.gain.setValueAtTime(0.08, t);
      ganho.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      osc.connect(ganho).connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.09);
    } catch {
      // sem áudio (navegador bloqueou ou não tem): o clique segue mudo
    }
    if ('vibrate' in win.navigator) win.navigator.vibrate(8);
  }

  ngOnDestroy(): void {
    this.fim.abort();
    this.observadores.forEach((o) => o.disconnect());
    this.regrasCaladas.forEach((r) => (r.media.mediaText = '(prefers-reduced-motion: reduce)'));
    void this.audio?.close();
  }

  /** Dev: desliga as regras globais de "reduzir movimento" enquanto a landing está aberta. */
  private calaReducaoGlobal(): void {
    for (const folha of Array.from(this.doc.styleSheets)) {
      let regras: CSSRuleList;
      try {
        regras = folha.cssRules;
      } catch {
        continue; // folha de outra origem (fontes)
      }
      for (const regra of Array.from(regras)) {
        if (regra instanceof CSSMediaRule && REDUZIR.test(regra.conditionText)) {
          regra.media.mediaText = 'not all';
          this.regrasCaladas.push(regra);
        }
      }
    }
  }

  /** Dores: acende quem já está na tela, em sequência. */
  private acendeDores(win: Window, dores: HTMLElement[]): void {
    const io = new IntersectionObserver(
      (entradas) =>
        entradas
          .filter((e) => e.isIntersecting)
          .forEach((e, i) => {
            io.unobserve(e.target);
            win.setTimeout(() => e.target.classList.add('on'), this.anima ? i * 150 : 0);
          }),
      { threshold: 0.6 },
    );
    dores.forEach((d) => io.observe(d));
    this.observadores.push(io);
  }

  /** Números: conta de zero até `data-n`, uma vez. */
  private conta(win: Window, el: HTMLElement): void {
    const total = Number(el.dataset['n']);
    const sufixo = el.dataset['s'] ?? '';
    const inicio = win.performance.now();
    const passo = (agora: number) => {
      const p = Math.min(1, (agora - inicio) / 900);
      el.textContent = Math.round(total * (1 - (1 - p) ** 3)).toLocaleString('pt-BR') + sufixo;
      if (p < 1 && !this.fim.signal.aborted) win.requestAnimationFrame(passo);
    };
    passo(inicio);
  }

  /**
   * Profundidade: quem tem `data-d` anda um pouco com o ponteiro, com atraso de
   * mola; quem tem `data-p` rola em outra velocidade (medido pelo pai, para não
   * realimentar); as luzes do fundo recebem a rolagem em `--s`.
   */
  private paralaxe(
    win: Window,
    comPonteiro: HTMLElement[],
    comRolagem: HTMLElement[],
    luzes: HTMLElement | null,
  ): void {
    const alvo = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    let quadro = 0;
    const move = () => {
      pos.x += (alvo.x - pos.x) * 0.1;
      pos.y += (alvo.y - pos.y) * 0.1;
      for (const e of comPonteiro) {
        const d = Number(e.dataset['d']);
        e.style.translate = `${(pos.x * d).toFixed(2)}px ${(pos.y * d).toFixed(2)}px`;
      }
      const falta = Math.abs(alvo.x - pos.x) + Math.abs(alvo.y - pos.y) > 0.001;
      quadro = falta && !this.fim.signal.aborted ? win.requestAnimationFrame(move) : 0;
    };
    this.ouve('pointermove', (e) => {
      alvo.x = e.clientX / win.innerWidth - 0.5;
      alvo.y = e.clientY / win.innerHeight - 0.5;
      quadro ||= win.requestAnimationFrame(move);
    });

    // Só quem está perto da tela é medido: medir dentro de uma seção ainda não montada
    // (`content-visibility`) obrigaria o navegador a montá-la, e a baixar a gravura dela.
    const perto = new Set<HTMLElement>();
    let rolando = 0;
    const rola = () => {
      rolando = 0;
      luzes?.style.setProperty('--s', win.scrollY.toFixed(0));
      // lê todas as medidas antes de escrever: intercalar força um recálculo de estilo por elemento
      const vez = [...perto];
      const caixas = vez.map((e) => e.parentElement?.getBoundingClientRect());
      vez.forEach((e, i) => {
        const r = caixas[i];
        if (!r) return;
        const desvio = (r.top + r.height / 2 - win.innerHeight / 2) * Number(e.dataset['p']);
        e.style.transform = `translateY(${desvio.toFixed(1)}px)`;
      });
    };
    const agenda = () => (rolando ||= win.requestAnimationFrame(rola));
    this.ouve('scroll', agenda);
    for (const e of comRolagem) {
      if (!e.parentElement) continue;
      this.enquantoVisivel(
        e.parentElement,
        (visivel) => {
          if (visivel) agenda();
          if (visivel) perto.add(e);
          else perto.delete(e);
        },
        0,
        '300px 0px',
      );
    }
    rola();
  }

  /**
   * Gravuras: a luz segue o cursor; sem cursor por perto (ou no toque), passeia
   * sozinha. Um laço só para todas, medindo antes de escrever. `--mx`/`--my` vão
   * de 0 a 100 e movem a luz por `translate` (não repinta a gravura).
   */
  private lanterna(win: Window, gravuras: HTMLElement[]): void {
    const temCursor = win.matchMedia('(hover: hover)').matches;
    const lim = (v: number) => Math.max(-8, Math.min(108, v));
    const luz = gravuras.map(() => ({ x: 30, y: 35, escrito: '' }));
    // quem não é gravura (o nome no rodapé) repinta ao mudar a luz: só acompanha o cursor, não passeia sozinho
    const passeia = gravuras.map((g) => g.classList.contains('gravura'));
    const naTela = new Set<number>();
    let quadro = 0;
    const passo = (t: number) => {
      const vivo = temCursor && t - this.ponteiro.t < 2500;
      const indices = [...naTela];
      const caixas = vivo ? indices.map((n) => gravuras[n]?.getBoundingClientRect()) : [];
      indices.forEach((n, k) => {
        const g = gravuras[n];
        const l = luz[n];
        if (!g || !l) return;
        const r = caixas[k];
        if (!r && !passeia[n]) return;
        const ax = r
          ? lim(((this.ponteiro.x - r.left) / r.width) * 100)
          : 50 + 34 * Math.sin(t / 2300 + n);
        const ay = r
          ? lim(((this.ponteiro.y - r.top) / r.height) * 100)
          : 46 + 28 * Math.cos(t / 3100 + n * 2);
        l.x += (ax - l.x) * 0.08;
        l.y += (ay - l.y) * 0.08;
        const novo = `${l.x.toFixed(1)} ${l.y.toFixed(1)}`;
        if (novo === l.escrito) return;
        l.escrito = novo;
        g.style.setProperty('--mx', l.x.toFixed(1));
        g.style.setProperty('--my', l.y.toFixed(1));
      });
      quadro = naTela.size && !this.fim.signal.aborted ? win.requestAnimationFrame(passo) : 0;
    };
    gravuras.forEach((g, n) =>
      this.enquantoVisivel(g, (visivel) => {
        if (visivel) naTela.add(n);
        else naTela.delete(n);
        if (naTela.size) quadro ||= win.requestAnimationFrame(passo);
      }),
    );
  }

  /** As Bolhas da Aurora acompanham o ponteiro com os olhos. */
  private olhos(win: Window, bolhas: HTMLElement[]): void {
    let quadro = 0;
    this.ouve('pointermove', () => {
      quadro ||= win.requestAnimationFrame(() => {
        quadro = 0;
        for (const b of bolhas) {
          if (b.closest('.fora')) continue; // seção longe da tela: medir a faria ser montada
          const r = b.getBoundingClientRect();
          if (!r.width || r.bottom < 0 || r.top > win.innerHeight) continue;
          const dx = this.ponteiro.x - r.left - r.width / 2;
          const dy = this.ponteiro.y - r.top - r.height / 2;
          const d = Math.hypot(dx, dy) || 1;
          const f = Math.min(1, d / 160);
          b.style.setProperty('--ex', ((dx / d) * f).toFixed(2));
          b.style.setProperty('--ey', ((dy / d) * f).toFixed(2));
        }
      });
    });
  }

  /**
   * Peça viva da hero: a gravura redesenhada em pontos num canvas. O cursor é
   * uma lanterna: clareia por perto e muda o relevo. A imagem é uma máscara de
   * luminância (branco é tinta).
   *
   * Cada quadro decide quais células acendem num bitmap de 1 pixel por célula e
   * carimba os pontos com um padrão: duas chamadas de desenho, em vez de uma por
   * ponto (eram ~10 mil por quadro e travavam o resto da página).
   */
  private peca(win: Window, cv: HTMLCanvasElement): void {
    const ctx = cv.getContext('2d');
    const origem = cv.dataset['peca'];
    if (!ctx || !origem) return;
    const PASSO = 3;
    const N = 190;
    const alvo = { x: 0.34, y: 0.3 };
    const luz = { ...alvo };
    const limiar = (x: number, y: number) => {
      let h = (x * 374761393 + y * 668265263) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    };
    const celulas = this.doc.createElement('canvas');
    const cel = celulas.getContext('2d');
    if (!cel) return;
    let largura = 0;
    let altura = 0;
    let quadro = 0;
    let tinta: Float32Array | undefined;
    let gx = new Float32Array(0);
    let gy = new Float32Array(0);
    let bitmap: ImageData | undefined;
    let pontos: CanvasPattern | null = null;

    /** O ponto (2,2 de 3) na cor do canvas, como padrão que se repete a cada célula. */
    const carimbo = () => {
      const LADO = 12;
      const c = this.doc.createElement('canvas');
      c.width = c.height = LADO;
      const x = c.getContext('2d');
      if (!x) return;
      x.fillStyle = win.getComputedStyle(cv).color;
      x.fillRect(
        (0.4 / PASSO) * LADO,
        (0.4 / PASSO) * LADO,
        (2.2 / PASSO) * LADO,
        (2.2 / PASSO) * LADO,
      );
      pontos = ctx.createPattern(c, 'repeat');
      pontos?.setTransform({ a: PASSO / LADO, d: PASSO / LADO });
    };

    const desenha = () => {
      if (!tinta || !largura || !pontos) return;
      const colunas = Math.ceil(largura / PASSO);
      const linhas = Math.ceil(altura / PASSO);
      if (!bitmap || bitmap.width !== colunas || bitmap.height !== linhas) {
        celulas.width = colunas;
        celulas.height = linhas;
        bitmap = cel.createImageData(colunas, linhas);
      }
      const acesa = new Uint32Array(bitmap.data.buffer);
      for (let y = 0; y < linhas; y++) {
        for (let x = 0; x < colunas; x++) {
          const u = ((x + 0.5) * PASSO) / largura;
          const v = ((y + 0.5) * PASSO) / altura;
          const k = Math.min(N - 1, (v * N) | 0) * N + Math.min(N - 1, (u * N) | 0);
          const t0 = tinta[k] ?? 0;
          let t = 0;
          if (t0 >= 0.03) {
            const dx = luz.x - u;
            const dy = luz.y - v;
            const d = Math.hypot(dx, dy) || 1;
            const relevo = (0.5 * ((gx[k] ?? 0) * dx + (gy[k] ?? 0) * dy)) / d;
            t = t0 * (0.62 + 0.9 * Math.exp((-d * d) / 0.09)) - relevo;
          }
          acesa[y * colunas + x] = t > limiar(x, y) ? 0xffffffff : 0;
        }
      }
      cel.putImageData(bitmap, 0, 0);
      const dpr = Math.min(win.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'copy';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(celulas, 0, 0, colunas * PASSO, linhas * PASSO);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = pontos;
      ctx.fillRect(0, 0, colunas * PASSO, linhas * PASSO);
    };

    const imagem = this.doc.createElement('img');
    imagem.onload = () => {
      const c = this.doc.createElement('canvas');
      c.width = c.height = N;
      const x = c.getContext('2d');
      if (!x) return;
      x.imageSmoothingQuality = 'high';
      x.drawImage(imagem, 0, 0, N, N);
      const dados = x.getImageData(0, 0, N, N).data;
      const mapa = new Float32Array(N * N);
      for (let i = 0; i < N * N; i++) mapa[i] = Math.min(1, ((dados[i * 4] ?? 0) / 255) * 1.7);
      gx = new Float32Array(N * N);
      gy = new Float32Array(N * N);
      for (let y = 2; y < N - 2; y++) {
        for (let k = y * N + 2; k < y * N + N - 2; k++) {
          gx[k] = (mapa[k + 2] ?? 0) - (mapa[k - 2] ?? 0);
          gy[k] = (mapa[k + 2 * N] ?? 0) - (mapa[k - 2 * N] ?? 0);
        }
      }
      tinta = mapa;
      desenha();
    };
    imagem.src = origem;

    const mede = new ResizeObserver(() => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(win.devicePixelRatio || 1, 2);
      largura = r.width;
      altura = r.height;
      cv.width = largura * dpr;
      cv.height = altura * dpr;
      carimbo();
      desenha();
    });
    mede.observe(cv);
    this.observadores.push(mede);
    if (!this.anima) return;

    const passo = () => {
      luz.x += (alvo.x - luz.x) * 0.12;
      luz.y += (alvo.y - luz.y) * 0.12;
      desenha();
      const falta = Math.abs(alvo.x - luz.x) + Math.abs(alvo.y - luz.y) > 0.002;
      quadro = falta && !this.fim.signal.aborted ? win.requestAnimationFrame(passo) : 0;
    };
    this.ouve('pointermove', (e) => {
      const r = cv.getBoundingClientRect();
      if (!r.width || r.bottom < 0) return;
      alvo.x = (e.clientX - r.left) / r.width;
      alvo.y = (e.clientY - r.top) / r.height;
      quadro ||= win.requestAnimationFrame(passo);
    });
  }
}
