const CACHE_NAME = '5585-projects-v39';
const ASSETS_TO_CACHE = [
  '/',
  '/admin',
  '/financas',
  '/kitchen',
  '/login',
  '/account-security',
  '/aceitar-convite',
  '/manifest.json',
  '/assets/bg-nebula.jpg',
  '/assets/favicon.svg',
  '/assets/icon-192.svg',
  '/assets/icon-512.svg',
  '/css/main.css',
  '/css/dashboard.css',
  '/css/kitchen.css',
  '/js/config.js',
  '/js/registration-form.js',
  '/js/main.js',
  '/js/kitchen.js',
  '/js/auth.js',
  '/js/account-security.js',
  '/js/session.js',
  '/js/router.js',
  '/js/store.js',
  '/js/modules/budget.js',
  '/js/modules/dashboard.js',
  '/js/modules/organization.js',
  '/js/accept-invitation.js',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

self.addEventListener('install', (event) => {
  // Pula a espera para ativar o Service Worker imediatamente
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        const freshRequests = ASSETS_TO_CACHE.map((url) =>
          url.startsWith('http') ? url : new Request(url, { cache: 'reload' })
        );
        return cache.addAll(freshRequests).then(() => {
          console.log('Arquivos em cache com sucesso:', CACHE_NAME);
        });
      })
      .catch(err => console.error('Erro ao fazer cache', err))
  );
});

self.addEventListener('activate', (event) => {
  // Remove caches antigos
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('Limpando cache antigo:', cache);
            return caches.delete(cache);
          }
        })
      );
    })
  );
  // Reivindica os clientes para assumir o controle imediatamente
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Estratégia Network First para a API, e Cache First para arquivos estáticos
  const requestUrl = new URL(event.request.url);
  if (!['http:', 'https:'].includes(requestUrl.protocol) ||
      requestUrl.origin !== self.location.origin) {
    return;
  }

  if (requestUrl.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(event.request).catch(() => {
        // Fallback para API offline (poderia ser uma resposta genérica JSON de erro)
        return new Response(JSON.stringify({ message: "Sem conexão com a internet" }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
  } else if (['token', 'verify', 'reset'].some((parameter) =>
    new URL(event.request.url).searchParams.has(parameter))) {
    event.respondWith(fetch(event.request));
  } else if (event.request.method !== 'GET') {
    return;
  } else if (event.request.mode === 'navigate' || /\.(js|css|html)$/i.test(requestUrl.pathname)) {
    // Network-First para HTML, JS e CSS: garante código sempre atualizado após deploy, com fallback offline
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const responseToCache = response.clone();
            const cacheWrite = caches.open(CACHE_NAME)
              .then((cache) => cache.put(event.request, responseToCache))
              .catch((error) => console.warn('Não foi possível atualizar o cache.', error));
            event.waitUntil(cacheWrite);
          }
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || (event.request.mode === 'navigate' ? caches.match('/') : undefined)))
    );
  } else {
    event.respondWith(
      caches.match(event.request)
        .then((response) => {
          if (response) {
            return response; // Retorna do cache (imagens, fontes, ícones)
          }
          return fetch(event.request).then(
            function(response) {
              if(!response || response.status !== 200 || response.type !== 'basic') {
                return response;
              }
              var responseToCache = response.clone();
              const cacheWrite = caches.open(CACHE_NAME)
                .then(function(cache) {
                  return cache.put(event.request, responseToCache);
                })
                .catch((error) => console.warn('Não foi possível guardar a resposta em cache.', error));
              event.waitUntil(cacheWrite);
              return response;
            }
          );
        })
    );
  }
});
