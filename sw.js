// Service worker do Relatório de Obra 2.0 (só mexe nas caixas que começam com "relatorio2-").
// 1) Guarda os arquivos do app para abrir mesmo com internet fraca.
// 2) Recebe as fotos enviadas pelo botão "Compartilhar" do celular.
const VERSAO = 'relatorio2-v9';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './jspdf.umd.min.js', './jszip.min.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
const CAIXA_FOTOS = 'relatorio2-fotos';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('relatorio2-') && k !== VERSAO && k !== CAIXA_FOTOS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// A v1 mora no mesmo endereço (cdmartins.github.io) e, quando é atualizada, apaga os caches dos outros.
// A página pede esta verificação ao abrir: se o cache da v2 sumiu, guarda tudo de novo.
self.addEventListener('message', e => {
  if(e.data !== 'verificar-cache') return;
  e.waitUntil((async () => {
    try{
      const c = await caches.open(VERSAO);
      await Promise.all(ARQUIVOS.map(async u => { if(!(await c.match(u))) await c.add(u).catch(() => {}); }));
    }catch(err){}
  })());
});

async function receberCompartilhamento(request){
  try{
    const form = await request.formData();
    // Guarda TUDO o que chegou (fotos, texto da conversa, .zip...): a página decide o que fazer.
    const arquivos = form.getAll('fotos').filter(f => f && typeof f === 'object' && f.size > 0);
    const texto = form.get('texto'), titulo = form.get('titulo');
    await caches.delete(CAIXA_FOTOS);
    const caixa = await caches.open(CAIXA_FOTOS);
    const base = './compartilhado/' + Date.now() + '-';
    await Promise.all(arquivos.map((f, i) => caixa.put(
      new Request(base + i),
      new Response(f, {headers: {'Content-Type': f.type || 'application/octet-stream', 'X-Tipo': 'arquivo', 'X-Nome': encodeURIComponent(f.name || ('arquivo' + (i+1))), 'X-Ordem': String(i), 'X-Data': String(f.lastModified || Date.now())}})
    )));
    if(typeof texto === 'string' && texto.trim()) await caixa.put(new Request(base + 'texto'), new Response(texto, {headers: {'Content-Type': 'text/plain;charset=utf-8', 'X-Tipo': 'texto', 'X-Ordem': '100000'}}));
    if(typeof titulo === 'string' && titulo.trim()) await caixa.put(new Request(base + 'titulo'), new Response(titulo, {headers: {'Content-Type': 'text/plain;charset=utf-8', 'X-Tipo': 'titulo', 'X-Ordem': '100001'}}));
  }catch(err){ /* se falhar, o app abre vazio e a pessoa escolhe pela galeria */ }
  return Response.redirect('./?compartilhado=1', 303);
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if(e.request.method === 'POST' && url.pathname.endsWith('/compartilhar')){
    e.respondWith(receberCompartilhamento(e.request));
    return;
  }
  if(e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Rede primeiro (pega atualizações); sem internet, usa a cópia guardada.
  e.respondWith(
    fetch(e.request).then(res => {
      if(res.ok){ const copia = res.clone(); caches.open(VERSAO).then(c => c.put(e.request, copia)); }
      return res;
    }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('./index.html')))
  );
});
