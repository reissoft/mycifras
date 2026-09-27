// Service Worker para MyCifras PWA
// Cache para funcionamento offline

const CACHE_NAME = 'mycifras-v1.5.4';
const ARQUIVOS_PARA_CACHE = [
    '/',
    '/index.html',
    '/styles.css',
    '/app.js',
    '/converter.js',
    '/manifest.json',
    '/icon-192.png'
];

// Instalar o Service Worker e fazer cache inicial
self.addEventListener('install', function(evento) {
    evento.waitUntil(
        caches.open(CACHE_NAME)
            .then(function(cache) {
                console.log('Arquivos em cache:', ARQUIVOS_PARA_CACHE);
                return cache.addAll(ARQUIVOS_PARA_CACHE.map(function(arquivo) {
                    return new Request(arquivo, { cache: 'reload' });
                })).catch(function(erro) {
                    console.log('Erro ao cachear arquivos:', erro);
                    // Tenta cachear arquivos individualmente para evitar falha total
                    return cache.addAll(ARQUIVOS_PARA_CACHE);
                });
            })
            .then(function() {
                console.log('Service Worker instalado com sucesso');
                return self.skipWaiting();
            })
    );
});

// Ativar o Service Worker
self.addEventListener('activate', function(evento) {
    evento.waitUntil(
        caches.keys().then(function(nomesCache) {
            return Promise.all(
                nomesCache.map(function(nomeCache) {
                    if (nomeCache !== CACHE_NAME) {
                        console.log('Removendo cache antigo:', nomeCache);
                        return caches.delete(nomeCache);
                    }
                })
            );
        }).then(function() {
            console.log('Service Worker ativado');
            return self.clients.claim();
        })
    );
});

// Interceptar requisições de rede e servir do cache quando offline
self.addEventListener('fetch', function(evento) {
    // Ignora requisições que não sejam GET
    if (evento.request.method !== 'GET') {
        return;
    }
    
    evento.respondWith(
        fetch(evento.request)
            .then(function(resposta) {
                // Verifica se recebeu uma resposta válida
                if (!resposta || resposta.status !== 200 || resposta.type !== 'basic') {
                    return resposta;
                }
                
                // Clone a resposta para cache
                var respostaClone = resposta.clone();
                
                caches.open(CACHE_NAME)
                    .then(function(cache) {
                        cache.put(evento.request, respostaClone);
                    });
                
                return resposta;
            })
            .catch(function(erro) {
                // Offline: tenta buscar no cache
                console.log('Offline - buscando no cache:', evento.request.url);
                return caches.match(evento.request)
                    .then(function(respostaCache) {
                        if (respostaCache) {
                            return respostaCache;
                        }
                        
                        // Se não encontrou no cache e for uma navegação, retorna o index.html
                        if (evento.request.mode === 'navigate') {
                            return caches.match('/index.html');
                        }
                        
                        // Retorna resposta offline para outros recursos
                        return new Response('Offline - Recurso não disponível', {
                            status: 503,
                            statusText: 'Service Unavailable'
                        });
                    });
            })
    );
});

// Mensagem para debug
self.addEventListener('message', function(evento) {
    if (evento.data && evento.data.comando === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

console.log('Service Worker de cache carregado');
