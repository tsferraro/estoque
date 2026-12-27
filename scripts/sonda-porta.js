/* A SONDA DE FONTES DA PORTA DO SGO · H10-1031 R5 r1 (crítica de 02/12/2026 · P2-6).
 *
 * É TEXTO de JavaScript que roda DENTRO da página (no navegador, pelo `verifica` do `prints.py`; e no Node, pelo `teste-sonda-porta.js`, sobre a cascata de `lib-cascata.js`).
 * Deixa na página duas variáveis: `fontes` (os tamanhos de letra usados, um por chave) e `fontesFora` (quem está fora da escala do DESIGN da porta: 13 · 14 · 16 · 18 · 20 · 30 · 44).
 *
 * O furo que ela fecha: a sonda da 1ª rodada pulava a caixa da fila (`if (e.closest('.lu-caixa') …) return;`) e por isso o `medidas.json` listava 13–20 px e NÃO via os 15 px do
 * título e os 17 px do botão «Enviar» (que o mesmo arquivo media em `enviarFila.fonte`). Agora ela lê TODO elemento da porta que tem texto à vista; só o desenho (`svg`) fica de fora.
 * «À vista» = tem caixa na tela (`getClientRects`): o que o CSS esconde naquela largura não conta. */
const ESCALA = [16, 18, 20, 21.5, 31, 44];   /* régua da letra (Tobia, 26/12/2026) sobre a escala do DESIGN da porta 13 · 14 · 16 · 18 · 20 · 30 · 44 */
const SONDA_FONTES =
  "var __escala = " + JSON.stringify(ESCALA) + ", fontes = {}, fontesFora = [];" +
  " [].forEach.call(document.querySelectorAll('#porta-sgo *'), function(e){ if (e.closest('svg')) return;" +
  " var txt = [].some.call(e.childNodes, function(n){ return n.nodeType === 3 && n.textContent.trim(); }); if (!txt || !e.getClientRects().length) return;" +
  " var f = getComputedStyle(e).fontSize, dono = e.closest('[id]'); fontes[f] = 1;" +
  " if (__escala.indexOf(parseFloat(f)) < 0) fontesFora.push({ quem: e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).trim().split(/\\s+/).join('.') : ''), em: dono ? dono.id : '', fonte: f }); });";
module.exports = { ESCALA, SONDA_FONTES };
