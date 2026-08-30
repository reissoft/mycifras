# MyCifras - App de Cifras (PWA)

Aplicativo Progressive Web App para visualização e edição de cifras musicais.

## 🚀 Funcionalidades

### Tela Inicial (Visualizador)
- Lista de músicas com busca em tempo real
- Visualização de cifras com acordes destacados
- Controles de tamanho de fonte (A- / A+)
- Transposição de tom (− / +)
- Auto-scroll com controle de velocidade
- Interface otimizada para iPad

### Editor de Cifras
- Edição duplo-painel (input + preview em tempo real)
- Formatação de cifras com colchetes `[G]`, `[Am]`, `[B7]`
- Exportação/importação de Backup JSON
- Salvamento automático no localStorage

### PWA
- Instalação na tela inicial do iPad/iPhone
- Funcionamento offline total
- Cache automático de arquivos

## 📱 Instalação no iPad

1. **Hospede os arquivos** em um servidor HTTPS (ou use `python -m http.server` para teste local)

2. **Acesse pelo Safari** no iPad:
   - Abra o URL do app
   - Toque no botão de compartilhar `⬆️`
   - Selecione "Adicionar à Tela de Início"
   - O app aparecerá como ícone na home

3. **Para usar offline:**
   - Abra o app uma vez com internet
   - O service worker fará cache automático
   - Use normalmente sem conexão

## 🛠️ Estrutura de Arquivos

```
mycifras/
├── index.html          # Tela principal com todas as views
├── styles.css          # Estilos responsivos e dark theme
├── app.js              # Lógica principal (ES6)
├── manifest.json       # Configuração PWA
├── service-worker.js   # Cache para offline
└── icon-192.png        # Ícone do app (192x192px)
```

## 📝 Formato das Cifras

As cifras usam colchetes para marcar acordes:

```
[G]Amou daquela vez
[Em]As lágrimas que [B7]caíram
[C]No rosto a [G] purificar
[Am]As agruras de [Em]um existir
```

O parser automaticamente:
- Destaca acordes em azul
- Posiciona acima das palavras
- Aplica transposição quando solicitado

### Sufixos Suportados
- `m` = menor (`Am`)
- `7` = sétima (`G7`)
- `m7` = menor sétima (`Am7`)
- `dim` = diminuto (`Cdim`)
- `sus4`, `sus2` = suspenso (`Gsus4`)

## 🔧 Desenvolvimento

### Testar Localmente

```bash
# Sirva os arquivos via HTTP (obrigatório para PWA)
python3 -m http.server 8000
# ou
npx http-server .
```

Acesse: `http://localhost:8000`

### Adicionar Ícones

Crie ícones PNG nos tamanhos especificados no `manifest.json`:
- Mínimo: `icon-192.png` (192x192px)
- Recomendado: Todos os tamanhos listados

Use ferramentas como:
- [Favicon.io](https://favicon.io/)
- [Real Favicon Generator](https://realfavicongenerator.net/)

## 📤 Backup e Restauração

### Exportar
1. Abra o Editor (botão "✏️ Editor")
2. Clique em "📥 Exportar JSON"
3. Salve o arquivo `mycifras_backup_YYYY-MM-DD.json`

### Importar
1. Abra o Editor
2. Clique em "📤 Importar JSON"
3. Selecione o arquivo de backup

### Converter uma cifra copiada
1. No editor, cole a cifra no campo **Letra com Acordes**.
2. Clique em **Converter texto colado**.
3. Confira o preview e salve.

O conversor reconhece linhas de acordes acima da letra, seções como `[Refrão]`,
acordes com extensões/inversões e remove blocos de código e diagramas de acordes.
Quando a primeira linha estiver no formato `Artista - Título`, os campos são
preenchidos automaticamente. Tudo acontece localmente, sem internet.

## 🌐 Compatibilidade

- Safari 12+ (iOS 12+)
- Chrome 80+
- Firefox 75+
- Qualquer browser com suporte a ES6 e Service Worker

## ☁️ Backup no Railway

O projeto pode ser publicado diretamente no Railway e usa o plugin PostgreSQL
para guardar um único acervo de músicas. Não há login: quem tiver o endereço
da API poderá acessar e alterar o acervo.

1. Envie este projeto para um repositório Git e crie um serviço no Railway a partir dele.
2. Adicione o plugin **PostgreSQL** ao mesmo projeto; o Railway fornecerá `DATABASE_URL`.
3. Gere um domínio público para o serviço.
4. Abra o app nesse domínio e escolha **☁️ Nuvem → Ativar backup e importar músicas**.

Na primeira sincronização, as músicas que já estavam no aparelho são enviadas
ao Railway sem serem apagadas localmente. O app continua funcional offline e
sincroniza alterações quando a internet volta.

## 📦 Tecnologias

- HTML5
- CSS3 (CSS Variables, Flexbox)
- Vanilla JavaScript (ES6)
- localStorage API
- Service Worker API
- PWA Manifest

## 🎯 Roadmap (Melhorias Futuras)

- [ ] Suporte a tabs e partituras
- [ ] Modo paisagem para iPad
- [ ] Sincronização em nuvem (Firebase/Supabase)
- [ ] Impressão/PDF das cifras
- [ ] Modo apresentação (fullscreen)
- [ ] Histórico de alterações

## 📄 Licença

Uso pessoal e educacional.

---

**Desenvolvido para músicos que prezam simplicidade e performance.**
