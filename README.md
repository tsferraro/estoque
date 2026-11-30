# estoque · lançadora e ícones

Página pública da **Gestão de Estoque** (Camtauá · Mandū). Existe por dois motivos:

1. **O ícone da aba do app.** O web app roda dentro de um iframe em `script.google.com`,
   então `<link rel=icon>` do `index.html` **não alcança** a página de fora — quem muda o
   ícone é o `setFaviconUrl()` do Apps Script, e ele **só aceita URL pública**. Um `data:`
   URI falha em silêncio dentro do `try/catch` (medido em 17/09, R-354/R-364).
2. **O atalho na tela de início.** No iOS, abrir o `/exec` em modo standalone dá 403
   (cofre de cookies separado). A lançadora com `apple-touch-icon` resolve o ícone e abre
   o app em aba.

## Ícones

| Arquivo | Para quê |
|---|---|
| `icones/u-mandu-32.png` | favicon da aba (`setFaviconUrl`) |
| `icones/u-mandu-180.png` | `apple-touch-icon` e a marca da página |
| `icones/u-mandu-glifo.png` | o glifo puro, 62×84, sem margem |
| `icones/u-mandu-192.png`, `u-mandu-512.png` | ícones do manifesto para o Chrome do Android oferecer «Instalar» (fundo branco opaco; ampliados do glifo de 62×84, sem vetor à mão) |
| `icones/og-sgo-mandu.png` | prévia de compartilhamento (`og:image`/`twitter:image`), 1200×630 |

Todos **RGBA com fundo transparente**, gerados a partir do glifo oficial `icone-mandu-05`
(razão 182/246 ≈ 0,7398), que é o mesmo que a barra de cima do app desenha.

## Uma lançadora só (19/10/2026)

**Fonte única:** `unica/` (a página, o Service Worker, o manifesto, o leitor de QR em `vendor/`).
Endereço único: `https://mandu-apps.lp.agentesamanda.com/gestao-operacional/` (plataforma Mandū; sempre com a barra no fim).

| O quê | Onde |
|---|---|
| Gerar o ZIP para a plataforma | `scripts/gerar-zip.sh` → `<camtaua>/lancadora-zip/gestao-operacional-AAAAMMDD-HHMM.zip` (binário, fora do git) |
| Acrescentar uma organização | **Sem ZIP novo.** A lançadora não guarda lista de organizações (o repositório é público; H10-759, 27/10): a organização entra no Registro do SGO e o Porteiro a entrega a quem é dela |
| Projeto único do app (D35, c9) | cada organização tem `deploymentUnico` (o `/exec` do projeto único) + `orgApp` (o id dela no registro do projeto único) → a lançadora abre `…/exec/<orgApp>`; o `deployment` antigo fica como **reserva**. Só suba o ZIP depois que o projeto único estiver publicado. Teste: `node scripts/teste-unico.js` |
| «1SUB» nunca na tela (CON-c9 · M7) | a CHAVE do subproduto segue `1SUB-…` (planilha, QR, fila); a tela da lançadora escreve `SUB-…` (`codigoExibicao`/`textoVisivel_`, na saída de `render`, do `toast` e das faixas). Teste: `node scripts/teste-sub.js` |
| Sobra grande no Abrir pergunta (CON-c9-r2 · G3) | lote que «acaba» com sobra acima de 10 % do saldo: a tela pergunta, com os textos do app («Dar por perdidos» · «Deixar no lote» · «Voltar e ajustar o peso»), e nada vai à fila sem o toque (`sobraGrandeDoAbrir_`, `perguntarSobraSeGrandeAbrir_`, `decidirSobraAbrir_`). Teste: `node scripts/teste-sobra.js` |
| A Beta como 6ª cópia (C3 · H10-510, D77) | projeto Apps Script próprio com a organização FIXA `beta`, então o endereço é o `/exec` longo dela, SEM `deploymentUnico`/`orgApp` (constante `BETA_DEP` do `index.html`; grupo `beta`, `listada:false`). Só o modo administrador («Sou da equipe Mandū») e o aparelho que recebeu `?org=beta` (o botão Galpão/Campo da Beta) a veem, numa seção «Beta · só para a equipe testar»; o selo «Beta» fica à vista na sub-lançadora, no «Abrindo» e no Início. Teste: `node scripts/teste-beta.js` |
| Mostrar a lista em vez de entrar sozinho | `…/gestao-operacional/?lista=1` («Trocar de organização») |
| Lembrar a organização até «Sair» (B1 · c53, 18/11/2026) | a lista recebida do Porteiro não vence mais em 24 h: vale até alguém tocar «Sair deste aparelho». Gravar segue pela conta Google no `/exec`. Teste: `node scripts/teste-lembrar-org.js` |
| Entrada sem a caixa «Galpão/Campo» (B3 · c53) | o aparelho que conhece a organização abre o Galpão/Campo e guarda os cadastros sozinho na 1ª abertura com sinal: contagem de 5 s à vista com «Agora não», barra dos 4 passos reais (sem percentual) e «abrindo a página da planilha…» enquanto o Google não toma a tela; o app inteiro fica em «Abrir o app completo». `db.modoOffline` só é lido. Teste: `node scripts/teste-entrada-sem-caixa.js` |
| A escolha «Galpão/Campo × App completo» antes de entrar (c56 · H10-1031, 27/11/2026) | muda a B3 num ponto: quem chega com a organização conhecida (aparelho que lembra, link `?org=`, QR sem lote, a lista com «Continuar») vê as duas portas, do mesmo peso; QR COM lote segue direto à ficha e a Beta segue como era. **A escolha é dado:** `?modo=galpao` ou `?modo=completo` na URL entra direto; «Lembrar neste aparelho» (desligado por padrão) grava a mesma chave `modo` no `localStorage`; a aba que já escolheu o Galpão/Campo (`sessionStorage.modo`) e a volta do «Sincronizar» não perguntam de novo; «Sair deste aparelho» esquece. Do Início, «‹ Trocar: Galpão/Campo ou App completo» no topo devolve a escolha. A tela usa só componentes que já existiam; os textos são provisórios até a porta de entrada (Lab 1089). Teste: `node scripts/teste-entrada-escolha.js` |
| A tarja «Teste» (c56 · H10-1030) | `#tarja-teste`, fora do `#app`, presa no topo em toda tela de organização de teste: ambiente ≠ `producao` OU nome com «teste» (sem caixa, sem acento); nunca na Beta, na lista nem no painel. Âmbar `#E8A33D` (o `--amber-faixa` do app) com `#1A1A1A` = 8,0 : 1. Teste: `node scripts/teste-entrada-escolha.js` (seção 6) · prévia: `node scripts/previa-c53.js <pasta>` (estados `escolha`, `escolha-teste`, `inicio-teste`, `receber-teste`, `abrindo-teste`) |
| Conserto r1 da escolha e da tarja (crítica c56, 27/11/2026) | **Fila:** a escolha mostra a caixa «N lançamentos esperando envio» (`filaHtml_`); com fila daquela organização o app completo não abre sozinho (nem pelo «lembrar», nem pelo `?modo=completo`, nem pela lista) e o toque em «App completo» pergunta «Enviar antes?» (OK envia · Cancelar segue). **Lista antiga:** a lista do Porteiro guardada antes de 27/11 19h41 (Paris; `LISTA_MIN_EM` = 18h41 UTC) vai ao Porteiro UMA vez para renovar (marca `lu_lista_min_v1`; travas do H10-1021; a intenção leva `org`, `lote` e `modo`). **Voltar:** antes de ir ao app completo o `modo` sai do endereço e a aba fica marcada (`modo_auto_feito`). **Volta do envio:** o `volta` leva `modo=galpao` (cabe no `VOLTA_PERMITIDA_` do servidor). Tarja: «teste» só como palavra; demonstração com texto próprio; medida de novo no `resize`. Teste: `node scripts/teste-escolha-r1.js` (32 asserts, 20 mutantes) |
| Mesa r5 (respostas do Tobia de 30/11/2026) + consertos baratos do pacote de notas | **Dois papéis de botão principal, em toda tela** («Mantenha laranja Mandu e use letra azul-marinho!» · «marinho lê e laranja grava»): azul-marinho com letra branca = ler ou abrir (`.grande`: «Ler QR», «Galpão/Campo», «App completo», «Continuar», «Começar»…); laranja da marca `#FF6E00` com letra azul-marinho `#0E2A47` = gravar (`.grande.grava`, `.sync.pend`, `.ac.prim`: «Guardar no aparelho», «Sincronizar», Receber · Abrir · Fechar, «Usar num Abrir»), 5,19 : 1. Nenhum botão usa branco sobre o laranja (2,81 : 1) nem o laranja-escuro de fundo. **Tarja «Teste» em uma linha:** «TESTE · treino, não vale para a oficial» (36 px no celular; eram 64). **No celular (< 768 px) os 3 gestos sobem** para logo abaixo do «Ler QR»; o quadro «No galpão agora» desce com o filtro e o «Estoque por etapa»; o tablet fica como estava. **Estado fora do «Sincronizar»:** a faixa `#sync-estado` («1 guardado · sem sinal: vai quando houver») fica acima do botão, que só age; «retrato de» virou «dados de». **«NÃO guardou»** traz «Tentar de novo» e «Fechar» dentro do aviso (`toast(msg, true, gesto)`). **Escolha:** «Este aparelho abre direto no App completo · Esquecer» quando o aparelho lembra o modo; rodapé numa linha («Instalar · Hub Mandū») e «Sair deste aparelho» à parte. Substitui, da linha do «Sincronizar» de 19/11 abaixo, o cheio em `#B24D00` e a etiqueta `.sync-n`. **Crítica r1 (30/11, 3 consertos):** dados com mais de 6 h deixam a pílula âmbar, «dados de … · antigos: toque em «Sincronizar»» (`dadosVelhos_`; só avisa, nunca navega: o P0 de 30/11 tirou a ida automática); a faixa de estado e o botão ficam num grupo preso só (`#sync-grupo`), a contagem segue à vista ao rolar; «Enviar N de …» da caixa da fila veste `.grava`. Teste: `node scripts/teste-mesa-r5.js` · prévia para o par antes × depois: `node scripts/previa-r5.js <pasta> [outro-index.html]` (estados `inicio-7h` e `inicio-teste-7h` com o print rolado) |
| Uma organização só (c53 r1 · G1) | `orgAtual()` é a ÚNICA função que diz «a organização deste aparelho»: cabeçalho, formulários, envio e envio automático leem dela; a base antiga nunca é a organização do aparelho (só envia a própria fila, por `enviarFila_`). Teste: `node scripts/teste-entrada-sem-caixa.js` (seção 8) |
| O dublê dos testes (`scripts/lib-pagina.js`) | relógio andado à mão (`P.avanca(ms)`), `sessionStorage` separado (`P.sessao`), histórico com `popstate` (`P.voltarDoAparelho()`), eventos da janela (`P.evento`): o que o navegador recusa, o dublê recusa |
| «Ler QR» grande e a página do QR (B2 · c53) | botão `qr-grande` no Início do celular e página focada (`telaLeitor`): câmera abre ao entrar, ficha com «Ler outro» fixo, sem câmera abre o campo de digitar. Teste: `node scripts/teste-qr-pagina.js` · prévia para print: `node scripts/previa-c53.js <pasta>` |
| «Sincronizar» que se lê como botão, um nome só e piso de toque (c54 · revisão de uso de 19/11/2026) | o botão do topo do Início tem ícone (pelo CSS), uma linha e a contagem numa etiqueta (`.sync-n`); cheio em `#B24D00` só com lançamento guardado E com sinal (5,31 : 1), tracejado sem sinal (o toque segue respondendo). Nenhum texto manda tocar em «Atualizar cadastros» (a ação se chama «Sincronizar»). No celular, filtros, «Estoque por etapa», «Cancelar», «‹ voltar» e os links do rodapé têm 44 px; o aviso flutuante não engole toque. «O aparelho NÃO guardou» fica na tela até a pessoa tocar em «Fechar» (`toast(msg, true)`). Teste: `node scripts/teste-sync-legivel.js` |
| Painel do administrador | `…/gestao-operacional/?painel=administrador` (ou `?admin=1`) |
| Raiz do GitHub, `felipe/`, `offline-teste/`, `unica/` no GitHub | só levam ao endereço da Mandū (link e QR antigos não dão 404) |
| `videos/` | os vídeos do «Como usar» tocam daqui |
