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
    
    // Estado da aplicação
    let musicas = [];
    let musicaAtual = null;
    let transposicaoAtual = 0;
    let tamanhoFonte = 24;
    let autoScrollAtivo = false;
    let autoScrollInterval = null;
    let velocidadeScroll = 50;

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
        cifra: document.getElementById('tela-cifra'),
        editor: document.getElementById('tela-editor')
    };

    const elementos = {
        // Lista
        btnEditor: document.getElementById('btn-editor'),
        busca: document.getElementById('busca'),
        listaMusicas: document.getElementById('lista-musicas'),
        mensagemVazia: document.getElementById('mensagem-vazia'),
        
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
        
        // Editor
        btnLista: document.getElementById('btn-lista'),
        btnSalvar: document.getElementById('btn-salvar'),
        btnApagarEditor: document.getElementById('btn-apagar-editor'),
        inputTitulo: document.getElementById('input-titulo'),
        inputArtista: document.getElementById('input-artista'),
        inputTom: document.getElementById('input-tom'),
        inputLetra: document.getElementById('input-letra'),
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
        carregarConfiguracoes();
        configurarEventos();
        registrarServiceWorker();
        
        if (musicas.length === 0) {
            adicionarMusicaExemplo();
        }
        
        renderizarLista();
    }

    function carregarConfiguracoes() {
        const config = localStorage.getItem(STORAGE_SETTINGS_KEY);
        if (config) {
            try {
                const dados = JSON.parse(config);
                tamanhoFonte = dados.tamanhoFonte || 24;
                velocidadeScroll = dados.velocidadeScroll || 50;
                transposicaoAtual = 0;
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
            velocidadeScroll: velocidadeScroll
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
                musicas = JSON.parse(dados);
            } catch (e) {
                musicas = [];
            }
        }
    }

    function salvarMusicas() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(musicas));
    }

    function adicionarMusicaExemplo() {
        const exemplo = {
            id: Date.now().toString(),
            titulo: 'Exemplo de Música',
            artista: 'Artista Desconhecido',
            tom: 'G',
            letra: '[G]Amou daquela vez\n[Em]As lágrimas que [B7]caíram\n[C]No rosto a [G] purificar\n[Am]As agruras de [Em]um existir\n\n'
        };
        musicas.push(exemplo);
        salvarMusicas();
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
        const textoBusca = (filtro || elementos.busca.value).toLowerCase();
        const musicasFiltradas = musicas.filter(function(m) {
            return m.titulo.toLowerCase().indexOf(textoBusca) !== -1 ||
                   m.artista.toLowerCase().indexOf(textoBusca) !== -1;
        });
        
        elementos.listaMusicas.innerHTML = '';
        
        if (musicasFiltradas.length === 0) {
            elementos.mensagemVazia.style.display = 'block';
        } else {
            elementos.mensagemVazia.style.display = 'none';
            
            musicasFiltradas.forEach(function(musica) {
                const item = document.createElement('div');
                item.className = 'musica-item';
                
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
                
                botoesDiv.appendChild(btnEditar);
                botoesDiv.appendChild(btnApagar);
                
                item.appendChild(tituloDiv);
                item.appendChild(artistaDiv);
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
        transposicaoAtual = 0;
        window.scrollTo(0, 0);
        
        elementos.tituloMusica.textContent = musica.titulo;
        elementos.artistaMusica.textContent = musica.artista;
        elementos.displayTom.textContent = musica.tom;
        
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
        
        let novoIndice = indice + semitom;
        if (novoIndice < 0 || novoIndice >= ESCALA_CROMATICA.length) {
            return acordeOrigem;
        }
        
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
    function parsearCifra(texto, tomOriginal) {
        const linhas = texto.split('\n');
        const resultado = [];
        
        linhas.forEach(function(linha) {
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
            while (i < partes.length) {
                const parte = partes[i];
                
                if (parte.tipo === 'acorde') {
                    // Cria segmento com acorde acima
                    const segmento = document.createElement('span');
                    segmento.className = 'segmento';
                    
                    const acordeSpan = document.createElement('span');
                    acordeSpan.className = 'acorde';
                    acordeSpan.textContent = transporAcorde(parte.valor, transposicaoAtual);
                    segmento.appendChild(acordeSpan);
                    
                    // Consome texto seguinte se existir
                    let textoFinal = '';
                    if (i + 1 < partes.length && partes[i + 1].tipo === 'texto') {
                        textoFinal = partes[i + 1].valor;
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

    function renderizarCifra(texto, tomOriginal) {
        elementos.conteudoCifra.innerHTML = '';
        const linhas = parsearCifra(texto || '', tomOriginal);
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
        const novoTom = transporAcorde(musicaAtual.tom, transposicaoAtual);
        elementos.displayTom.textContent = novoTom;
        
        renderizarCifra(musicaAtual.letra, musicaAtual.tom);
    }

    function transporMenos() {
        if (!musicaAtual || transposicaoAtual === 0) return;
        
        transposicaoAtual--;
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
                    letra: letra
                };
            }
        } else {
            const novaMusica = {
                id: Date.now().toString(),
                titulo: titulo,
                artista: artista,
                tom: tom,
                letra: letra
            };
            musicas.push(novaMusica);
        }
        
        salvarMusicas();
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
                salvarMusicas();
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
                    musicas = dados;
                    salvarMusicas();
                    renderizarLista();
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
        
        elementos.btnFonteMenor.addEventListener('click', diminuirFonte);
        elementos.btnFonteMaior.addEventListener('click', aumentarFonte);
        
        elementos.btnTransporMenor.addEventListener('click', transporMenos);
        elementos.btnTransporMaior.addEventListener('click', transporMais);
        
        elementos.btnAutoScroll.addEventListener('click', toggleAutoScroll);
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
