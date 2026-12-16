// Proxy que comprime HTML/JS/CSS em gzip, como a Vercel faz em produção. O
// servidor SSR local manda tudo sem compressão (110KB em vez de ~19KB numa tela
// logada) e, no 4G lento simulado, o HTML chega aos pedaços e gera pulos de
// pintura parcial que a produção quase não tem.
//
//   node tests/layout-shift/proxy-gzip.mjs http://localhost:4322 4323
//   node tests/layout-shift/medir.mjs <rotulo> http://localhost:4323
import http from 'node:http';
import zlib from 'node:zlib';
const [alvo, porta] = [process.argv[2] ?? 'http://localhost:4322', +(process.argv[3] ?? 4323)];
http.createServer((req, res) => {
  const up = http.request(alvo + req.url, { method: req.method, headers: { ...req.headers, host: new URL(alvo).host, 'accept-encoding': 'identity' } }, (r) => {
    const tipo = String(r.headers['content-type'] ?? '');
    const comprimir = /gzip/.test(String(req.headers['accept-encoding'] ?? '')) && /html|javascript|css|json|svg/.test(tipo);
    const h = { ...r.headers };
    if (comprimir) { delete h['content-length']; h['content-encoding'] = 'gzip'; }
    res.writeHead(r.statusCode ?? 502, h);
    comprimir ? r.pipe(zlib.createGzip({ level: 9 })).pipe(res) : r.pipe(res);
  });
  up.on('error', () => { res.writeHead(502); res.end(); });
  req.pipe(up);
}).listen(porta);
