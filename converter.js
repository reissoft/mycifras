// ========================================
// Conversor de cifras copiadas para o MyCifras
// Funciona inteiramente no aparelho (inclusive offline).
// ========================================

(function() {
    'use strict';

    // Aceita acordes comuns, baixos invertidos e extensões, como G4, A7(9), Cm/Eb e F#7M.
    var PADRAO_ACORDE = /^[A-G](?:#|b)?(?:maj|M|m|dim|aug|sus)?(?:[0-9]+)?(?:\([^)]*\))?(?:\/[A-G](?:#|b)?)?$/;

    function limparTokenAcorde(token) {
        // Alguns sites deixam uma barra invertida ao final ao copiar a cifra.
        return token.replace(/\\+$/g, '');
    }

    function ehAcorde(token) {
        return PADRAO_ACORDE.test(limparTokenAcorde(token));
    }

    function ehTablatura(linha) {
        var trim = linha.trim();
        return /^[eBGDAE]\s*\|/i.test(trim) || /^\|[-0-9~\/\\b\s]+$/i.test(trim);
    }

    function ehSecao(linha) {
        return /^\[[^\]]{1,48}\]$/.test(linha.trim());
    }

    function extrairAcordes(linha) {
        var acordes = [];
        var regex = /\S+/g;
        var match;

        while ((match = regex.exec(linha)) !== null) {
            var acorde = limparTokenAcorde(match[0]);
            if (!ehAcorde(acorde)) return null;
            acordes.push({ acorde: acorde, posicao: match.index });
        }
        return acordes.length ? acordes : null;
    }

    function marcarAcordesNaLetra(acordes, letra) {
        var resultado = '';
        var ultimaPosicao = 0;
        // Espaços no início da linha de acordes são frequentes em textos copiados.
        // A posição do primeiro acorde é a referência da letra, não uma indentação real.
        var inicioDosAcordes = acordes[0].posicao;
        var ultimaPosicaoAcorde = acordes[acordes.length - 1].posicao - inicioDosAcordes;
        var tamanhoLetra = letra.length;

        // Acordes no final podem estar depois da última letra ("De Ti  D A7").
        // Completa a linha com espaços para que cada um mantenha sua própria posição.
        if (ultimaPosicaoAcorde > tamanhoLetra) {
            letra += new Array(ultimaPosicaoAcorde - tamanhoLetra + 1).join(' ');
            tamanhoLetra = letra.length;
        }

        acordes.forEach(function(item) {
            var posicao = item.posicao - inicioDosAcordes;
            if (posicao < ultimaPosicao) posicao = ultimaPosicao;
            resultado += letra.substring(ultimaPosicao, posicao);
            resultado += '[' + item.acorde + ']';
            ultimaPosicao = posicao;
        });
        return resultado + letra.substring(ultimaPosicao);
    }

    function converterCifra(textoOriginal) {
        if (!textoOriginal || !textoOriginal.trim()) return '';

        var linhas = textoOriginal.replace(/\r\n?/g, '\n').split('\n');
        var resultado = [];
        var i = 0;

        while (i < linhas.length) {
            var linha = linhas[i];
            var trim = linha.trim();

            // A lista de desenhos/digitações de acordes não pertence à letra da música.
            if (/^-+\s*acordes\s*-+$/i.test(trim)) break;

            // Marcadores de bloco de código são comuns ao copiar mensagens e não fazem parte da cifra.
            if (/^```/.test(trim) || ehTablatura(linha)) {
                i++;
                continue;
            }
            if (!trim) {
                resultado.push('');
                i++;
                continue;
            }
            if (ehSecao(linha)) {
                resultado.push(trim);
                i++;
                continue;
            }

            // Permite uma seção seguida de acordes na mesma linha: "[Intro] G G4".
            var secaoNaLinha = linha.match(/^\s*(\[[^\]]{1,48}\])\s+(.+)$/);
            var acordesDaSecao = secaoNaLinha ? extrairAcordes(secaoNaLinha[2]) : null;
            if (secaoNaLinha && acordesDaSecao) {
                resultado.push(secaoNaLinha[1]);
                resultado.push(marcarAcordesNaLetra(acordesDaSecao, ''));
                i++;
                continue;
            }

            var acordes = extrairAcordes(linha);
            if (acordes) {
                var proximaLinha = linhas[i + 1];
                if (typeof proximaLinha !== 'undefined' && proximaLinha.trim() &&
                    !ehSecao(proximaLinha) && !ehTablatura(proximaLinha) &&
                    !/^```/.test(proximaLinha.trim()) && !extrairAcordes(proximaLinha)) {
                    resultado.push(marcarAcordesNaLetra(acordes, proximaLinha));
                    i += 2;
                    continue;
                }

                // Linha de acordes sem letra abaixo (por exemplo, uma introdução).
                resultado.push(marcarAcordesNaLetra(acordes, ''));
                i++;
                continue;
            }

            resultado.push(linha);
            i++;
        }

        return resultado.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    }

    function dispararAtualizacao(textarea) {
        var evento;
        if (typeof Event === 'function') {
            evento = new Event('input', { bubbles: true });
        } else {
            evento = document.createEvent('Event');
            evento.initEvent('input', true, false);
        }
        textarea.dispatchEvent(evento);
    }

    function preencherMetadadosDoTexto(texto) {
        var linhas = texto.replace(/\r\n?/g, '\n').split('\n');
        var primeiraLinha = linhas[0] ? linhas[0].trim() : '';
        var identificacao = primeiraLinha.match(/^(.+?)\s+-\s+(.+)$/);
        var titulo = document.getElementById('input-titulo');
        var artista = document.getElementById('input-artista');
        var tom = document.getElementById('input-tom');

        if (identificacao) {
            if (!artista.value.trim()) artista.value = identificacao[1].trim();
            if (!titulo.value.trim()) titulo.value = identificacao[2].trim();
            linhas.shift();
        }

        // Usa o primeiro acorde encontrado como sugestão de tom, apenas quando o campo está vazio.
        if (!tom.value.trim()) {
            var indice;
            for (indice = 0; indice < linhas.length; indice++) {
                var acordes = extrairAcordes(linhas[indice].replace(/^\s*\[[^\]]+\]\s+/, ''));
                if (acordes && acordes.length) {
                    tom.value = acordes[0].acorde.replace(/(?:m|dim|aug|sus|maj|M|[0-9]|\(|\/).*$/, '');
                    break;
                }
            }
        }
        return linhas.join('\n');
    }

    function converterTextoDoEditor(textarea) {
        var textoOriginal = textarea.value;
        var textoPreparado = preencherMetadadosDoTexto(textoOriginal);
        var textoConvertido = converterCifra(textoPreparado);

        if (textoConvertido !== textoOriginal) {
            textarea.value = textoConvertido;
            dispararAtualizacao(textarea);
        }
    }

    function inicializarConversor() {
        var textarea = document.getElementById('input-letra');
        if (!textarea) return;

        var botao = document.createElement('button');
        botao.type = 'button';
        botao.id = 'btn-converter';
        botao.className = 'btn btn-secundario btn-grande';
        botao.textContent = 'Converter texto colado';
        botao.addEventListener('click', function() {
            if (!textarea.value.trim()) {
                alert('Cole o texto da cifra no campo de letra primeiro!');
                return;
            }
            converterTextoDoEditor(textarea);
            alert('Conversão concluída. Confira o preview antes de salvar.');
        });

        // O caso mais comum é colar uma cifra de um site. Converte ao terminar a colagem,
        // para que o preview nunca mostre uma linha de acordes separada da letra.
        textarea.addEventListener('paste', function() {
            window.setTimeout(function() {
                converterTextoDoEditor(textarea);
            }, 0);
        });

        var acoes = document.querySelector('.acoes-editor');
        if (acoes) acoes.appendChild(botao);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', inicializarConversor);
    } else {
        inicializarConversor();
    }

    window.converterCifra = converterCifra;
})();
