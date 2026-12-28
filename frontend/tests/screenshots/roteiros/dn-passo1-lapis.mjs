// Lápis da prova: escrever à mão por cima da questão com a caneta (iPad).
// No "antes" os mesmos gestos não deixam marca nenhuma.
export const nome = 'dn-passo1-lapis';

const PROVA = 'bbbbbbbb-0004-0000-0000-000000000004';

export default async function (page, { pausa }) {
  const cdp = await page.context().newCDPSession(page);
  const caneta = async (pontos, ms = 7) => {
    const ev = (type, [x, y], force) =>
      cdp.send('Input.dispatchMouseEvent', {
        type, x, y, force, button: 'left', buttons: force ? 1 : 0, clickCount: 1, pointerType: 'pen',
      });
    await ev('mousePressed', pontos[0], 0.3);
    for (const [i, p] of pontos.entries()) {
      await ev('mouseMoved', p, 0.3 + 0.35 * Math.sin((i / pontos.length) * Math.PI));
      await page.waitForTimeout(ms);
    }
    await ev('mouseReleased', pontos.at(-1), 0);
  };
  // Mão humana não faz reta: um tremor lento e sempre igual, para o vídeo repetir.
  const curva = (fn, n) =>
    Array.from({ length: n }, (_, i) => {
      const [x, y] = fn(i / (n - 1));
      return [x + 1.1 * Math.sin(i / 5), y + 1.1 * Math.cos(i / 7)];
    });
  const reta = (x1, y1, x2, y2, n = 16) => curva((t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t], n);
  const volta = (r, folga = 6) =>
    curva((t) => {
      const a = -2.2 + t * 6.7;
      return [
        r.x + r.width / 2 + (r.width / 2 + folga + 3 * t) * Math.cos(a),
        r.y + r.height / 2 + (r.height / 2 + folga) * Math.sin(a),
      ];
    }, 60);
  const trecho = (texto) =>
    page.evaluate((t) => {
      const nos = document.createTreeWalker(document.querySelector('app-questao-card'), NodeFilter.SHOW_TEXT);
      while (nos.nextNode()) {
        const i = nos.currentNode.data.indexOf(t);
        if (i < 0) continue;
        const r = document.createRange();
        r.setStart(nos.currentNode, i);
        r.setEnd(nos.currentNode, i + t.length);
        const { x, y, width, height } = r.getBoundingClientRect();
        return { x, y, width, height };
      }
      throw new Error(`trecho não encontrado: ${t}`);
    }, texto);
  const tocar = async (nome) => {
    const botao = page.getByRole('button', { name: nome });
    if (await botao.count()) await botao.tap();
  };

  await page.evaluate((u) => {
    history.pushState({}, '', u);
    dispatchEvent(new PopStateEvent('popstate'));
  }, `/dashboard/simulados/${PROVA}`);
  await page.getByRole('button', { name: /iniciar|começar|continuar|retomar/i }).first().tap();
  await page.locator('app-questao-card').waitFor();
  await pausa(1500);

  await tocar('Desenhar na prova');
  await pausa(900);
  await caneta(volta(await trecho('dor torácica retroesternal em aperto')));
  await pausa(400);
  await tocar('Cor vermelha');
  const supra = await trecho('supradesnivelamento');
  await caneta(reta(supra.x - 2, supra.y + supra.height + 2, supra.x + supra.width, supra.y + supra.height + 1, 30));
  await pausa(300);

  // "IAM" no espaço livre ao lado do número da questão.
  const q = await trecho('Questão');
  const [x, y] = [q.x + 130, q.y - 6];
  await caneta(reta(x, y, x, y + 30));
  await caneta(reta(x + 14, y + 30, x + 27, y));
  await caneta(reta(x + 27, y, x + 40, y + 30));
  await caneta(reta(x + 18, y + 19, x + 36, y + 18));
  await caneta(curva((t) => {
    const ps = [[52, 30], [55, 0], [67, 20], [79, 0], [83, 30]];
    const i = Math.min(3, Math.floor(t * 4));
    const f = t * 4 - i;
    return [x + ps[i][0] + (ps[i + 1][0] - ps[i][0]) * f, y + ps[i][1] + (ps[i + 1][1] - ps[i][1]) * f];
  }, 48));
  await pausa(700);

  await tocar('Cor azul');
  const b = await trecho('terapia de reperfusão');
  await caneta(volta(b, 4));
  await pausa(700);

  await tocar('Borracha');
  await caneta(reta(supra.x + 40, supra.y - 8, supra.x + 60, supra.y + 34, 14), 20);
  await pausa(600);
  await tocar('Desfazer');
  await pausa(900);

  await tocar('Fechar o lápis');
  await pausa(500);
  await page.getByRole('radio').nth(1).tap();
  await pausa(1600);
}
