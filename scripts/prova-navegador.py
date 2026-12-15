#!/usr/bin/env python3
"""PROVA NO NAVEGADOR DE VERDADE (H10-1174 em diante) · a lançadora e a página do quadro em ORIGENS DIFERENTES, como no ar.

  python3 scripts/prova-navegador.py <SincronizarQuadro.html do app> <pasta-dos-prints> [--so <prefixo>] [--index <outro-index.html>]

O Chromium abre https://mandu-apps.lp.agentesamanda.com/gestao-operacional/ com os arquivos DESTE repositório (rota interceptada: nada sai para a rede); o /exec responde uma moldura com a página do quadro
aninhada em `…-script.googleusercontent.com`, e o `google.script.run` é de mentira (grava numa lista e responde como o servidor). Dados SINTÉTICOS. Grava os prints a 390 e 1280 px e sai 1 se algo falhar.
O que isto NÃO prova: o login Google dentro do quadro (terceiro) e os tempos do Apps Script; isso só na Beta."""
import json, sys, re, subprocess, time
from pathlib import Path
from playwright.sync_api import sync_playwright
REPO = Path(__file__).resolve().parent.parent
arg = sys.argv[1:]
def opc(n):
    return arg[arg.index(n) + 1] if n in arg else None
QUADRO, SAIDA, SO = Path(arg[0]).read_text('utf8'), Path(arg[1]), opc('--so') or ''
INDEX = Path(opc('--index')) if opc('--index') else REPO / 'unica/index.html'
SAIDA.mkdir(parents=True, exist_ok=True)
BASE, ORG = 'https://mandu-apps.lp.agentesamanda.com/gestao-operacional/', 'org-exemplo'
JS_CAD = """(function(){ var hoje = new Date().toISOString(), L = function(c,p,kg,et,d){ return [c,p,'Cadeia Exemplo',kg,et,0,d,'']; };
 return { orgNome:'Cooperativa Exemplo', fuso:'America/Sao_Paulo', geradoEm:hoje, ord:{REC:1,SEC:3,QUE:4}, org:{nome:'Cooperativa Exemplo'}, etapaNomes:{REC:'Recebimento',SEC:'Secagem',QUE:'Quebra'}, eu:{operador:'OP-1',veReais:true}, operadores:[['OP-1','Pessoa Exemplo']],
  etapas:[{id:'SEC',nome:'Secagem',tipo:'Beneficiamento',cad:[['Cadeia Exemplo','Fruto Exemplo','Fruto Seco Exemplo','Casca','','',0.385]]},{id:'QUE',nome:'Quebra',tipo:'Beneficiamento',cad:[]}],
  comunidades:[['C1','Comunidade Água Branca'],['C2','Comunidade Boa Esperança'],['C3','Comunidade São Raimundo']],
  familias:[['F1','Ana Exemplo','C1',''],['F2','Benedita Exemplo','C1',''],['F3','Carlos Exemplo','C2',''],['F4','Dalva Exemplo','C3','']],
  materias:[['Fruto Exemplo','Cadeia Exemplo'],['Semente Exemplo','Cadeia Exemplo']],
  lotes:[L('REC-20261205-001','Fruto Exemplo',620,'REC',6),L('REC-20261208-002','Semente Exemplo',310.5,'REC',3),L('SEC-20261203-006','Fruto Exemplo',900,'SEC',8)],
  abertas:[['SEC-20261209-009','SEC','Fruto Exemplo','Cadeia Exemplo',412.37]],
  fichas:{'REC-20261205-001':['Fruto Exemplo','REC','Recebido','2026-12-05',650,620,[['Comunidade Água Branca',650]],[['Ana Exemplo',400],['Benedita Exemplo',250]],1,22,0,null,null,0],
          'SEC-20261203-006':['Fruto Exemplo','SEC','Secagem','2026-12-03',900,900,[['Comunidade Boa Esperança',900]],[['Carlos Exemplo',900]],1,22,0,null,null,0]} }; })()"""
FALSO = """<script>window.__chamou = []; (function(){ var CAD = %s;
 var MODO = '__MODO__';
 function resp(n,a){ if(MODO==='recusa') return {ok:false,erro:'Este envio tem lançamentos demais (301). Envie pela lançadora em partes menores.'}; if(n==='resumoEnvioOffline'){ var i={}; a[0].forEach(function(x){ i[x.token]={enviavel:true}; }); return {ok:true,confirmacao:'c',itens:i}; }
  if(n==='sincronizarItemOffline' && !a[3]) return MODO==='achou' ? {ok:true,resultado:{token:a[0].token,tipo:a[0].tipo,ok:true,repetido:true,codigos:['REC-20261215-001']}} : {ok:false,semToque:true,naoEntrou:true};
  if(n==='sincronizarItemOffline' && MODO==='jafechada') return {ok:true,mapa:a[1],resultado:{token:a[0].token,tipo:a[0].tipo,ok:true,repetido:true,jaFechada:true,codigo:'SEC-20261209-009',codigos:['SEC-20261209-009'],mensagem:'já estava fechada',avisos:[]}};
  if(n==='sincronizarItemOffline') return {ok:true,mapa:a[1],resultado:{token:a[0].token,tipo:a[0].tipo,ok:true,codigos:['REC-20261215-0'+(10+window.__chamou.length)]}};
  if(n==='cadastrosOfflineVolta'){ CAD.geradoEm=new Date().toISOString(); return {ok:true,cadastros:CAD}; } throw new Error(n); }
 function run(ok,f){ return { withSuccessHandler:function(g){return run(g,f);}, withFailureHandler:function(g){return run(ok,g);}, rpc:function(o,n,a){ window.__chamou.push(n); setTimeout(function(){ if(MODO==='cai') f(new Error('NetworkError: Connection failure due to HTTP 0')); else ok(resp(n,a)); }, __DEMORA__); } }; }
 window.google={script:{run:run()}}; })();</script>""" % JS_CAD
falhas = []
def ok(c, m):
    print(('  ✅ ' if c else '  ❌ ') + m)
    if not c: falhas.append(m)
def fila(n):
    return [{'token': 'tk-%d-0000000000' % i, 'tipo': 'receber', 'org': ORG, 'estado': 'guardado', 'quando': time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime()), 'payload': {'operador': 'OP-1', 'comunidade': 'C1', 'comunidadeNome': 'Comunidade Água Branca', 'produto': 'Fruto Exemplo', 'itens': [{'familia': 'F1', 'nome': 'Ana Exemplo', 'kg': 30 + i}]}} for i in range(n)]
class Tela:
    def __init__(s, nav, larg, n=0, modo='bom', demora=250, rede=True, okHa=0, local=0):
        s.modo, s.pedidos = modo, []
        s.ctx = nav.new_context(viewport={'width': larg, 'height': 844 if larg < 600 else 860}, device_scale_factor=2 if larg < 600 else 1, has_touch=larg < 600, is_mobile=larg < 600, locale='pt-BR', service_workers='allow' if local else 'block')
        s.ctx.route('**/*', s.rota) if not local else s.ctx.route(lambda u: 'localhost' not in u, lambda r: (s.pedidos.append(r.request.url), r.abort()))   # nada sai deste computador
        s.demora, s.larg = demora, larg
        loja = {'lu_lista_porteiro_v1': {'orgs': [{'id': ORG, 'nome': 'Cooperativa Exemplo', 'grupo': 'producao'}], 'em': '__AGORA__', 'quem': 'org'}, 'lu_lista_min_v1': '2026-11-27T18:41:00Z',
                'lu_icone_ok': '1', 'lu_icone_instalado': '1'}
        s.ctx.add_init_script("if (location.host === '" + ('localhost' if local else 'mandu-apps.lp.agentesamanda.com') + (':%d' % local if local else '') + "' && !localStorage.getItem('__semeado')) { var l = %s; l.lu_lista_porteiro_v1.em = new Date().toISOString(); Object.keys(l).forEach(function(k){ localStorage.setItem(k, JSON.stringify(l[k])); }); var c = {}; c['%s'] = %s; localStorage.setItem('estoque_offline_v1', JSON.stringify({ fila:%s, cadastros:c, operador:{'%s':'OP-1'}, orgOffline:'%s', recebidas:['%s'] })); localStorage.setItem('lu_sync_ok', JSON.stringify({'%s': Date.now() - %d})); localStorage.setItem('__semeado','1'); }" % (json.dumps(loja), ORG, JS_CAD, json.dumps(fila(n)), ORG, ORG, ORG, ORG, okHa * 60000))
        s.p = s.ctx.new_page(); s.erros = []; s.p.on('pageerror', lambda e: s.erros.append(str(e)))
        s.p.goto((('http://localhost:%d/' % local) if local else BASE) + '?org=' + ORG + '&modo=galpao'); s.p.wait_for_selector('#btn-enviar')
        if not rede: s.sem_rede(True)
    def sem_rede(s, v): s.ctx.set_offline(v); s.p.wait_for_timeout(150)
    def rota(s, r):
        u = r.request.url; s.pedidos.append(u)
        if u.startswith(BASE):
            f = u[len(BASE):].split('?')[0].split('#')[0] or 'index.html'
            c = INDEX if f == 'index.html' else REPO / 'unica' / f
            if not c.exists(): c = REPO / f
            return r.fulfill(path=str(c)) if c.exists() else r.fulfill(status=404, body='')
        if u.startswith('https://script.google.com/'):
            if 'quadro=1' not in u: return r.fulfill(content_type='text/html', body='<h1>pagina de toque</h1>')
            if s.modo == 'mudo': return r.fulfill(content_type='text/html', body='<p>Entrar</p>')
            n = re.search(r'[?&]n=([^&]+)', u).group(1)
            return r.fulfill(content_type='text/html', body='<iframe src="https://n-abc-0lu-script.googleusercontent.com/painel?n=%s"></iframe>' % n)
        if 'googleusercontent.com' in u:
            n = u.split('n=')[1]; h = re.sub(r"<\?= [^?]*ORG_EXPLICITA_[^?]*\? ORG_EXPLICITA_ : \"\" \?>", ORG, QUADRO); h = re.sub(r"<\?= [^?]*N_QUADRO_[^?]*\? N_QUADRO_ : \"\" \?>", n, h)
            return r.fulfill(content_type='text/html', body=h.replace('<body>', '<body>' + FALSO.replace('__DEMORA__', str(s.demora)).replace('__MODO__', s.modo)))
        return r.fulfill(status=204, body='')
    def est(s): return re.sub(r'\s+', ' ', s.p.evaluate("(document.querySelector('#sync-estado') || document.querySelector('.sync-mini') || {}).innerText || ''")).strip()
    def filaJs(s): return s.p.evaluate("JSON.parse(localStorage.estoque_offline_v1).fila.map(function(i){ return i.estado; })")
    def print(s, nome, inteira=False):
        if s.p.evaluate('document.documentElement.scrollWidth - innerWidth') > 0: ok(False, nome + ' · a página passa da largura da tela')
        s.p.screenshot(path=str(SAIDA / ('%s-%d.png' % (nome, s.larg))), full_page=inteira)
    def fim(s):
        ok(not s.erros, 'nenhum erro de JavaScript' + (' → ' + '; '.join(s.erros) if s.erros else '')); s.ctx.close()
PROVAS = []
def prova(f): PROVAS.append(f); return f

@prova
def h1174(nav, larg):
    t = Tela(nav, larg, n=2, demora=500); t.p.wait_for_function("/de 2/.test((document.querySelector('#sync-estado')||{}).innerText)"); t.print('1174-depois-sincronizando'); ok(t.filaJs() == ['guardado'] * 2, '1174 · durante o envio os dois seguem guardados')
    t.p.wait_for_function("/em dia/.test((document.querySelector('#sync-estado')||{}).innerText)", timeout=9000); ok(t.filaJs() == ['enviado'] * 2 and t.p.url.startswith(BASE), '1174 · origens diferentes de verdade: a fila foi, voltou «na planilha» e a página não saiu do lugar')
    ok(t.p.locator('iframe').count() == 0, '1174 · o quadro saiu da página'); t.print('1174-depois-em-dia')
    t.sem_rede(True); t.p.evaluate("mudar(function(d){ d.fila.push(%s); }); voltarGuardado_(ler().fila.slice(-1)[0]);" % json.dumps(dict(fila(1)[0], token='tk-novo-0000000000'))); t.print('1174-depois-sem-rede'); ok('1 guardado · sem rede' == t.est(), '1174 · sem rede: ' + t.est())   # guardado pela pessoa, como no app: vai assim que a rede volta, sem esperar os 30 s
    t.p.evaluate("TELA = { nome:'receber', form:{ itens:[], busca:'', comunidade:'C1', produto:'Fruto Exemplo' } }; render();"); t.print('1174-depois-no-receber')
    t.sem_rede(False); t.p.wait_for_function("/já respondeu/.test((document.querySelector('.sync-mini')||{}).innerText)", timeout=9000); ok(t.p.evaluate('TELA.nome') == 'receber', '1174 · a rede voltou com o Receber aberto: enviou por trás e ninguém saiu do formulário'); t.print('1174-depois-no-receber-respondeu')
    t.p.evaluate("TELA = { nome:'inicio' }; render();"); ok('guardado' not in t.filaJs(), '1174 · ao sair do formulário a resposta entra'); t.fim()
    m = Tela(nav, larg, n=1, modo='mudo'); m.p.wait_for_timeout(25600); ok('toque em' in m.est() and m.filaJs() == ['guardado'], '1174 · quadro sem login (25 s): ' + m.est()); m.print('1174-depois-quadro-nao-abre')
    m.p.click('#btn-enviar'); m.p.wait_for_url('https://script.google.com/**'); ok(True, '1174 · e o toque abre a página de sempre'); m.fim()

@prova
def h1176(nav, larg):
    t = Tela(nav, larg); p = t.p; n = [0]
    def toca(sel): p.locator(sel).first.click(); n[0] += 1
    toca('#btn-receber'); toca('[data-com=C1]'); toca('[data-prod="Fruto Exemplo"]'); toca('[data-fam=F1]')
    ok(p.evaluate("document.activeElement.getAttribute('data-kg')") == '0', '1176 · marcou a família: o campo do peso já está escolhido'); p.keyboard.type('42,5'); t.print('1176-depois-peso')
    toca('#btn-guardar'); ok(n[0] == 5 and p.evaluate('TELA.nome') == 'inicio', '1176 · Receber completo em %d toques, mais os números (antes: 8, com a tela do Google)' % n[0]); t.print('1176-depois-guardado')
    n[0] = 0; toca('[data-outro]'); toca('[data-fam=F2]'); p.keyboard.type('42,5'); toca('#btn-guardar'); ok(n[0] == 3, '1176 · «Lançar outro»: %d toques' % n[0])
    p.wait_for_function("/em dia/.test((document.querySelector('#sync-estado')||{}).innerText)", timeout=15000); ok(t.filaJs() == ['enviado'] * 2, '1176 · os dois chegaram à planilha por trás')
    n[0] = 0; toca('#btn-fechar'); ok(p.locator('[data-psaida],[data-pprinc]').count() == 1, '1176 · uma operação aberta: o Fechar já abre no peso'); t.print('1176-depois-fechar'); t.fim()

@prova
def h1175(nav, larg):
    t = Tela(nav, larg); p = t.p; tec = lambda *ks: [p.locator('[data-teck="%s"]' % k).click() for k in ks]; val = lambda sel: p.locator(sel).input_value()
    p.click('#btn-receber'); p.click('[data-com=C1]'); p.click('[data-prod="Fruto Exemplo"]'); p.click('[data-fam=F1]'); toque = larg < 600
    ok(p.locator('.tec-g').count() == (1 if toque else 0), '1175 · sem escolha guardada: ' + ('celular começa no teclado do app' if toque else 'computador começa no do sistema'))
    if not toque: p.click('[data-teclado=app]')
    ok(p.evaluate("document.activeElement.dataset.kg") == '0', '1175 · o cursor segue no peso'); ok(p.locator('[data-kg="0"]').get_attribute('inputmode') == 'none', '1175 · o teclado do celular não sobe por cima')
    m = p.evaluate("[].map.call(document.querySelectorAll('.tec-k,.tec-sw button,.cv-mais,[data-pagto]'), function(b){ var r = b.getBoundingClientRect(); return [b.innerText, Math.round(r.width), Math.round(r.height)]; }).filter(function(x){ return x[1] < 44 || x[2] < 44; })"); ok(m == [], '1175 · todo alvo com 44 px ou mais ' + str(m or ''))
    l = p.evaluate("[].map.call(document.querySelectorAll('.tec-k'), function(b){ return Math.round(b.getBoundingClientRect().top); })"); ok(len(set(l)) == 5, '1175 · as teclas alinhadas em 5 linhas (' + str(len(set(l))) + ')')
    v = p.evaluate("[document.querySelector('[data-kg]').getBoundingClientRect().top, document.querySelector('[data-teck=ok]').getBoundingClientRect().bottom, innerHeight]"); ok(v[0] >= 0 and v[1] <= v[2], '1175 · o peso e as 17 teclas cabem juntos na tela ' + str([round(x) for x in v]))
    tec('4', '2', ',', '5', ','); ok(val('[data-kg="0"]') == '42,5', '1175 · as teclas escrevem no campo: ' + val('[data-kg="0"]')); p.keyboard.type('1'); ok(val('[data-kg="0"]') == '42,51', '1175 · o teclado físico digita no mesmo campo'); tec('del'); t.print('1175-depois-teclado')
    p.click('[data-fam=F2]'); tec('3', '0'); ok([val('[data-kg="0"]'), val('[data-kg="1"]')] == ['42,5', '30'], '1175 · a 2ª família recebe as teclas e a 1ª não muda'); tec('ok'); ok(p.locator('.tec-g').count() == 0, '1175 · «pronto» fecha o teclado')
    p.fill('#rc-unit', '4,50'); p.click('[data-pagto="A pagar"]'); tx = p.locator('#app').inner_text().replace('\u00a0', ' ')
    ok('Total da compra: R$ 326,25 (72,5 kg × R$ 4,50)' in tx and 'R$ 191,25 · a pagar' in tx, '1175 · as contas do app'); t.print('1175-depois-receber', True)
    p.click('[data-kg="0"]'); ok(p.locator('.tec-g').count() == 1, '1175 · tocar num peso reabre o teclado')
    p.click('#btn-guardar'); it = p.evaluate("JSON.parse(localStorage.estoque_offline_v1).fila[0].payload"); ok([it.get('valorUnitario'), it.get('statusPagamento'), [i['kg'] for i in it['itens']]] == [4.5, 'A pagar', [42.5, 30]], '1175 · foi para a fila com preço e pagamento')
    p.wait_for_function("/em dia/.test((document.querySelector('#sync-estado')||{}).innerText)", timeout=15000)
    p.click('#btn-fechar'); p.locator('[data-teck=esperado]').click(); ok(val('[data-pprinc],[data-psaida]') == '159', '1175 · no Fechar, «esperado» põe o alvo do cadastro'); t.print('1175-depois-fechar')
    p.evaluate("TELA = { nome:'inicio' }; render();"); p.click('#btn-abrir'); 
    if p.locator('[data-etapa=SEC]').count(): p.locator('[data-etapa=SEC]').click()
    p.locator('[data-pega]').first.click(); tec('limpar', '1', '00'); t.print('1175-depois-abrir'); p.locator('[data-teck=tudo]').click(); ok(val('[data-kgde]') == '620', '1175 · no Abrir, «tudo» põe o saldo'); t.fim()

LER = '''(async function(sel, w){ var s = document.querySelector(sel), x = new XMLSerializer().serializeToString(s), i = new Image(); await new Promise(function(o, f){ i.onload = o; i.onerror = f; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x); });
 var c = document.createElement('canvas'); c.width = c.height = w; c.getContext('2d').drawImage(i, 0, 0, w, w); if (!window.LeitorQR) { await carregarScript('vendor/zxing-reader.iife.js'); await carregarScript('leitor-qr.js'); } var r = await new LeitorQR().detect(c); return r.length ? r[0].rawValue : 'NADA'; })'''
LOTE = 'REC-20261205-001'
@prova
def h1177(nav, larg):
    t = Tela(nav, larg); p = t.p; certo = BASE + '?org=' + ORG + '&lote=' + LOTE
    p.evaluate("abrirFicha('%s', '%s', 'estoque')" % (ORG, LOTE)); p.wait_for_selector('#btn-qr-lote svg'); t.print('1177-depois-ficha', True)
    lido = p.evaluate(LER + "('#btn-qr-lote svg', 336)"); ok(lido == certo, '1177 · o QR da ficha, LIDO pelo leitor da própria lançadora: ' + lido)
    p.click('#btn-qr-lote'); p.wait_for_selector('#qr-svg svg'); t.print('1177-depois-ampliado'); b = p.locator('#qr-svg svg').bounding_box(); ok(b['width'] >= 260 and p.evaluate(LER + "('#qr-svg svg', 336)") == certo, '1177 · ampliado a %d px e lido de novo' % b['width'])
    ok(p.locator('#qr-impr').is_hidden() and LOTE in p.locator('#qr-end').inner_text(), '1177 · o código do lote aparece e o «Imprimir» do QR de instalação não'); p.keyboard.press('Escape'); ok(p.locator('#lu-veu').is_hidden() and p.evaluate("document.activeElement.id") == 'btn-qr-lote', '1177 · Esc fecha e volta ao lugar')
    if larg > 600:
        p.evaluate("TELA = { nome:'inicio' }; render();"); p.click('[data-b2lote="%s"]' % LOTE); p.wait_for_selector('#b2-ficha #btn-qr-lote svg'); t.print('1177-depois-inicio', True); ok(p.evaluate(LER + "('#b2-ficha #btn-qr-lote svg', 336)") == certo, '1177 · na tela larga, o QR também no painel do Início')
    p.evaluate("abrirFicha('%s', 'REC-20200101-999', 'link')" % ORG); ok(p.locator('#ficha-qr').count() == 0, '1177 · lote que o aparelho não conhece: sem QR'); t.fim()

@prova
def h1177_sem_rede(nav, larg):
    """o Service Worker de verdade, num servidor deste computador que é DESLIGADO: a página reabre, a ficha e o QR saem, sem nada da rede"""
    import functools, http.server, threading
    class S(http.server.SimpleHTTPRequestHandler):
        def log_message(s, *a): pass
    sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=str(REPO / 'unica'))); threading.Thread(target=sv.serve_forever, daemon=True).start()
    t = Tela(nav, larg, local=sv.server_address[1], okHa=0); p = t.p; p.evaluate("navigator.serviceWorker.ready.then(function(){ return true; })"); p.wait_for_function("navigator.serviceWorker.controller !== null", timeout=15000)
    sv.shutdown(); sv.server_close(); t.sem_rede(True); p.reload(); p.wait_for_selector('#btn-enviar')
    p.evaluate("abrirFicha('%s', '%s', 'estoque')" % (ORG, LOTE)); p.wait_for_selector('#btn-qr-lote svg', timeout=15000)
    ok(p.evaluate(LER + "('#btn-qr-lote svg', 336)") == BASE + '?org=' + ORG + '&lote=' + LOTE, '1177 · servidor desligado e página reaberta: o QR sai do que o aparelho guardou, e o leitor lê');
    p.click('#btn-etiqueta'); p.wait_for_selector('.etq-qr svg'); ok(p.locator('#btn-imprimir').is_enabled(), '1178 · e a etiqueta também, sem rede'); t.fim()

def pdf(t, nome, n, por=8):
    """a folha como sai no papel: PDF do Chromium com o A4 que a página pede; conta as etiquetas página a página (`pdftotext`) e compara com o esperado"""
    c = SAIDA / (nome + '.pdf'); t.p.pdf(path=str(c), prefer_css_page_size=True, print_background=True); txt = subprocess.run(['pdftotext', '-layout', str(c), '-'], capture_output=True, text=True).stdout.split('\f')[:-1]
    tam = subprocess.run(['pdfinfo', str(c)], capture_output=True, text=True).stdout; quer = [min(por, n - k) for k in range(0, n, por)]; tem = [len(re.findall('Saco nº', x)) for x in txt]
    ok(tem == quer and 'A4' in tam, '1178 · PDF %s: %d etiqueta(s) em %d página(s) A4, %s por página' % (nome, sum(tem), len(tem), tem)); ok('voltar' not in ''.join(txt) and 'Imprimir' not in ''.join(txt), '1178 · só a etiqueta vai ao papel')
@prova
def h1178(nav, larg):
    t = Tela(nav, larg); p = t.p
    if larg < 600: p.click('#btn-estoque')
    t.print('1178-depois-' + ('estoque' if larg < 600 else 'inicio')); p.click('#btn-etiquetas'); p.wait_for_function('!!window.qrcode'); ok(p.locator('#btn-imprimir').is_disabled(), '1178 · nada marcado: o botão espera'); p.locator('[data-etqmarca="%s"]' % LOTE).check(); p.wait_for_selector('.etq-qr svg'); t.print('1178-depois-lista')
    m = p.evaluate("[].map.call(document.querySelectorAll('.etq-qtd button,.etql-modelo button,#btn-imprimir,.etql-marca'), function(b){ var r = b.getBoundingClientRect(); return [b.innerText, Math.round(r.width), Math.round(r.height)]; }).filter(function(x){ return x[1] < 44 || x[2] < 44; })"); ok(m == [], '1178 · alvos com 44 px ou mais ' + str(m or ''))
    for n in (1, 8, 11):
        p.evaluate("TELA.sel['%s'] = %d; render();" % (LOTE, n)); cort = p.evaluate("[].filter.call(document.querySelectorAll('.etq-et'), function(e){ return e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1; }).length"); ok(cort == 0, '1178 · %d: nenhum texto passa da etiqueta' % n)
        if larg < 600: pdf(t, '1178-%d-etiquetas' % n, n)
    ok('11 etiquetas · 2 folhas A4' == p.locator('#etq-resumo').inner_text(), '1178 · ' + p.locator('#etq-resumo').inner_text())
    p.evaluate("window.print = function(){ window.__imprimiu = 1; }"); p.click('#btn-imprimir'); ok(p.evaluate('window.__imprimiu') == 1, '1178 · o botão chama a impressão direto')
    p.click('[data-etqmodelo=etapas]'); t.print('1178-depois-com-etapas')
    if larg < 600: pdf(t, '1178-11-com-etapas', 11, 4)
    p.evaluate("TELA.sel = {'%s':8}; TELA.modelo = 'simples'; mudar(function(d){ var c = d.cadastros['%s']; c.org.nome = 'Associação Exemplo de Nome Bastante Comprido dos Agricultores'; c.fichas['%s'][0] = 'Semente Exemplo de nome comprido, seca e quebrada'; c.fichas['%s'][6] = [['Comunidade Nossa Senhora Exemplo',1],['Comunidade Boa Esperança do Igarapé',1],['C',1]]; }); render();" % (LOTE, ORG, LOTE, LOTE))
    ok(p.evaluate("[].filter.call(document.querySelectorAll('.etq-et'), function(e){ return e.scrollHeight > e.clientHeight + 1; }).length") == 0, '1178 · nomes compridos: nada cortado'); 
    if larg < 600: pdf(t, '1178-8-nomes-compridos', 8)
    p.evaluate("abrirFicha('%s', '%s', 'estoque')" % (ORG, LOTE)); p.click('#btn-etiqueta'); p.wait_for_selector('.etq-qr svg'); p.click('[data-etqmais]'); ok(p.locator('#etq-resumo').inner_text() == '2 etiquetas · 1 folha A4', '1178 · da ficha: a folha de um lote'); t.print('1178-depois-um-lote')
    p.click('#btn-voltar'); ok(p.locator('#ficha').count() == 1, '1178 · «voltar» devolve a ficha'); t.fim()

@prova
def r2(nav, larg):
    """os consertos da 1ª crítica (15/12), com o navegador e as origens de verdade"""
    def abre(**k):
        t = Tela(nav, larg, **k); t.falas = []; t.sim = []
        t.p.on('dialog', lambda d: (t.falas.append(d.message), d.accept() if (t.sim.pop(0) if t.sim else True) else d.dismiss())); return t
    espera = lambda t, re_, ms=9000: t.p.wait_for_function("%s.test(document.body.innerText)" % re_, timeout=ms)
    auto = lambda t: t.p.evaluate("localStorage.setItem('estoque_auto_off', '1')")
    toast = lambda t: t.p.locator('#toast').inner_text()
    # G1
    t = abre(demora=1500, okHa=0); p = t.p; p.evaluate("sincronizar_('toque')"); p.wait_for_selector('iframe', state='attached'); p.wait_for_timeout(900); p.evaluate('sairDoAparelho()'); p.wait_for_timeout(4500)
    ok(p.evaluate("Object.keys(localStorage).filter(function(k){ return k !== '__semeado' && /Ana Exemplo|Comunidade Boa/.test(localStorage[k]); })") == [] and p.locator('iframe').count() == 0, 'r2 · G1 · sair no meio do envio: 4,5 s depois, nenhum nome no aparelho e nenhum quadro'); t.print('r2-g1-depois-de-sair'); t.fim()
    # G2
    t = abre(modo='jafechada'); p = t.p; f = dict(fila(1)[0], token='tk-f-0000000000', tipo='fechar', payload={'operador': 'OP-1', 'codigo': 'SEC-20261209-009', 'etapa': 'SEC', 'etapaNome': 'Secagem', 'pesoSaida': 45})
    p.evaluate("mudar(function(d){ d.fila.push(%s); }); render(); sincronizar_('toque');" % json.dumps(f)); espera(t, '/1 para conferir/'); p.wait_for_timeout(300); t.print('r2-g2-para-conferir'); ok('em dia' not in t.est(), 'r2 · G2 · ' + t.est())
    p.click('[data-verlista]'); p.wait_for_timeout(500); ok(p.locator('[data-visto]').is_visible(), 'r2 · G2 · «veja na lista» leva ao lançamento'); t.print('r2-g2-na-lista')
    b = p.locator('[data-visto]').bounding_box(); ok(b['height'] >= 44, 'r2 · G2 · «já conferi» com %d px de altura' % b['height']); p.click('[data-visto]'); ok('para conferir' not in t.est(), 'r2 · G2 · «já conferi» tira o aviso: ' + t.est()); t.fim()
    # G3
    t = abre(modo='achou'); p = t.p; auto(t); it = lambda k: dict(fila(1)[0], token='tk-%s-0000000000' % k, envios=1, tentadoEm=1, aviso='sem resposta do Google')
    p.evaluate("mudar(function(d){ d.fila.push(%s); }); render();" % json.dumps(it('a'))); t.print('r2-g3-antes', True); p.evaluate("descartar_('tk-a-0000000000')"); p.wait_for_timeout(2500)
    ok('Pode ser que ele já tenha entrado' in t.falas[0] and t.filaJs() == ['enviado'], 'r2 · G3 · sem certeza, confere e acha: ' + toast(t)); t.print('r2-g3-achou')
    t.modo = 'bom'; p.evaluate("mudar(function(d){ d.fila = [%s]; }); render();" % json.dumps(it('b'))); p.evaluate("descartar_('tk-b-0000000000')"); p.wait_for_timeout(2500); ok(t.filaJs() == ['guardado'], 'r2 · G3 · não achou: nada saiu sozinho; ' + toast(t)); t.print('r2-g3-nao-achou', True)
    p.evaluate("descartar_('tk-b-0000000000')"); ok('não vai para a planilha' in t.falas[-1] and t.filaJs() == [], 'r2 · G3 · depois de conferido, pode afirmar'); print('     falas: ' + ' | '.join(t.falas)); t.fim()
    # M1
    t = abre(); p = t.p; auto(t); p.evaluate("mudar(function(d){ var c = d.cadastros['%s']; c.eu = { operador:'', veReais:false }; c.operadores = [['OP-1','Pessoa Exemplo',false],['OP-2','Outra Pessoa',true]]; d.operador = {}; }); localStorage.setItem('lu_teclado','sistema'); render();" % ORG)
    p.click('#btn-receber'); p.click('[data-com=C1]'); p.click('[data-prod="Fruto Exemplo"]'); p.click('[data-fam=F1]'); p.keyboard.type('42,5'); a = p.locator('#btn-valor').count(); p.select_option('#sel-op', 'OP-2'); b = p.locator('#rc-unit').count(); p.fill('#rc-unit', '4,50'); p.locator('#sel-op').scroll_into_view_if_needed(); t.print('r2-m1-informa-preco', True)
    p.select_option('#sel-op', 'OP-1'); ok([a, b, p.locator('#btn-valor').count()] == [0, 1, 0] and 'R$' not in p.locator('#total').inner_text(), 'r2 · M1 · o bloco segue a pessoa escolhida; o peso digitado fica: ' + p.locator('[data-kg="0"]').input_value()); t.print('r2-m1-nao-informa-preco', True); t.fim()
    # M2
    t = abre(modo='recusa', n=2); p = t.p; espera(t, '/não deu/'); t.print('r2-m2-motivo'); ok('lançamentos demais (301)' in p.locator('#sync-motivo').inner_text(), 'r2 · M2 · ' + p.locator('#sync-motivo').inner_text())
    t.modo = 'cai'; p.click('[data-tentar]'); espera(t, '/A conexão caiu no meio/'); t.print('r2-m2-segunda-falha'); b = p.locator('[data-paginaenvio]').bounding_box(); ok(b['height'] >= 44, 'r2 · M2 · 2ª falha: o botão da página de envio, %d px de altura' % b['height'])
    ok(t.filaJs() == ['guardado'] * 2, 'r2 · M2 · os dois seguem guardados'); p.click('[data-paginaenvio]'); p.wait_for_url('https://script.google.com/**'); ok(True, 'r2 · M2 · e ele abre a página de envio'); t.ctx.close()
    # M3 e o menor da etiqueta
    t = abre(demora=700); p = t.p; p.evaluate("abrirFicha('%s', '%s', 'estoque')" % (ORG, LOTE)); p.wait_for_selector('#btn-qr-lote svg')
    if larg < 600:
        m = p.evaluate("(function(){ var b = document.querySelector('#btn-etiqueta').getBoundingClientRect(), c = document.querySelector('#ficha-qr').getBoundingClientRect(); return [b.right, c.right - 12]; })()"); ok(m[0] <= m[1] + 1, 'r2 · menor · «Imprimir etiqueta» dentro da caixa do QR: ' + str([round(x, 1) for x in m]))
    p.click('#btn-atualizar'); ok(p.locator('#btn-atualizar').is_disabled() and p.url.startswith(BASE), 'r2 · M3 · o botão diz «%s» e a página não sai' % p.locator('#btn-atualizar').inner_text()); p.locator('#btn-atualizar').scroll_into_view_if_needed(); t.print('r2-m3-atualizando')
    p.wait_for_function("!document.querySelector('#btn-atualizar').disabled", timeout=9000); ok(p.evaluate('TELA.nome') == 'ficha' and p.url.startswith(BASE), 'r2 · M3 · atualizou e continua na ficha')
    p.wait_for_selector('#btn-qr-lote svg'); t.modo = 'cai'; p.click('#btn-atualizar'); p.wait_for_function("/Não deu para atualizar/.test(document.querySelector('#toast').innerText)", timeout=9000); t.print('r2-m3-nao-deu'); ok(True, 'r2 · M3 · ' + toast(t)); t.fim()

@prova
def r3(nav, larg):
    """os três médios da 2ª crítica (15/12)"""
    # A1 · aparelho sem espaço
    t = Tela(nav, larg, demora=100); p = t.p; p.wait_for_timeout(800)
    p.evaluate("mudar(function(d){ d.cadVelho = {'%s':true}; }); (function(){ var s = Storage.prototype.setItem; Storage.prototype.setItem = function(k, v){ if (k === 'estoque_offline_v1') throw new DOMException('cheio', 'QuotaExceededError'); return s.call(this, k, v); }; })();" % ORG)
    n0 = len([u for u in t.pedidos if 'quadro=1' in u]); p.evaluate("sincronizar_('toque')"); p.wait_for_timeout(1500); t.print('r3-a1-sem-espaco'); p.wait_for_timeout(10500); n = len([u for u in t.pedidos if 'quadro=1' in u]) - n0
    ok(n == 1 and 'sem espaço' in p.locator('#sync-motivo').inner_text(), 'r3 · A1 · aparelho sem espaço: %d quadro em 12 s; %s' % (n, p.locator('#sync-motivo').inner_text())); t.fim()
    # A2 · duas abas de verdade, uma sai
    for envia in (False, True):
        t = Tela(nav, larg, demora=1500); a = t.p; b = t.ctx.new_page(); b.on('dialog', lambda d: d.accept()); b.goto(BASE + '?org=' + ORG + '&modo=galpao'); b.wait_for_selector('#btn-enviar')
        if envia: a.evaluate("sincronizar_('toque')"); a.wait_for_timeout(1000)
        b.evaluate('sairDoAparelho()'); a.wait_for_timeout(7000); nomes = b.evaluate("Object.keys(localStorage).filter(function(k){ return k !== '__semeado' && /Ana Exemplo|Comunidade Boa/.test(localStorage[k]); })")
        ok(a.url == BASE and nomes == [] and 'Ana Exemplo' not in a.locator('body').inner_text(), 'r3 · A2 · saiu na outra aba (%s): 7 s depois esta está na entrada, sem nomes' % ('com envio em curso' if envia else 'parada'))
        if envia: t.print('r3-a2-a-outra-aba')
        t.fim()
    # A3 · fechamento com ida anterior sem resposta
    t = Tela(nav, larg, modo='jafechada'); p = t.p; f = dict(fila(1)[0], token='tk-f-0000000000', tipo='fechar', envios=1, tentadoEm=1, payload={'operador': 'OP-1', 'codigo': 'SEC-20261209-009', 'etapa': 'SEC', 'etapaNome': 'Secagem', 'pesoSaida': 60})
    p.evaluate("mudar(function(d){ d.fila.push(%s); }); render(); sincronizar_('toque');" % json.dumps(f)); p.wait_for_function("/1 para conferir/.test(document.body.innerText)", timeout=9000); p.click('[data-verlista]'); p.wait_for_timeout(400); tx = p.locator('#app').inner_text()
    ok('o seu (60 kg) pode ter entrado e sido corrigido depois' in tx and 'não entrou' not in tx, 'r3 · A3 · a linha não afirma que o peso não entrou'); t.print('r3-a3-outro-peso'); t.fim()

def main():
    with sync_playwright() as pw:
        nav = pw.chromium.launch()
        for f in PROVAS:
            if SO and not f.__name__.startswith(SO): continue
            for larg in (390, 1280):
                print('── %s · %d px' % (f.__name__, larg))
                try: f(nav, larg)
                except Exception as e: ok(False, '%s a %d px estourou: %s' % (f.__name__, larg, str(e)[:600]))
        nav.close()
    print('\n🔴 %d falha(s)' % len(falhas) if falhas else '\n🟢 navegador verde'); sys.exit(1 if falhas else 0)
if __name__ == '__main__': main()
