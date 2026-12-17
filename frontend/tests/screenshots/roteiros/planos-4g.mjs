// /planos no 4G lento (o mesmo do DevTools: 562,5 ms, 1,6 Mbps, CPU 4×), cache
// desligado. Antes: renderizada só no browser, em branco até o JavaScript
// chegar. Depois: sai do servidor já com os preços.
// Use as URLs do proxy gzip (tests/layout-shift/proxy-gzip.mjs): o servidor
// local não comprime e o HTML chegaria aos pedaços.
export const nome = 'planos-4g';

export default async (page, { url, pausa }) => {
  const cdp = await page.context().newCDPSession(page);
  // Abertura a frio (link do WhatsApp/e-mail): parte de uma aba em branco.
  await page.goto('about:blank');
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 562.5,
    downloadThroughput: ((1.6 * 1024 * 1024) / 8) * 0.9, uploadThroughput: ((750 * 1024) / 8) * 0.9,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await pausa(800);
  await page.goto(`${url}/planos`, { waitUntil: 'commit' });
  await page.getByText(/R\$\s?\d/).first().waitFor({ timeout: 60000 });
  await pausa(2500);
};
