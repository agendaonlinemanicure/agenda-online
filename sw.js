/* Service worker da Agenda online (cliente + painel)
   - As páginas e ícones ficam guardados para abrir rápido e funcionar sem internet.
   - Os dados (Supabase) NUNCA são guardados: sempre vêm na hora.
   - Ao publicar uma versão nova, troque o número abaixo (v1 -> v2...). */
const CACHE = "agenda-v25";
const ARQUIVOS = [
  "./", "./index.html", "./admin.html", "./atelier.html", "./manhub.html", "./manifest-manhub.json", "./manifest-painel.json",
  "./icones/cliente-192.png", "./icones/cliente-512.png", "./icones/cliente-180.png",
  "./icones/painel-192.png", "./icones/painel-512.png", "./icones/painel-180.png",
  "./icones/atelier-192.png", "./icones/atelier-512.png", "./icones/atelier-180.png",
  "./icones/manhub-192.png", "./icones/manhub-512.png", "./icones/manhub-180.png"
];

self.addEventListener("install", e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARQUIVOS)).catch(()=>{}).then(()=>self.skipWaiting()));
});
self.addEventListener("activate", e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch", e=>{
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.endsWith("supabase.co")) return;            // dados sempre ao vivo
  const guardavel = url.origin === location.origin || /jsdelivr\.net|fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!guardavel) return;
  /* primeiro tenta a internet (versão mais nova); sem internet, usa a cópia guardada.
     Arquivos do próprio site sempre perguntam ao servidor se mudaram (no-cache),
     assim uma atualização aparece na hora, sem esperar o cache do GitHub. */
  const busca = url.origin === location.origin ? fetch(req.url, {cache: "no-cache", credentials: "same-origin"}) : fetch(req);
  e.respondWith(
    busca.then(resp=>{
      if (resp && (resp.ok || resp.type === "opaque")){
        const copia = resp.clone();
        caches.open(CACHE).then(c=>c.put(req, copia));
      }
      return resp;
    }).catch(()=> caches.match(req, {ignoreSearch: req.mode === "navigate"}))
  );
});

/* tocar numa notificação abre (ou traz para a frente) o painel */
self.addEventListener("notificationclick", e=>{
  e.notification.close();
  const alvo = (e.notification.data && e.notification.data.url) || "./manhub.html";
  e.waitUntil(self.clients.matchAll({type:"window", includeUncontrolled:true}).then(lista=>{
    const aberto = lista.find(c=>c.url.split("#")[0] === alvo.split("#")[0]);
    return aberto ? aberto.focus() : self.clients.openWindow(alvo);
  }));
});
