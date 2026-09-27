// ========================================
// MyCifras - App de Cifras (PWA)
// Compatível com ES6 / Safari 12+
// ========================================

(function() {
    'use strict';

    // ========================================
    // CONSTANTES E ESTADO GLOBAL
    // ========================================
    const STORAGE_KEY = 'mycifras_musicas';
    const STORAGE_SETTINGS_KEY = 'mycifras_configuracoes';
    const STORAGE_LISTAS_KEY = 'mycifras_listas';
    const CLOUD_ENABLED_KEY = 'mycifras_cloud_enabled';
    const CLOUD_DELETIONS_KEY = 'mycifras_cloud_deletions';
    
    // Estado da aplicação
    let musicas = [];
    let musicaAtual = null;
    let transposicaoAtual = 0;
    let tamanhoFonte = 24;
    let autoScrollAtivo = false;
    let autoScrollInterval = null;
    let velocidadeScroll = 50;
    let transposicoesPorMusica = {};
    let acordeSelecionado = null;
    let listas = [];
    let listaFiltroAtiva = null;
    let musicaParaAdicionarNaLista = null;

    // Escala cromática para transposição
    const ESCALA_CROMATICA = [
        'C', 'C#', 'D', 'D#', 'E', 'F',
        'F#', 'G', 'G#', 'A', 'A#', 'B',
        'C', 'C#', 'D', 'D#', 'E', 'F',
        'F#', 'G', 'G#', 'A', 'A#', 'B'
    ];

    // ========================================
    // ELEMENTOS DOM
    // ========================================
    const telas = {
        lista: document.getElementById('tela-lista'),
        listas: document.getElementById('tela-listas'),
        cifra: document.getElementById('tela-cifra'),
        editor: document.getElementById('tela-editor')
    };

    const elementos = {
        // Lista
        btnEditor: document.getElementById('btn-editor'),
        btnListas: document.getElementById('btn-listas'),
        busca: document.getElementById('busca'),
        btnLimparBusca: document.getElementById('btn-limpar-busca'),
        listaMusicas: document.getElementById('lista-musicas'),
        mensagemVazia: document.getElementById('mensagem-vazia'),
        btnNuvem: document.getElementById('btn-nuvem'),
        modalNuvem: document.getElementById('modal-nuvem'),
        btnFecharNuvem: document.getElementById('btn-fechar-nuvem'),
        statusNuvem: document.getElementById('status-nuvem'),
        formNuvem: document.getElementById('form-nuvem'),
        acoesNuvem: document.getElementById('acoes-nuvem'),
        btnConectarNuvem: document.getElementById('btn-conectar-nuvem'),
        btnSincronizar: document.getElementById('btn-sincronizar'),
        btnSairNuvem: document.getElementById('btn-sair-nuvem'),
        filtroListaAtivo: document.getElementById('filtro-lista-ativo'),
        nomeListaAtiva: document.getElementById('nome-lista-ativa'),
        btnLimparLista: document.getElementById('btn-limpar-lista'),
        btnVoltarListas: document.getElementById('btn-voltar-listas'),
        btnNovaLista: document.getElementById('btn-nova-lista'),
        listaListas: document.getElementById('lista-listas'),
        mensagemListasVazia: document.getElementById('mensagem-listas-vazia'),
        modalAdicionarLista: document.getElementById('modal-adicionar-lista'),
        btnFecharAdicionarLista: document.getElementById('btn-fechar-adicionar-lista'),
        musicaParaLista: document.getElementById('musica-para-lista'),
        opcoesAdicionarLista: document.getElementById('opcoes-adicionar-lista'),
        
        // Cifra
        btnVoltar: document.getElementById('btn-voltar'),
        tituloMusica: document.getElementById('titulo-musica'),
        artistaMusica: document.getElementById('artista-musica'),
        tomAtual: document.getElementById('tom-atual'),
        corpoCifra: document.getElementById('corpo-cifra'),
        conteudoCifra: document.getElementById('conteudo-cifra'),
        
        // Controles
        btnFonteMenor: document.getElementById('btn-fonte-menor'),
        btnFonteMaior: document.getElementById('btn-fonte-maior'),
        btnTransporMenor: document.getElementById('btn-transpor-menor'),
        btnTransporMaior: document.getElementById('btn-transpor-maior'),
        displayTom: document.getElementById('display-tom'),
        btnAutoScroll: document.getElementById('btn-autoscroll'),
        velocidade: document.getElementById('velocidade'),
        controlePosicaoAcorde: document.getElementById('controle-posicao-acorde'),
        btnAcordeEsquerda: document.getElementById('btn-acorde-esquerda'),
        btnAcordeDireita: document.getElementById('btn-acorde-direita'),
        btnEditarAcorde: document.getElementById('btn-editar-acorde'),
        btnApagarAcorde: document.getElementById('btn-apagar-acorde'),
        
        // Editor
        btnLista: document.getElementById('btn-lista'),
        btnSalvar: document.getElementById('btn-salvar'),
        btnApagarEditor: document.getElementById('btn-apagar-editor'),
        inputTitulo: document.getElementById('input-titulo'),
        inputArtista: document.getElementById('input-artista'),
        inputTom: document.getElementById('input-tom'),
        inputLetra: document.getElementById('input-letra'),
        inputLinkCifraClub: document.getElementById('input-link-cifraclub'),
        btnImportarCifraClub: document.getElementById('btn-importar-cifraclub'),
        previewCifra: document.getElementById('preview-cifra'),
        btnExportar: document.getElementById('btn-exportar'),
        btnImportar: document.getElementById('btn-importar'),
        fileImportar: document.getElementById('file-importar')
    };

    // ========================================
    // INICIALIZAÇÃO
    // ========================================
    function inicializar() {
        carregarMusicas();
        carregarListas();
        carregarConfiguracoes();
        configurarEventos();
        registrarServiceWorker();
        
        if (musicas.length === 0) {
            adicionarMusicaExemplo();
        }
        
        renderizarLista();
        atualizarEstadoNuvem();
    }

    function carregarConfiguracoes() {
        const config = localStorage.getItem(STORAGE_SETTINGS_KEY);
        if (config) {
            try {
                const dados = JSON.parse(config);
                tamanhoFonte = dados.tamanhoFonte || 24;
                velocidadeScroll = dados.velocidadeScroll || 50;
                transposicoesPorMusica = dados.transposicoesPorMusica || {};
            } catch (e) {
                // Ignora erro
            }
        }
        elementos.velocidade.value = velocidadeScroll;
        elementos.conteudoCifra.style.fontSize = tamanhoFonte + 'px';
    }

    function salvarConfiguracoes() {
        const config = {
            tamanhoFonte: tamanhoFonte,
            velocidadeScroll: velocidadeScroll,
            transposicoesPorMusica: transposicoesPorMusica
        };
        localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(config));
    }

    // ========================================
    // PERSISTÊNCIA DE DADOS
    // ========================================
    function carregarMusicas() {
        const dados = localStorage.getItem(STORAGE_KEY);
        if (dados) {
            try {
                musicas = normalizarMusicas(JSON.parse(dados));
            } catch (e) {
                musicas = [];
            }
        }
    }

    function salvarMusicas() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(musicas));
    }

    function carregarListas() {
        try {
            listas = JSON.parse(localStorage.getItem(STORAGE_LISTAS_KEY) || '[]');
            if (!Array.isArray(listas)) listas = [];
        } catch (e) {
            listas = [];
        }
    }

    function salvarListas() {
        localStorage.setItem(STORAGE_LISTAS_KEY, JSON.stringify(listas));
    }

    function normalizarMusicas(lista) {
        return Array.isArray(lista) ? lista.map(function(musica) {
            musica.updatedAt = musica.updatedAt || new Date().toISOString();
            musica.transposicao = typeof musica.transposicao === 'number' ? musica.transposicao : 0;
            return musica;
        }) : [];
    }

    function exclusoesPendentes() {
        try {
            return JSON.parse(localStorage.getItem(CLOUD_DELETIONS_KEY) || '[]');
        } catch (e) {
            return [];
        }
    }

    function registrarExclusaoPendente(id) {
        var exclusoes = exclusoesPendentes();
        if (exclusoes.indexOf(id) === -1) {
            exclusoes.push(id);
            localStorage.setItem(CLOUD_DELETIONS_KEY, JSON.stringify(exclusoes));
        }
    }

    function adicionarMusicaExemplo() {
        const exemplo = {
            id: Date.now().toString(),
            titulo: 'Exemplo de Música',
            artista: 'Artista Desconhecido',
            tom: 'G',
            letra: '[G]Amou daquela vez\n[Em]As lágrimas que [B7]caíram\n[C]No rosto a [G] purificar\n[Am]As agruras de [Em]um existir\n\n',
            transposicao: 0
        };
        exemplo.updatedAt = new Date().toISOString();
        musicas.push(exemplo);
        salvarMusicas();
    }

    // ========================================
    // SINCRONIZAÇÃO NA NUVEM (Railway)
    // ========================================
    function apiUrl(caminho) {
        return caminho;
    }

    function nuvemAtiva() {
        return localStorage.getItem(CLOUD_ENABLED_KEY) === 'true';
    }

    function atualizarEstadoNuvem(mensagem) {
        var conectado = nuvemAtiva();
        elementos.formNuvem.style.display = conectado ? 'none' : 'block';
        elementos.acoesNuvem.style.display = conectado ? 'block' : 'none';
        elementos.statusNuvem.textContent = mensagem || (conectado ? 'Backup ativo. Suas músicas ficam no aparelho e na nuvem.' : 'Ative o backup para guardar e sincronizar suas músicas.');
        elementos.btnNuvem.textContent = conectado ? '☁️ Sincronizado' : '☁️ Nuvem';
    }

    function abrirNuvem() {
        atualizarEstadoNuvem();
        elementos.modalNuvem.style.display = 'block';
    }

    function fecharNuvem() {
        elementos.modalNuvem.style.display = 'none';
    }

    function requisicaoNuvem(caminho, opcoes) {
        opcoes = opcoes || {};
        opcoes.headers = opcoes.headers || {};
        opcoes.headers['Content-Type'] = 'application/json';
        return fetch(apiUrl(caminho), opcoes).then(function(resposta) {
            return resposta.json().catch(function() { return {}; }).then(function(dados) {
                if (!resposta.ok) throw new Error(dados.error || 'Não foi possível acessar a nuvem.');
                return dados;
            });
        });
    }

    function ativarNuvem() {
        localStorage.setItem(CLOUD_ENABLED_KEY, 'true');
        sincronizarNuvem('Backup ativado. Importando as músicas já existentes…');
    }

    function mesclarMusicasDaNuvem(remotas) {
        var porId = {};
        musicas.forEach(function(musica) { porId[musica.id] = musica; });
        remotas.forEach(function(remota) {
            var local = porId[remota.id];
            if (!local || new Date(remota.updatedAt).getTime() > new Date(local.updatedAt).getTime()) {
                porId[remota.id] = remota;
            }
        });
        musicas = Object.keys(porId).map(function(id) { return porId[id]; });
        salvarMusicas();
        renderizarLista();
    }

    function sincronizarNuvem(mensagemInicial) {
        if (!nuvemAtiva() || !navigator.onLine) return Promise.resolve();
        atualizarEstadoNuvem(mensagemInicial || 'Sincronizando músicas…');
        return requisicaoNuvem('/api/songs/sync', {
            method: 'POST',
            body: JSON.stringify({ songs: musicas, deletedIds: exclusoesPendentes() })
        }).then(function(dados) {
            localStorage.removeItem(CLOUD_DELETIONS_KEY);
            mesclarMusicasDaNuvem(dados.songs || []);
            atualizarEstadoNuvem('Sincronização concluída. ' + musicas.length + ' música(s) protegida(s).');
        }).catch(function(error) {
            atualizarEstadoNuvem('As músicas continuam salvas neste aparelho. A sincronização será tentada novamente quando houver internet.');
            console.log('Erro de sincronização:', error);
        });
    }

    function agendarSincronizacao() {
        if (nuvemAtiva()) sincronizarNuvem();
    }

    function sairDaNuvem() {
        localStorage.removeItem(CLOUD_ENABLED_KEY);
        atualizarEstadoNuvem();
    }

    // ========================================
    // NAVEGAÇÃO ENTRE TELAS
    // ========================================
    function mostrarTela(nomeTela) {
        Object.keys(telas).forEach(function(key) {
            telas[key].style.display = 'none';
        });
        telas[nomeTela].style.display = 'flex';
        
        if (nomeTela === 'lista') {
            pararAutoScroll();
            window.scrollTo(0, 0);
        }
    }

    // ========================================
    // LISTA DE MÚSICAS
    // ========================================
    function renderizarLista(filtro) {
        const textoBusca = normalizarBusca(filtro || elementos.busca.value);
        let musicasDaLista = musicas;
        const listaAtiva = listas.filter(function(lista) { return lista.id === listaFiltroAtiva; })[0];
        if (listaFiltroAtiva && listaAtiva) {
            musicasDaLista = musicas.filter(function(musica) {
                return listaAtiva.musicaIds.indexOf(musica.id) !== -1;
            });
        } else if (listaFiltroAtiva) {
            listaFiltroAtiva = null;
        }
        atualizarFiltroDeLista();
        const musicasFiltradas = musicasDaLista.filter(function(m) {
            return normalizarBusca(m.titulo).indexOf(textoBusca) !== -1 ||
                   normalizarBusca(m.artista).indexOf(textoBusca) !== -1 ||
                   normalizarBusca(m.tom).indexOf(textoBusca) !== -1;
        });
        
        elementos.listaMusicas.innerHTML = '';
        
        if (musicasFiltradas.length === 0) {
            elementos.mensagemVazia.style.display = 'block';
        } else {
            elementos.mensagemVazia.style.display = 'none';
            
            musicasFiltradas.forEach(function(musica) {
                const item = document.createElement('div');
                item.className = 'musica-item musica-item-principal';

                const infoDiv = document.createElement('div');
                infoDiv.className = 'musica-info-resumo';
                
                const tituloDiv = document.createElement('div');
                tituloDiv.className = 'musica-titulo';
                tituloDiv.textContent = musica.titulo;
                
                const artistaDiv = document.createElement('div');
                artistaDiv.className = 'musica-artista';
                artistaDiv.textContent = musica.artista;
                
                const botoesDiv = document.createElement('div');
                botoesDiv.className = 'musica-botoes';
                
                const btnEditar = document.createElement('button');
                btnEditar.className = 'btn btn-pequeno btn-editar';
                btnEditar.textContent = '✏️';
                btnEditar.title = 'Editar';
                btnEditar.addEventListener('click', function(e) {
                    e.stopPropagation();
                    editarMusica(musica);
                });
                
                const btnApagar = document.createElement('button');
                btnApagar.className = 'btn btn-pequeno btn-apagar';
                btnApagar.textContent = '🗑️';
                btnApagar.title = 'Apagar';
                btnApagar.addEventListener('click', function(e) {
                    e.stopPropagation();
                    apagarMusica(musica);
                });

                const btnAdicionarLista = document.createElement('button');
                btnAdicionarLista.className = 'btn btn-pequeno btn-adicionar-lista';
                btnAdicionarLista.textContent = '+ Lista';
                btnAdicionarLista.title = 'Adicionar a uma lista';
                btnAdicionarLista.addEventListener('click', function(e) {
                    e.stopPropagation();
                    abrirAdicionarEmLista(musica);
                });
                
                botoesDiv.appendChild(btnAdicionarLista);
                const acoesSecundarias = document.createElement('div');
                acoesSecundarias.className = 'acoes-secundarias-musica';
                acoesSecundarias.appendChild(btnEditar);
                acoesSecundarias.appendChild(btnApagar);
                botoesDiv.appendChild(acoesSecundarias);
                
                infoDiv.appendChild(tituloDiv);
                infoDiv.appendChild(artistaDiv);
                item.appendChild(infoDiv);
                item.appendChild(botoesDiv);
                
                item.addEventListener('click', function() {
                    abrirMusica(musica);
                });
                
                elementos.listaMusicas.appendChild(item);
            });
        }
    }

    function escapeHtml(texto) {
        const div = document.createElement('div');
        div.textContent = texto;
        return div.innerHTML;
    }

    // ========================================
    // VISUALIZADOR DE CIFRA
    // ========================================
    function abrirMusica(musica) {
        musicaAtual = musica;
        acordeSelecionado = null;
        atualizarControleAcorde();
        transposicaoAtual = typeof musica.transposicao === 'number' ? musica.transposicao : (transposicoesPorMusica[musica.id] || 0);
        window.scrollTo(0, 0);
        
        elementos.tituloMusica.textContent = musica.titulo;
        elementos.artistaMusica.textContent = musica.artista;
        elementos.displayTom.textContent = transporAcorde(musica.tom, transposicaoAtual);
        
        renderizarCifra(musica.letra, musica.tom);
        mostrarTela('cifra');
    }

    function transporAcorde(acordeOrigem, semitom) {
        if (!acordeOrigem || acordeOrigem.length === 0) return acordeOrigem;
        
        const match = acordeOrigem.match(/^([A-G]#?)(m?7?|dim?|sus?[0-9]?)?(.*)$/);
        if (!match) return acordeOrigem;
        
        let nota = match[1];
        let sufixo = (match[2] || '') + (match[3] || '');
        
        let indice = ESCALA_CROMATICA.indexOf(nota);
        if (indice === -1) return acordeOrigem;
        
        // Mantém a transposição circular: abaixo de C vem B e acima de B vem C.
        let novoIndice = ((indice + semitom) % 12 + 12) % 12;
        
        return ESCALA_CROMATICA[novoIndice] + sufixo;
    }

    function substituirAcordes(texto, semitom) {
        return texto.replace(/\[([^\]]+)\]/g, function(match, acorde) {
            const novoAcorde = transporAcorde(acorde, semitom);
            return '[' + novoAcorde + ']';
        });
    }

    // ========================================
    // PARSER DE CIFRA (chords above words)
    // ========================================
    function parsearCifra(texto, tomOriginal, aoClicarNoAcorde) {
        const linhas = texto.split('\n');
        const resultado = [];
        
        linhas.forEach(function(linha, indiceLinha) {
            const linhaHtml = document.createElement('div');
            linhaHtml.className = 'cifra-linha';
            
            // Separa acordes e texto mantendo espaços
            const partes = [];
            const regex = /\[([^\]]+)\]|([^\[]+)/g;
            let match;
            
            while ((match = regex.exec(linha)) !== null) {
                if (match[1]) {
                    partes.push({ tipo: 'acorde', valor: match[1] });
                } else if (match[2]) {
                    partes.push({ tipo: 'texto', valor: match[2] });
                }
            }
            
            // Se não houver partes, pula linha
            if (partes.length === 0) {
                resultado.push(linhaHtml);
                return;
            }
            
            // Junta acordes consecutivos com o texto seguinte em segmentos
            let i = 0;
            let indiceAcorde = 0;
            while (i < partes.length) {
                const parte = partes[i];
                
                if (parte.tipo === 'acorde') {
                    // Cria segmento com acorde acima
                    const segmento = document.createElement('span');
                    segmento.className = 'segmento';
                    
                    const acordeSpan = document.createElement('span');
                    acordeSpan.className = 'acorde';
                    acordeSpan.textContent = transporAcorde(parte.valor, transposicaoAtual);
                    if (aoClicarNoAcorde && ehAcordeEditavel(parte.valor)) {
                        const indiceDesteAcorde = indiceAcorde;
                        acordeSpan.className += ' acorde-editavel';
                        if (acordeSelecionado && acordeSelecionado.linha === indiceLinha && acordeSelecionado.indice === indiceDesteAcorde) {
                            acordeSpan.className += ' acorde-selecionado';
                        }
                        acordeSpan.title = 'Toque para ajustar este acorde';
                        acordeSpan.addEventListener('click', function(evento) {
                            evento.preventDefault();
                            evento.stopPropagation();
                            // Passa o acorde que está visível na tela, já transposto.
                            aoClicarNoAcorde(indiceLinha, indiceDesteAcorde, acordeSpan.textContent);
                        });
                    }
                    indiceAcorde++;
                    segmento.appendChild(acordeSpan);
                    
                    // Consome texto seguinte se existir
                    let textoFinal = '';
                    if (i + 1 < partes.length && partes[i + 1].tipo === 'texto') {
                        textoFinal = partes[i + 1].valor;
                        // Entre acordes de uma introdução há apenas espaços. A largura
                        // precisa acomodar o nome inteiro do acorde (ex.: A/C#).
                        if (/^\s+$/.test(textoFinal)) {
                            segmento.className += ' segmento-apenas-acorde';
                            segmento.style.minWidth = Math.max(textoFinal.length, acordeSpan.textContent.length + 1, 3) + 'ch';
                        }
                        i += 2;
                    } else {
                        textoFinal = '\u00A0'; // Non-breaking space
                        // Sem letra abaixo (ex.: introdução), o espaço precisa ter a
                        // largura do acorde; caso contrário os acordes se sobrepõem.
                        segmento.className += ' segmento-apenas-acorde';
                        segmento.style.minWidth = Math.max(acordeSpan.textContent.length + 1, 3) + 'ch';
                        i++;
                    }
                    
                    const textoSpan = document.createElement('span');
                    textoSpan.className = 'palavra';
                    textoSpan.textContent = textoFinal;
                    segmento.appendChild(textoSpan);
                    
                    linhaHtml.appendChild(segmento);
                } else {
                    // Texto sem acorde
                    const segmento = document.createElement('span');
                    segmento.className = 'segmento';
                    
                    const textoSpan = document.createElement('span');
                    textoSpan.className = 'palavra';
                    textoSpan.textContent = parte.valor;
                    segmento.appendChild(textoSpan);
                    
                    linhaHtml.appendChild(segmento);
                    i++;
                }
            }
            
            resultado.push(linhaHtml);
        });
        
        return resultado;
    }

    function ehAcordeEditavel(acorde) {
        return /^[A-G](?:#|b)?(?:maj|M|m|dim|aug|sus)?(?:[0-9]+)?(?:\([^)]*\))?(?:\/[A-G](?:#|b)?)?$/.test(acorde);
    }

    function normalizarBusca(texto) {
        texto = String(texto || '').toLowerCase();
        return texto.normalize ? texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : texto;
    }

    // ========================================
    // LISTAS LOCAIS
    // ========================================
    function atualizarFiltroDeLista() {
        const listaAtiva = listas.filter(function(lista) { return lista.id === listaFiltroAtiva; })[0];
        elementos.filtroListaAtivo.style.display = listaAtiva ? 'flex' : 'none';
        if (listaAtiva) elementos.nomeListaAtiva.textContent = 'Lista: ' + listaAtiva.nome;
    }

    function abrirListas() {
        renderizarListas();
        mostrarTela('listas');
    }

    function renderizarListas() {
        elementos.listaListas.innerHTML = '';
        elementos.mensagemListasVazia.style.display = listas.length ? 'none' : 'block';
        listas.forEach(function(lista) {
            const item = document.createElement('div');
            item.className = 'musica-item lista-item';
            const nome = document.createElement('div');
            nome.className = 'musica-titulo';
            nome.textContent = lista.nome;
            const quantidade = document.createElement('div');
            quantidade.className = 'musica-artista';
            quantidade.textContent = lista.musicaIds.length + ' música(s)';
            const botoes = document.createElement('div');
            botoes.className = 'musica-botoes';

            const editar = document.createElement('button');
            editar.className = 'btn btn-pequeno btn-editar';
            editar.textContent = '✏️';
            editar.addEventListener('click', function(evento) {
                evento.stopPropagation();
                editarLista(lista);
            });
            const apagar = document.createElement('button');
            apagar.className = 'btn btn-pequeno btn-apagar';
            apagar.textContent = '🗑️';
            apagar.addEventListener('click', function(evento) {
                evento.stopPropagation();
                apagarLista(lista);
            });
            botoes.appendChild(editar);
            botoes.appendChild(apagar);
            item.appendChild(nome);
            item.appendChild(quantidade);
            item.appendChild(botoes);
            item.addEventListener('click', function() { filtrarPorLista(lista); });
            elementos.listaListas.appendChild(item);
        });
    }

    function criarLista() {
        const nome = prompt('Nome da nova lista:');
        if (!nome || !nome.trim()) return;
        listas.push({ id: Date.now().toString(), nome: nome.trim(), musicaIds: [] });
        salvarListas();
        renderizarListas();
    }

    function editarLista(lista) {
        const nome = prompt('Nome da lista:', lista.nome);
        if (!nome || !nome.trim()) return;
        lista.nome = nome.trim();
        salvarListas();
        renderizarListas();
        renderizarLista();
    }

    function apagarLista(lista) {
        if (!confirm('Apagar a lista "' + lista.nome + '"? As músicas não serão apagadas.')) return;
        listas = listas.filter(function(item) { return item.id !== lista.id; });
        if (listaFiltroAtiva === lista.id) listaFiltroAtiva = null;
        salvarListas();
        renderizarListas();
        renderizarLista();
    }

    function filtrarPorLista(lista) {
        listaFiltroAtiva = lista.id;
        elementos.busca.value = '';
        mostrarTela('lista');
        renderizarLista();
    }

    function abrirAdicionarEmLista(musica) {
        if (!listas.length) {
            alert('Crie uma lista primeiro.');
            abrirListas();
            return;
        }
        musicaParaAdicionarNaLista = musica;
        elementos.musicaParaLista.textContent = musica.titulo + ' — ' + musica.artista;
        elementos.opcoesAdicionarLista.innerHTML = '';
        listas.forEach(function(lista) {
            const botao = document.createElement('button');
            botao.className = 'btn btn-secundario btn-grande';
            botao.textContent = lista.nome + (lista.musicaIds.indexOf(musica.id) !== -1 ? ' ✓' : '');
            botao.addEventListener('click', function() { adicionarMusicaALista(lista); });
            elementos.opcoesAdicionarLista.appendChild(botao);
        });
        elementos.modalAdicionarLista.style.display = 'block';
    }

    function adicionarMusicaALista(lista) {
        if (!musicaParaAdicionarNaLista) return;
        const indiceMusica = lista.musicaIds.indexOf(musicaParaAdicionarNaLista.id);
        if (indiceMusica === -1) {
            lista.musicaIds.push(musicaParaAdicionarNaLista.id);
        } else {
            lista.musicaIds.splice(indiceMusica, 1);
        }
        salvarListas();
        elementos.modalAdicionarLista.style.display = 'none';
        musicaParaAdicionarNaLista = null;
    }

    function fecharAdicionarEmLista() {
        elementos.modalAdicionarLista.style.display = 'none';
        musicaParaAdicionarNaLista = null;
    }

    function limparFiltroDeLista() {
        listaFiltroAtiva = null;
        renderizarLista();
    }

    function trocarAcordeNaLeitura(indiceLinha, indiceAcorde, acordeVisivelAtual) {
        if (!musicaAtual) return;
        const novoAcorde = prompt('Novo acorde:', acordeVisivelAtual);
        if (novoAcorde === null) return;
        const acordeVisivel = novoAcorde.trim();
        if (!ehAcordeEditavel(acordeVisivel)) {
            alert('Acorde inválido. Exemplo: G, Am, F#7, Bb ou D/F#.');
            return;
        }

        // A cifra é guardada no tom-base. Convertemos o que foi digitado de volta
        // ao tom-base para que o valor mostrado permaneça exatamente o digitado.
        const acordeBase = transporAcorde(acordeVisivel, -transposicaoAtual);

        const linhas = musicaAtual.letra.split('\n');
        let contador = 0;
        linhas[indiceLinha] = linhas[indiceLinha].replace(/\[([^\]]+)\]/g, function(trecho, acorde) {
            const atual = contador;
            contador++;
            return atual === indiceAcorde ? '[' + acordeBase + ']' : trecho;
        });
        musicaAtual.letra = linhas.join('\n');
        if (acordeSelecionado && acordeSelecionado.linha === indiceLinha && acordeSelecionado.indice === indiceAcorde) {
            acordeSelecionado.acorde = acordeVisivel;
        }
        musicaAtual.updatedAt = new Date().toISOString();
        salvarMusicas();
        agendarSincronizacao();
        renderizarCifra(musicaAtual.letra, musicaAtual.tom);
    }

    function atualizarControleAcorde() {
        const ativo = !!acordeSelecionado;
        elementos.controlePosicaoAcorde.style.display = ativo ? 'flex' : 'none';
        if (ativo) {
            elementos.btnEditarAcorde.textContent = acordeSelecionado.acorde;
        }
    }

    function selecionarAcordeNaLeitura(indiceLinha, indiceAcorde, acordeAtual) {
        acordeSelecionado = { linha: indiceLinha, indice: indiceAcorde, acorde: acordeAtual };
        atualizarControleAcorde();
        renderizarCifra(musicaAtual.letra, musicaAtual.tom);
    }

    function localizarAcordeSelecionado() {
        if (!musicaAtual || !acordeSelecionado) return null;
        const linha = musicaAtual.letra.split('\n')[acordeSelecionado.linha];
        let contador = 0;
        let encontrado = null;
        linha.replace(/\[([^\]]+)\]/g, function(trecho, acorde, posicao) {
            if (contador === acordeSelecionado.indice) {
                encontrado = { inicio: posicao, fim: posicao + trecho.length, texto: trecho };
            }
            contador++;
            return trecho;
        });
        return encontrado;
    }

    function salvarAjusteDeAcorde() {
        musicaAtual.updatedAt = new Date().toISOString();
        salvarMusicas();
        agendarSincronizacao();
        atualizarControleAcorde();
        renderizarCifra(musicaAtual.letra, musicaAtual.tom);
    }

    function moverAcordeSelecionado(direcao) {
        const alvo = localizarAcordeSelecionado();
        if (!alvo) return;
        const linhas = musicaAtual.letra.split('\n');
        const linha = linhas[acordeSelecionado.linha];
        let novaPosicao;

        if (direcao < 0) {
            if (alvo.inicio === 0 || linha.charAt(alvo.inicio - 1) === ']') return;
            novaPosicao = alvo.inicio - 1;
        } else {
            if (alvo.fim >= linha.length || linha.charAt(alvo.fim) === '[') return;
            novaPosicao = alvo.inicio + 1;
        }

        const semAcorde = linha.substring(0, alvo.inicio) + linha.substring(alvo.fim);
        linhas[acordeSelecionado.linha] = semAcorde.substring(0, novaPosicao) + alvo.texto + semAcorde.substring(novaPosicao);
        musicaAtual.letra = linhas.join('\n');
        salvarAjusteDeAcorde();
    }

    function editarAcordeSelecionado() {
        if (!acordeSelecionado) return;
        trocarAcordeNaLeitura(acordeSelecionado.linha, acordeSelecionado.indice, acordeSelecionado.acorde);
    }

    function apagarAcordeSelecionado() {
        const alvo = localizarAcordeSelecionado();
        if (!alvo || !confirm('Apagar o acorde ' + acordeSelecionado.acorde + '?')) return;
        const linhas = musicaAtual.letra.split('\n');
        const linha = linhas[acordeSelecionado.linha];
        linhas[acordeSelecionado.linha] = linha.substring(0, alvo.inicio) + linha.substring(alvo.fim);
        musicaAtual.letra = linhas.join('\n');
        acordeSelecionado = null;
        salvarAjusteDeAcorde();
    }

    function renderizarCifra(texto, tomOriginal) {
        elementos.conteudoCifra.innerHTML = '';
        const linhas = parsearCifra(texto || '', tomOriginal, selecionarAcordeNaLeitura);
        linhas.forEach(function(linha) {
            elementos.conteudoCifra.appendChild(linha);
        });
    }

    // ========================================
    // CONTROLES DE TAMANHO DE FONTE
    // ========================================
    function aumentarFonte() {
        if (tamanhoFonte < 36) {
            tamanhoFonte += 2;
            elementos.conteudoCifra.style.fontSize = tamanhoFonte + 'px';
            salvarConfiguracoes();
        }
    }

    function diminuirFonte() {
        if (tamanhoFonte > 14) {
            tamanhoFonte -= 2;
            elementos.conteudoCifra.style.fontSize = tamanhoFonte + 'px';
            salvarConfiguracoes();
        }
    }

    // ========================================
    // TRANSPOSIÇÃO
    // ========================================
    function transporMais() {
        if (!musicaAtual) return;
        
        transposicaoAtual++;
        transposicoesPorMusica[musicaAtual.id] = transposicaoAtual;
        musicaAtual.transposicao = transposicaoAtual;
        musicaAtual.updatedAt = new Date().toISOString();
        salvarMusicas();
        salvarConfiguracoes();
        agendarSincronizacao();
        const novoTom = transporAcorde(musicaAtual.tom, transposicaoAtual);
        elementos.displayTom.textContent = novoTom;
        
        renderizarCifra(musicaAtual.letra, musicaAtual.tom);
    }

    function transporMenos() {
        if (!musicaAtual) return;
        
        transposicaoAtual--;
        transposicoesPorMusica[musicaAtual.id] = transposicaoAtual;
        musicaAtual.transposicao = transposicaoAtual;
        musicaAtual.updatedAt = new Date().toISOString();
        salvarMusicas();
        salvarConfiguracoes();
        agendarSincronizacao();
        const novoTom = transporAcorde(musicaAtual.tom, transposicaoAtual);
        elementos.displayTom.textContent = novoTom;
        
        renderizarCifra(musicaAtual.letra, musicaAtual.tom);
    }

    // ========================================
    // AUTO-SCROLL
    // ========================================
    function toggleAutoScroll() {
        if (autoScrollAtivo) {
            pararAutoScroll();
        } else {
            iniciarAutoScroll();
        }
    }

    function iniciarAutoScroll() {
        if (autoScrollAtivo) return;
        
        autoScrollAtivo = true;
        elementos.btnAutoScroll.classList.add('ativo');
        elementos.btnAutoScroll.textContent = '⏸';
        
        velocidadeScroll = parseInt(elementos.velocidade.value, 10);
        const intervaloMs = Math.max(10, 500 - (velocidadeScroll * 4.5));
        
        autoScrollInterval = setInterval(function() {
            window.scrollBy(0, 1);
        }, intervaloMs);
    }

    function pararAutoScroll() {
        if (autoScrollInterval) {
            clearInterval(autoScrollInterval);
            autoScrollInterval = null;
        }
        autoScrollAtivo = false;
        elementos.btnAutoScroll.classList.remove('ativo');
        elementos.btnAutoScroll.textContent = '▶';
    }

    // ========================================
    // EDITOR DE CIFRAS
    // ========================================
    function abrirEditor(musica) {
        if (musica) {
            elementos.inputTitulo.value = musica.titulo;
            elementos.inputArtista.value = musica.artista;
            elementos.inputTom.value = musica.tom;
            elementos.inputLetra.value = musica.letra;
        } else {
            elementos.inputTitulo.value = '';
            elementos.inputArtista.value = '';
            elementos.inputTom.value = '';
            elementos.inputLetra.value = '';
        }
        atualizarPreview();
        mostrarTela('editor');
    }

    function atualizarPreview() {
        const letra = elementos.inputLetra.value;
        const tom = elementos.inputTom.value || 'C';
        renderizarPreview(letra, tom);
    }

    function importarDoCifraClub() {
        const url = elementos.inputLinkCifraClub.value.trim();
        if (!url) {
            alert('Cole o link da cifra do Cifra Club.');
            return;
        }
        elementos.btnImportarCifraClub.disabled = true;
        elementos.btnImportarCifraClub.textContent = 'Importando…';
        fetch('/api/import/cifraclub', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: url })
        }).then(function(resposta) {
            return resposta.json().then(function(dados) {
                if (!resposta.ok) throw new Error(dados.error || 'Não foi possível importar a cifra.');
                return dados;
            });
        }).then(function(dados) {
            elementos.inputTitulo.value = dados.titulo || elementos.inputTitulo.value;
            elementos.inputArtista.value = dados.artista || elementos.inputArtista.value;
            elementos.inputLetra.value = window.converterCifra ? window.converterCifra(dados.letra) : dados.letra;
            elementos.inputLinkCifraClub.value = '';
            atualizarPreview();
        }).catch(function(error) {
            alert(error.message);
        }).then(function() {
            elementos.btnImportarCifraClub.disabled = false;
            elementos.btnImportarCifraClub.textContent = 'Importar cifra pelo link';
        });
    }

    function renderizarPreview(texto, tom) {
        elementos.previewCifra.innerHTML = '';
        const linhas = parsearCifra(texto || '', tom);
        linhas.forEach(function(linha) {
            elementos.previewCifra.appendChild(linha);
        });
    }

    function salvarMusica() {
        const titulo = elementos.inputTitulo.value.trim();
        const artista = elementos.inputArtista.value.trim();
        const tom = elementos.inputTom.value.trim();
        const letra = elementos.inputLetra.value;
        
        if (!titulo || !artista || !tom || !letra) {
            alert('Preencha todos os campos!');
            return;
        }
        
        if (musicaAtual && elementos.btnSalvar.dataset.editando === 'true') {
            const index = musicas.findIndex(function(m) { return m.id === musicaAtual.id; });
            if (index !== -1) {
                musicas[index] = {
                    id: musicaAtual.id,
                    titulo: titulo,
                    artista: artista,
                    tom: tom,
                    letra: letra,
                    transposicao: musicaAtual.transposicao || 0,
                    updatedAt: new Date().toISOString()
                };
            }
        } else {
            const novaMusica = {
                id: Date.now().toString(),
                titulo: titulo,
                artista: artista,
                tom: tom,
                letra: letra,
                transposicao: 0,
                updatedAt: new Date().toISOString()
            };
            musicas.push(novaMusica);
        }
        
        salvarMusicas();
        agendarSincronizacao();
        alert('Música salva com sucesso!');
        limparEditor();
        mostrarTela('lista');
        renderizarLista();
    }

    function editarMusica(musica) {
        musicaAtual = musica;
        transposicaoAtual = 0;
        
        elementos.inputTitulo.value = musica.titulo;
        elementos.inputArtista.value = musica.artista;
        elementos.inputTom.value = musica.tom;
        elementos.inputLetra.value = musica.letra;
        elementos.btnSalvar.dataset.editando = 'true';
        elementos.btnApagarEditor.style.display = 'inline-block';
        
        atualizarPreview();
        mostrarTela('editor');
    }

    function apagarMusica(musica) {
        if (confirm('Tem certeza que deseja apagar a música "' + musica.titulo + '"?\nEsta ação não pode ser desfeita.')) {
            const index = musicas.findIndex(function(m) { return m.id === musica.id; });
            if (index !== -1) {
                musicas.splice(index, 1);
                listas.forEach(function(lista) {
                    lista.musicaIds = lista.musicaIds.filter(function(id) { return id !== musica.id; });
                });
                salvarMusicas();
                salvarListas();
                registrarExclusaoPendente(musica.id);
                agendarSincronizacao();
                renderizarLista();
                alert('Música apagada com sucesso!');
            }
        }
    }

    function limparEditor() {
        elementos.inputTitulo.value = '';
        elementos.inputArtista.value = '';
        elementos.inputTom.value = '';
        elementos.inputLetra.value = '';
        elementos.btnSalvar.dataset.editando = 'false';
        elementos.btnApagarEditor.style.display = 'none';
        musicaAtual = null;
        elementos.previewCifra.innerHTML = '';
    }

    function exportarJSON() {
        const dados = JSON.stringify(musicas, null, 2);
        const blob = new Blob([dados], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = 'mycifras_backup_' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    function importarJSON(evento) {
        const arquivo = evento.target.files[0];
        if (!arquivo) return;
        
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const dados = JSON.parse(e.target.result);
                if (Array.isArray(dados)) {
                    musicas = normalizarMusicas(dados);
                    salvarMusicas();
                    renderizarLista();
                    agendarSincronizacao();
                    alert('Importado com sucesso! ' + dados.length + ' música(s).');
                } else {
                    alert('Arquivo inválido. Deve ser um array de músicas.');
                }
            } catch (error) {
                alert('Erro ao importar arquivo: ' + error.message);
            }
        };
        reader.readAsText(arquivo);
        elementos.fileImportar.value = '';
    }

    // ========================================
    // PWA - SERVICE WORKER
    // ========================================
    function registrarServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('service-worker.js')
                .then(function(registro) {
                    console.log('Service Worker registrado:', registro.scope);
                })
                .catch(function(erro) {
                    console.log('Erro ao registrar Service Worker:', erro);
                });
        }
    }

    // ========================================
    // CONFIGURAÇÃO DE EVENTOS
    // ========================================
    function configurarEventos() {
        elementos.btnListas.addEventListener('click', abrirListas);
        elementos.btnVoltarListas.addEventListener('click', function() { mostrarTela('lista'); });
        elementos.btnNovaLista.addEventListener('click', criarLista);
        elementos.btnLimparLista.addEventListener('click', limparFiltroDeLista);
        elementos.btnFecharAdicionarLista.addEventListener('click', fecharAdicionarEmLista);
        elementos.btnNuvem.addEventListener('click', abrirNuvem);
        elementos.btnFecharNuvem.addEventListener('click', fecharNuvem);
        elementos.btnConectarNuvem.addEventListener('click', ativarNuvem);
        elementos.btnSincronizar.addEventListener('click', function() { sincronizarNuvem(); });
        elementos.btnSairNuvem.addEventListener('click', sairDaNuvem);
        window.addEventListener('online', function() { sincronizarNuvem(); });
        elementos.btnEditor.addEventListener('click', function() {
            abrirEditor();
        });
        
        elementos.btnVoltar.addEventListener('click', function() {
            pararAutoScroll();
            mostrarTela('lista');
        });
        
        elementos.btnLista.addEventListener('click', function() {
            mostrarTela('lista');
        });
        
        elementos.busca.addEventListener('input', function() {
            renderizarLista();
        });
        elementos.btnLimparBusca.addEventListener('click', function() {
            elementos.busca.value = '';
            elementos.busca.focus();
            renderizarLista();
        });
        
        elementos.btnFonteMenor.addEventListener('click', diminuirFonte);
        elementos.btnFonteMaior.addEventListener('click', aumentarFonte);
        
        elementos.btnTransporMenor.addEventListener('click', transporMenos);
        elementos.btnTransporMaior.addEventListener('click', transporMais);
        
        elementos.btnAutoScroll.addEventListener('click', toggleAutoScroll);
        elementos.btnAcordeEsquerda.addEventListener('click', function() { moverAcordeSelecionado(-1); });
        elementos.btnAcordeDireita.addEventListener('click', function() { moverAcordeSelecionado(1); });
        elementos.btnEditarAcorde.addEventListener('click', editarAcordeSelecionado);
        elementos.btnApagarAcorde.addEventListener('click', apagarAcordeSelecionado);
        elementos.velocidade.addEventListener('input', function() {
            velocidadeScroll = parseInt(elementos.velocidade.value, 10);
            salvarConfiguracoes();
            if (autoScrollAtivo) {
                pararAutoScroll();
                iniciarAutoScroll();
            }
        });
        
        elementos.btnSalvar.addEventListener('click', salvarMusica);
        elementos.inputLetra.addEventListener('input', atualizarPreview);
        elementos.btnImportarCifraClub.addEventListener('click', importarDoCifraClub);
        elementos.btnExportar.addEventListener('click', exportarJSON);
        elementos.btnImportar.addEventListener('click', function() {
            elementos.fileImportar.click();
        });
        elementos.fileImportar.addEventListener('change', importarJSON);
        
        if (elementos.btnApagarEditor) {
            elementos.btnApagarEditor.addEventListener('click', function() {
                if (musicaAtual && confirm('Tem certeza que deseja apagar a música "' + musicaAtual.titulo + '"?\nEsta ação não pode ser desfeita.')) {
                    apagarMusica(musicaAtual);
                    limparEditor();
                    mostrarTela('lista');
                }
            });
        }
    }

    // ========================================
    // INICIAR APLICAÇÃO
    // ========================================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', inicializar);
    } else {
        inicializar();
    }

})();
