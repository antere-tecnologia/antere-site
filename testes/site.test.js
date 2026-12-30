// Testes do site (15/10/2026): chave do formulário, conversão do Google Ads, WhatsApp flutuante, formulário em 2 etapas e
// troca do nome na página Sobre. Roda as páginas de public/ no Chromium do Playwright, sem rede: os webhooks do n8n e o
// gtag.js são simulados e nada é enviado.
//
//   NODE_PATH=$(npm root -g) node testes/site.test.js
//
// Se o repositório antere-automacao estiver ao lado (../antere-automacao), os corpos enviados ao n8n também passam pelas
// regras do servidor (n8n/lib/formulario_site.js).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const PUB = path.join(__dirname, '..', 'public');
const SRC = path.join(__dirname, '..', '_src');
const BASE = 'https://www.antere.com.br';
const E1 = 'https://raregoat-n8n.cloudfy.live/webhook/site-proposta-etapa1';
const E2 = 'https://raregoat-n8n.cloudfy.live/webhook/site-proposta-etapa2';
const DADOS = 'https://raregoat-n8n.cloudfy.live/webhook/form-proposta-dados';
const SEND_TO = 'AW-18479570694/4-TPCPzV6ZcdEIa-3-tE';
const UTM = '?utm_source=google&utm_medium=cpc&utm_campaign=pagamento_integrado';
const PAGINAS = ['index.html', 'calculadora.html', 'como-funciona.html', 'contato.html', 'sobre.html', 'solucoes.html', '404.html'];
const IG = '<a href="https://www.instagram.com/antere.oficial/" target="_blank" rel="noopener">Instagram</a>';
const LEGAIS = ['legal/privacidade.html', 'legal/termos.html', 'legal/exclusao-dados.html'];
const CNPJ = '11.222.333/0001-81';
// 10/11/2026: frase da marca no rodapé (pedido da Meta para o nome de exibição "Antere"); CNPJ lido de antere-automacao/docs/campanha_pdvet.md
const DOC_EMPRESA = path.join(__dirname, '..', '..', 'antere-automacao', 'docs', 'campanha_pdvet.md');
const CNPJ_EMPRESA = (fs.existsSync(DOC_EMPRESA) ? fs.readFileSync(DOC_EMPRESA, 'utf8') : fs.readFileSync(path.join(SRC, 'inicio', 'casca_depois.html'), 'utf8'))
  .match(/(?:F\. de Carvalho Spahn Consultoria em Tecnologia da Informação LTDA|Antere é uma marca de F de Carvalho Spahn Consultoria em Tecnologia da Informação Ltda) — CNPJ (\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})/)[1];
const MARCA = 'Antere é uma marca de F de Carvalho Spahn Consultoria em Tecnologia da Informação Ltda — CNPJ ' + CNPJ_EMPRESA + '.';
let lib = null;
try { lib = require(path.join(__dirname, '..', '..', 'antere-automacao', 'n8n', 'lib', 'formulario_site.js')); } catch (e) { lib = null; }
// 17/10: os produtos passaram para a etapa 1 (contrato publicado pela Operação às 10h50). Só confere os corpos com a lib que já tiver o
// contrato novo (aceita a etapa 1 com produtos); com a lib antiga, essa conferência fica de fora.
const libNova = !!(lib && lib.validarEtapa1({ nome: 'Ana Lima', whatsapp: '11987654321', email: 'a@b.com.br', cnpj: '11222333000181', caixas: 1, produtos: ['tef', 'c6pay'], consentimento_lgpd: true }).ok);
// 18/10: sem TEF, o site não manda caixas (etapa 1) nem sistema_pdv/lojas (etapa 2). Só confere esses corpos com a lib que já aceitar isso.
const libSemTef = !!(libNova && lib.validarEtapa1({ nome: 'Ana Lima', whatsapp: '11987654321', email: 'a@b.com.br', cnpj: '11222333000181', produtos: ['link'], consentimento_lgpd: true }).ok);
const confereLib = (corpo, produtos) => libNova && ((produtos || corpo.produtos || []).includes('tef') || libSemTef);

let ok = 0, falhas = 0;
async function t(nome, f) {
  try { await f(); ok++; console.log('ok - ' + nome); } catch (e) { falhas++; console.log('FALHOU - ' + nome + '\n', e && e.stack || e); }
}

// Contexto com o site servido de public/ e tudo de fora bloqueado. chave: undefined = site-config.js real; true/false = simulado.
async function contexto(b, { chave, cookies, webhooks, dados, viewport } = {}) {
  const ctx = await b.newContext({ viewport: viewport || { width: 1280, height: 900 } });
  const reqs = [], gtagJs = [];
  await ctx.route('**/*', async (r) => {
    const u = new URL(r.request().url());
    if (u.origin === BASE) {
      if (u.pathname === '/site-config.js' && (chave !== undefined || cookies !== undefined)) return r.fulfill({ body: 'window.ANTERE_FORM_NOVO = ' + (chave === true) + ';\nwindow.ANTERE_COOKIES = ' + (cookies === true) + ';', contentType: 'application/javascript' });
      let f = u.pathname.slice(1) || 'index.html';
      const arq = path.join(PUB, f);
      if (!fs.existsSync(arq) || fs.statSync(arq).isDirectory()) return r.fulfill({ status: 404, body: fs.readFileSync(path.join(PUB, '404.html')), contentType: 'text/html' });
      const tipo = f.endsWith('.js') ? 'application/javascript' : f.endsWith('.png') ? 'image/png' : 'text/html';
      return r.fulfill({ body: fs.readFileSync(arq), contentType: tipo });
    }
    if (u.hostname === 'www.googletagmanager.com') { gtagJs.push(r.request().frame().url()); return r.fulfill({ body: '', contentType: 'application/javascript' }); }
    if (u.href.startsWith(DADOS)) {
      reqs.push({ url: u.href, metodo: r.request().method() });
      const resp = dados ? dados(u.searchParams) : { status: 404, body: { ok: false } };
      return r.fulfill({ status: resp.status, body: JSON.stringify(resp.body), contentType: 'application/json' });
    }
    if (u.href.startsWith(E1) || u.href.startsWith(E2)) {
      const corpo = JSON.parse(r.request().postData() || '{}'); reqs.push({ url: u.href, corpo });
      const resp = webhooks ? webhooks(u.href, corpo) : { status: 503, body: { ok: false, erro: 'indisponivel' } };
      return r.fulfill({ status: resp.status, body: JSON.stringify(resp.body), contentType: 'application/json' });
    }
    return r.abort();
  });
  return { ctx, reqs, gtagJs };
}
const eventos = (p, nome) => p.evaluate((n) => (window.dataLayer || []).filter(a => a[0] === 'event' && a[1] === n).map(a => a[2] || {}), nome);
const semNavegar = (p) => p.evaluate(() => document.addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault(); }));
const hrefsProposta = (p) => p.$$eval('a', as => as.map(a => a.href).filter(h => /\/form\/proposta|proposta\.html/.test(h)));

(async () => {
  const b = await chromium.launch();

  // ---------------- chave desligada (o estado publicado) ----------------
  await t('site-config.js publicado com a chave do formulário ligada (religada em 17/10/2026, depois do teste final)', async () => {
    const s = fs.readFileSync(path.join(PUB, 'site-config.js'), 'utf8');
    assert.match(s, /^window\.ANTERE_FORM_NOVO = true;/m);
  });
  await t('o HTML de public/ não tem link fixo para o formulário novo (sem JavaScript, os botões caem no formulário antigo; quem troca é a chave)', async () => {
    for (const f of [...PAGINAS, ...LEGAIS, 'proposta.html']) {
      const h = fs.readFileSync(path.join(PUB, f), 'utf8');
      assert.ok(!/<a\b[^>]*href="[^"]*proposta\.html/.test(h), f);
    }
  });
  await t('chave desligada (simulada, o caminho de volta): nenhum botão aponta para o formulário novo; 27 links seguem em /form/proposta com UTM e ref; 1 conversão por clique', async () => {
    const { ctx } = await contexto(b, { chave: false }); let total = 0;
    for (const pg of PAGINAS) {
      const p = await ctx.newPage(); await p.goto(BASE + '/' + pg + UTM); await semNavegar(p);
      assert.strictEqual(await p.evaluate(() => window.ANTERE_FORM_NOVO), false, pg);
      const hs = await hrefsProposta(p);
      assert.ok(hs.length >= 2, pg);
      for (const h of hs) {
        assert.ok(!/proposta\.html/.test(h), pg + ' ' + h);
        const u = new URL(h); assert.strictEqual(u.origin + u.pathname, 'https://raregoat-n8n.cloudfy.live/form/proposta', h);
        assert.strictEqual(u.searchParams.get('ref'), 'site_institucional'); assert.strictEqual(u.searchParams.get('utm_campaign'), 'pagamento_integrado');
      }
      const ls = p.locator('a[href*="/form/proposta"]:visible'), n = await ls.count();
      for (let i = 0; i < n; i++) { const a0 = (await eventos(p, 'conversion')).length; await ls.nth(i).click(); assert.strictEqual((await eventos(p, 'conversion')).length - a0, 1, pg + ' link ' + i); }
      assert.ok((await eventos(p, 'conversion')).every(e => e.send_to === SEND_TO));
      total += hs.length; await p.close();
    }
    assert.strictEqual(total, 27); // 13/12: layout novo em todas as páginas (cabeçalho, menu do celular, rodapé e o botão principal de cada página)
    await ctx.close();
  });
  await t('chave desligada (simulada): /proposta.html leva ao formulário antigo, com as UTM', async () => {
    const { ctx } = await contexto(b, { chave: false }); const p = await ctx.newPage(); let destino = null;
    await p.route('https://raregoat-n8n.cloudfy.live/form/proposta**', r => { destino = r.request().url(); r.abort(); });
    await p.goto(BASE + '/proposta.html' + UTM).catch(() => {}); await p.waitForTimeout(300);
    assert.ok(destino, 'não redirecionou');
    const u = new URL(destino); assert.strictEqual(u.searchParams.get('ref'), 'site_institucional'); assert.strictEqual(u.searchParams.get('utm_source'), 'google');
    await ctx.close();
  });

  // ---------------- chave ligada (simulada) ----------------
  await t('chave ligada (o site-config.js publicado): os 27 links vão para /proposta.html com UTM e ref, e o clique não conta conversão', async () => {
    const { ctx } = await contexto(b); let total = 0;
    for (const pg of PAGINAS) {
      const p = await ctx.newPage(); await p.goto(BASE + '/' + pg + UTM); await semNavegar(p);
      const hs = await hrefsProposta(p);
      for (const h of hs) { const u = new URL(h); assert.strictEqual(u.pathname, '/proposta.html', h); assert.strictEqual(u.searchParams.get('ref'), 'site_institucional'); assert.strictEqual(u.searchParams.get('utm_medium'), 'cpc'); }
      const ls = p.locator('a[href*="proposta.html"]:visible'), n = await ls.count();
      for (let i = 0; i < n; i++) await ls.nth(i).click();
      assert.strictEqual((await eventos(p, 'conversion')).length, 0, pg);
      total += hs.length; await p.close();
    }
    assert.strictEqual(total, 27); // 13/12: layout novo em todas as páginas (cabeçalho, menu do celular, rodapé e o botão principal de cada página)
    await ctx.close();
  });

  // ---------------- formulário (?previa=1, webhooks simulados) ----------------
  const soPdvet = (c) => Array.isArray(c.produtos) && c.produtos.length === 1 && c.produtos[0] === 'pdvet';
  const ordem = ['tef', 'c6pay', 'link', 'pdvet'], adicional = (c) => !soPdvet(c) && (c.produtos || []).includes('pdvet') ? { interesse_adicional: ['pdvet'], url_pdvet: 'https://portal.pdvet.com.br/cadastro' } : {};
  const etapa1Ok = (empresa) => (url, c) => url === E1
    ? (soPdvet(c) ? { status: 200, body: { ok: true, lead_id: 'a'.repeat(24), pedido_token: '', proximo: 'pdvet', url: 'https://portal.pdvet.com.br/cadastro', empresa } }
      : { status: 200, body: { ok: true, lead_id: 'a'.repeat(24), pedido_token: 'b'.repeat(32), proximo: 'etapa2', produtos: ordem.filter(x => (c.produtos || []).includes(x)), empresa, ...adicional(c) } })
    : { status: 200, body: { ok: true, status: 'proposta_enviada', email: c.lead_id ? 'maria@empresa.com.br' : '', escalonar: c.faixa_link === 'acima_10000' } };
  // produtos: lista de tef, c6pay, link e pdvet ('c6pay' sozinho = ['c6pay'])
  async function preencheE1(p, produtos) {
    await p.fill('#f-nome', 'Maria da Silva'); await p.type('#f-whatsapp', '11987654321'); await p.fill('#f-email', 'maria@empresa.com.br');
    await p.type('#f-cnpj', CNPJ.replace(/\D/g, ''));
    for (const v of [].concat(produtos)) await p.check('input[name=produtos][value=' + v + ']');
    if (await p.isVisible('#f-caixas')) await p.fill('#f-caixas', '3');
    await p.check('#f-lgpd');
  }
  const EMP = { cnpj_confirmado: true, razao_social: 'EMPRESA EXEMPLO LTDA', cidade: 'São Paulo', uf: 'SP' };

  await t('formulário: validação na tela antes de enviar (vazio e CNPJ com dígito errado)', async () => {
    const { ctx, reqs } = await contexto(b, { webhooks: etapa1Ok(EMP) }); const p = await ctx.newPage();
    await p.goto(BASE + '/proposta.html?previa=1');
    await p.click('#b1');
    for (const c of ['nome', 'whatsapp', 'email', 'cnpj', 'produtos', 'consentimento_lgpd']) assert.ok((await p.textContent('#e-' + c)).length > 0, c);
    await preencheE1(p, 'c6pay'); await p.fill('#f-cnpj', ''); await p.type('#f-cnpj', '11222333000182'); await p.click('#b1');
    assert.match(await p.textContent('#e-cnpj'), /não batem/);
    assert.strictEqual(await p.inputValue('#f-whatsapp'), '(11) 98765-4321');
    assert.strictEqual(reqs.length, 0);
    await ctx.close();
  });

  await t('formulário: os 4 produtos na etapa 1 → conversão → etapa 2 só com os campos dos produtos escolhidos → tela final', async () => {
    const { ctx, reqs } = await contexto(b, { webhooks: etapa1Ok(EMP), viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    await p.goto(BASE + '/?utm_source=google&utm_medium=cpc&utm_campaign=pagamento_integrado&gclid=XYZ');
    await p.goto(BASE + '/proposta.html?previa=1&ref=site_institucional');
    assert.strictEqual(await p.locator('#wa-float').count(), 0, 'botão flutuante dentro do formulário');
    assert.strictEqual(await p.textContent('.pf-destaque'), 'C6 Pay: crédito a partir de 1,84% (31 dias) e débito a partir de 0,82%. Pix grátis e ilimitado somente no C6 Bank. Nos demais bancos que atendemos, cada um tem a sua condição, e o cliente trata direto com o banco.');
    assert.deepStrictEqual(await p.$$eval('#g-produtos label', ls => ls.map(l => [l.querySelector('input').type, l.querySelector('input').value, l.textContent.trim()])), [
      ['checkbox', 'tef', 'TEF integrado ao caixa'],
      ['checkbox', 'c6pay', 'C6 Pay: crédito a partir de 1,84% (31 dias) e débito a partir de 0,82%'],
      ['checkbox', 'link', 'Link de pagamento / pagamento online'],
      ['checkbox', 'pdvet', 'Sistema PDV (PDVet)']]);
    await preencheE1(p, ['tef', 'c6pay', 'link', 'pdvet']); await p.click('#b1');
    await p.waitForSelector('#pf-e2:not([hidden])');
    const c1 = reqs[0].corpo;
    assert.deepStrictEqual([c1.nome, c1.whatsapp, c1.email, c1.cnpj, c1.caixas, c1.produtos, c1.consentimento_lgpd, c1.website], ['Maria da Silva', '(11) 98765-4321', 'maria@empresa.com.br', '11222333000181', 3, ['tef', 'c6pay', 'link', 'pdvet'], true, '']);
    assert.ok(!('procura' in c1), 'procura deixou de ser mandado (contrato de 17/10)');
    assert.deepStrictEqual([c1.utm_source, c1.utm_medium, c1.utm_campaign, c1.gclid, c1.ref], ['google', 'cpc', 'pagamento_integrado', 'XYZ', 'site_institucional']);
    if (confereLib(c1)) assert.ok(lib.validarEtapa1(c1).ok, JSON.stringify(lib.validarEtapa1(c1)));
    const conv = await eventos(p, 'conversion'); assert.strictEqual(conv.length, 1); assert.strictEqual(conv[0].send_to, SEND_TO);
    assert.strictEqual(await p.textContent('#pf-e2 .eyebrow'), 'Etapa 2 de 2');
    assert.strictEqual(await p.textContent('#v-razao'), 'EMPRESA EXEMPLO LTDA'); assert.strictEqual(await p.textContent('#v-cnpj'), CNPJ); assert.strictEqual(await p.textContent('#v-cidade'), 'São Paulo/SP');
    assert.ok(await p.isHidden('#c-razao'));
    // 17/10: "✓ Dados corretos" (preenchido) e "Corrigir" (contorno), pequenos e lado a lado no celular; sem a pergunta da conta PJ
    const bc = await p.locator('#b-correto').boundingBox(), bk = await p.locator('#b-corrigir').boundingBox();
    assert.strictEqual(await p.textContent('#b-correto'), '✓ Dados corretos'); assert.strictEqual(await p.textContent('#b-corrigir'), 'Corrigir');
    assert.ok(/btn-primary/.test(await p.getAttribute('#b-correto', 'class')) && /btn-ghost/.test(await p.getAttribute('#b-corrigir', 'class')));
    assert.ok(Math.abs(bc.y - bk.y) < 1 && bk.x > bc.x + bc.width - 1, 'lado a lado'); for (const x of [bc, bk]) assert.ok(x.height >= 34 && x.height <= 38, 'altura ' + x.height);
    assert.ok(await p.evaluate(() => [...document.querySelectorAll('#acoes-empresa .btn')].every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().height < 40)), 'quebrou linha');
    assert.strictEqual(await p.locator('input[name=conta_pj_c6]').count(), 0); assert.ok(!/conta PJ|isenta/i.test(await p.textContent('#pf-e2')));
    assert.strictEqual(await p.locator('#pf-e2 input[name=produtos]').count(), 0, 'a etapa 2 não pergunta mais os produtos');
    await p.click('#b-correto'); assert.ok(await p.isVisible('#m-correto'));
    assert.ok(await p.isVisible('#f-sistema') && await p.isVisible('#f-lojas') && await p.isVisible('#c-c6') && await p.isVisible('#c-link'));
    assert.strictEqual(await p.locator('#f-faixa option[value]:not([value=""])').count(), 8);
    await p.click('#b2');
    for (const c of ['sistema_pdv', 'lojas', 'vendas_cartao', 'recebimento', 'faixa_link']) assert.ok((await p.textContent('#e-' + c)).length > 0, c);
    assert.strictEqual(reqs.length, 1);
    await p.fill('#f-sistema', 'PDVet'); await p.fill('#f-lojas', '1'); await p.selectOption('#f-faixa', '201_600'); // 25/12: 1 loja (com 2 ou mais é a tela da rede, AUT-156)
    await p.check('input[name=vendas_cartao][value="8_30mil"]'); await p.check('input[name=recebimento][value=d1]');
    assert.match(await p.textContent('#pf-e2'), /Se você parar aqui, tudo bem: nossa equipe comercial entra em contato para completar\./);
    assert.ok(!/me ligue/i.test(await p.textContent('main')));
    await p.click('#b2'); await p.waitForSelector('#pf-fim:not([hidden])');
    const c2 = reqs[1].corpo;
    assert.deepStrictEqual(c2, { lead_id: 'a'.repeat(24), pedido_token: 'b'.repeat(32), razao_social: 'EMPRESA EXEMPLO LTDA', sistema_pdv: 'PDVet', website: '', lojas: 1, vendas_cartao: '8_30mil', recebimento: 'd1', faixa_link: '201_600' });
    assert.ok(!('conta_pj_c6' in c2), 'conta_pj_c6 saiu do contrato em 17/10');
    if (libNova) assert.ok(lib.validarEtapa2(c2, { lead_id: c2.lead_id, pedido_token: c2.pedido_token, procura: 'proposta', produtos: 'tef,c6pay,link,pdvet' }).ok, JSON.stringify(lib.validarEtapa2(c2, { lead_id: c2.lead_id, pedido_token: c2.pedido_token, procura: 'proposta', produtos: 'tef,c6pay,link,pdvet' })));
    assert.strictEqual(await p.textContent('#pf-fim .pf-titulo'), 'Sua proposta foi enviada.');
    assert.ok(await p.isVisible('#pdvet-adicional'), 'PDVet junto: oferta do portal na tela final'); assert.strictEqual(await p.getAttribute('#l-pdvet-adicional', 'href'), 'https://portal.pdvet.com.br/cadastro');
    assert.strictEqual(await p.textContent('#v-email'), 'maria@empresa.com.br');
    assert.match(await p.textContent('#t-fim'), /Spam e Promoções/);
    assert.strictEqual(await p.textContent('#pf-fim a[data-wa]'), 'Tirar dúvidas no WhatsApp');
    for (const sel of ['#pf-e1 a[data-wa]', '#pf-fim a[data-wa]']) assert.strictEqual(new URL(await p.getAttribute(sel, 'href')).searchParams.get('text'), 'Olá! Vim pelo site da Antere\n\nOrigem: google / cpc / pagamento_integrado', sel);
    assert.strictEqual((await eventos(p, 'conversion')).length, 1, 'a etapa 2 não conta outra conversão');
    await ctx.close();
  });

  await t('formulário (AUT-156, 25/12): rede com 2+ lojas enviadas vê "Nossa equipe vai entrar em contato"; 1 loja, sem TEF, erro ou outro status ficam na tela de hoje', async () => {
    const casos = [
      { nome: 'TEF + PDVet, 3 lojas, escalonar', produtos: ['tef', 'pdvet'], lojas: '3', resp: { status: 200, body: { ok: true, status: 'proposta_enviada', email: 'maria@empresa.com.br', escalonar: true, interesse_adicional: ['pdvet'], url_pdvet: 'https://portal.pdvet.com.br/cadastro' } }, rede: true },
      { nome: 'TEF, 2 lojas', produtos: ['tef'], lojas: '2', resp: { status: 200, body: { ok: true, status: 'proposta_enviada', email: 'maria@empresa.com.br', escalonar: false } }, rede: true },
      { nome: 'TEF, 1 loja', produtos: ['tef'], lojas: '1', resp: { status: 200, body: { ok: true, status: 'proposta_enviada', email: 'maria@empresa.com.br', escalonar: false } }, rede: false },
      { nome: 'link sem TEF, campo escondido com 5', produtos: ['link'], escondido: '5', resp: { status: 200, body: { ok: true, status: 'proposta_enviada', email: 'maria@empresa.com.br', escalonar: false } }, rede: false },
      { nome: 'TEF, 4 lojas, já enviado (409)', produtos: ['tef'], lojas: '4', resp: { status: 409, body: { ok: false, erro: 'ja_enviado', email: 'maria@empresa.com.br' } }, rede: false },
      { nome: 'TEF, 4 lojas, 200 sem status', produtos: ['tef'], lojas: '4', resp: { status: 200, body: { ok: true, email: 'maria@empresa.com.br', escalonar: false } }, rede: false },
    ];
    for (const k of casos) {
      const base = etapa1Ok(EMP), { ctx, reqs } = await contexto(b, { webhooks: (url, c) => url === E1 ? base(url, c) : k.resp }); const p = await ctx.newPage();
      await p.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p, k.produtos); await p.click('#b1'); await p.waitForSelector('#pf-e2:not([hidden])');
      if (k.produtos.includes('tef')) { await p.fill('#f-sistema', 'Linx'); await p.fill('#f-lojas', k.lojas); }
      if (k.escondido) await p.evaluate((v) => { document.getElementById('f-lojas').value = v; }, k.escondido);
      if (k.produtos.includes('link')) await p.selectOption('#f-faixa', 'ate_200');
      await p.click('#b2'); await p.waitForSelector('#pf-fim:not([hidden])', { timeout: 5000 }).catch(async () => { throw new Error(k.nome + ': ' + await p.textContent('#s2') + ' ' + JSON.stringify(reqs.map(r => r.corpo))); });
      const corpo = reqs[1].corpo, txt = await p.textContent('#pf-fim');
      if (k.produtos.includes('tef')) assert.strictEqual(corpo.lojas, Number(k.lojas), k.nome); else assert.ok(!('lojas' in corpo), k.nome);
      if (k.rede) {
        assert.strictEqual(await p.textContent('#pf-fim .pf-titulo'), 'Recebemos seu pedido.', k.nome);
        assert.strictEqual(await p.textContent('#t-fim'), 'Nossa equipe vai entrar em contato.', k.nome);
        assert.ok(await p.isHidden('#t-escalonar'), k.nome + ': vence o escalonar');
        assert.ok(!/enviada|enviamos|e-mail|spam|caixa de entrada/i.test(await p.evaluate(() => document.getElementById('pf-fim').innerText)), k.nome + ': não fala de proposta enviada nem de e-mail');
      } else {
        assert.strictEqual(await p.textContent('#pf-fim .pf-titulo'), 'Sua proposta foi enviada.', k.nome);
        assert.match(txt, /Enviamos para maria@empresa\.com\.br/, k.nome);
      }
      assert.strictEqual(await p.isVisible('#pdvet-adicional'), k.produtos.includes('pdvet'), k.nome + ': PDVet adicional');
      await ctx.close();
    }
  });
  await t('formulário: pelo menos um produto; só PDVet vai ao cadastro da PDVet; PDVet com outro produto vai à etapa 2; a etapa 2 mostra só os campos de cada produto', async () => {
    const { ctx, reqs } = await contexto(b, { webhooks: etapa1Ok(EMP) }); const p = await ctx.newPage();
    await p.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p, []); await p.click('#b1');
    assert.strictEqual(await p.textContent('#e-produtos'), 'Escolha pelo menos uma opção.'); assert.strictEqual(reqs.length, 0);
    await ctx.close();
    // [marcados na tela, produtos enviados, grupos da etapa 2]; marcar C6 Pay marca também o TEF (18/10)
    const casos = [
      [['pdvet'], ['pdvet'], null],
      [['link', 'pdvet'], ['link', 'pdvet'], { tef: false, c6: false, link: true }],
      [['c6pay'], ['tef', 'c6pay'], { tef: true, c6: true, link: false }],
      [['tef'], ['tef'], { tef: true, c6: false, link: false }],
      [['tef', 'pdvet'], ['tef', 'pdvet'], { tef: true, c6: false, link: false }],
      [['link'], ['link'], { tef: false, c6: false, link: true }],
    ];
    for (const [marcados, prods, grupos] of casos) {
      const x = await contexto(b, { webhooks: etapa1Ok(EMP) }); const q = await x.ctx.newPage();
      await q.goto(BASE + '/proposta.html?previa=1'); await preencheE1(q, marcados); await q.click('#b1');
      if (!grupos) { await q.waitForSelector('#pf-pdvet:not([hidden])'); assert.strictEqual(await q.getAttribute('#l-pdvet', 'href'), 'https://portal.pdvet.com.br/cadastro'); }
      else {
        await q.waitForSelector('#pf-e2:not([hidden])');
        assert.deepStrictEqual({ tef: await q.isVisible('#c-tef'), c6: await q.isVisible('#c-c6'), link: await q.isVisible('#c-link') }, grupos, prods.join('+'));
        if (grupos.tef) { await q.fill('#f-sistema', 'Linx'); await q.fill('#f-lojas', '1'); }
        if (grupos.c6) { await q.check('input[name=vendas_cartao][value=ate_8mil]'); await q.check('input[name=recebimento][value=d31]'); }
        if (grupos.link) await q.selectOption('#f-faixa', 'ate_200');
        await q.click('#b2'); await q.waitForSelector('#pf-fim:not([hidden])');
        const c2 = x.reqs[1].corpo, campos = Object.keys(c2).sort();
        const esperados = ['lead_id', 'pedido_token', 'razao_social', 'website'].concat(grupos.tef ? ['lojas', 'sistema_pdv'] : [], grupos.c6 ? ['recebimento', 'vendas_cartao'] : [], grupos.link ? ['faixa_link'] : []).sort();
        assert.deepStrictEqual(campos, esperados, prods.join('+'));
        if (confereLib(c2, prods)) assert.ok(lib.validarEtapa2(c2, { lead_id: c2.lead_id, pedido_token: c2.pedido_token, procura: 'proposta', produtos: prods.join(',') }).ok, prods.join('+'));
        await q.waitForTimeout(50); assert.strictEqual(await q.isVisible('#pdvet-adicional'), prods.includes('pdvet'), 'oferta do PDVet: ' + prods.join('+'));
      }
      assert.deepStrictEqual(x.reqs[0].corpo.produtos, prods); assert.ok(!('procura' in x.reqs[0].corpo));
      assert.strictEqual('caixas' in x.reqs[0].corpo, prods.includes('tef'), 'caixas só com TEF: ' + prods.join('+'));
      if (confereLib(x.reqs[0].corpo)) assert.ok(lib.validarEtapa1(x.reqs[0].corpo).ok, prods.join('+'));
      assert.strictEqual((await eventos(q, 'conversion')).length, 1, 'conversão no envio da etapa 1: ' + prods.join('+'));
      await x.ctx.close();
    }
  });

  await t('formulário: C6 Pay só com TEF (marcar C6 Pay marca o TEF e mostra o aviso; desmarcar o TEF desmarca o C6 Pay); Nº de caixas só com TEF', async () => {
    const { ctx, reqs } = await contexto(b, { webhooks: etapa1Ok(EMP) }); const p = await ctx.newPage();
    await p.goto(BASE + '/proposta.html?previa=1');
    const marcado = (v) => p.isChecked('input[name=produtos][value=' + v + ']');
    assert.ok(await p.isHidden('#c-caixas') && await p.isHidden('#n-c6tef'));
    await p.check('input[name=produtos][value=c6pay]');
    assert.ok(await marcado('tef') && await marcado('c6pay'), 'marcar C6 Pay marca o TEF');
    assert.ok(await p.isVisible('#n-c6tef')); assert.strictEqual(await p.textContent('#n-c6tef'), 'O C6 Pay é oferecido junto com o TEF integrado ao caixa.');
    assert.ok(await p.isVisible('#c-caixas'), 'Nº de caixas aparece com TEF');
    await p.uncheck('input[name=produtos][value=tef]');
    assert.ok(!(await marcado('tef')) && !(await marcado('c6pay')), 'desmarcar o TEF desmarca o C6 Pay');
    assert.ok(await p.isHidden('#n-c6tef') && await p.isHidden('#c-caixas'));
    await p.check('input[name=produtos][value=tef]'); assert.ok(!(await marcado('c6pay')), 'TEF sozinho não marca o C6 Pay'); assert.ok(await p.isVisible('#c-caixas') && await p.isHidden('#n-c6tef'));
    await p.fill('#f-nome', 'Maria da Silva'); await p.type('#f-whatsapp', '11987654321'); await p.fill('#f-email', 'maria@empresa.com.br'); await p.type('#f-cnpj', '11222333000181'); await p.check('#f-lgpd');
    await p.click('#b1'); assert.strictEqual(await p.textContent('#e-caixas'), 'Informe o número de caixas.'); assert.strictEqual(reqs.length, 0, 'com TEF, caixas é obrigatório');
    await p.uncheck('input[name=produtos][value=tef]'); await p.check('input[name=produtos][value=link]'); await p.click('#b1'); await p.waitForSelector('#pf-e2:not([hidden])');
    assert.ok(!('caixas' in reqs[0].corpo), 'sem TEF, caixas não vai');
    assert.ok(await p.isHidden('#c-tef') && await p.isHidden('#f-sistema') && await p.isHidden('#f-lojas'), 'sem TEF, sem sistema PDV e lojas');
    await ctx.close();
  });

  await t('formulário: erro c6pay_sem_tef do n8n (etapa 1 e etapa 2) mostra "O C6 Pay é oferecido junto com o TEF…"', async () => {
    const r422 = { status: 422, body: { ok: false, erro: 'validacao', erros: [{ campo: 'produtos', erro: 'c6pay_sem_tef' }] } };
    const x = await contexto(b, { webhooks: () => r422 }); const p = await x.ctx.newPage();
    await p.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p, ['tef', 'c6pay']); await p.click('#b1');
    await p.waitForFunction(() => document.getElementById('e-produtos').textContent.length > 0);
    assert.strictEqual(await p.textContent('#e-produtos'), 'O C6 Pay é oferecido junto com o TEF integrado ao caixa. Marque também "TEF integrado ao caixa".');
    assert.strictEqual(await p.getAttribute('#g-produtos', 'aria-invalid'), 'true'); assert.strictEqual((await eventos(p, 'conversion')).length, 0);
    await x.ctx.close();
    const y = await contexto(b, { webhooks: (url, c) => url === E1 ? etapa1Ok(EMP)(url, c) : r422 }); const q = await y.ctx.newPage();
    await q.goto(BASE + '/proposta.html?previa=1'); await preencheE1(q, ['tef', 'c6pay']); await q.click('#b1'); await q.waitForSelector('#pf-e2:not([hidden])');
    await q.fill('#f-sistema', 'Linx'); await q.fill('#f-lojas', '1'); await q.check('input[name=vendas_cartao][value=ate_8mil]'); await q.check('input[name=recebimento][value=d31]');
    await q.click('#b2'); await q.waitForFunction(() => /C6 Pay/.test(document.getElementById('s2').textContent));
    assert.strictEqual(await q.textContent('#s2'), 'O C6 Pay é oferecido junto com o TEF integrado ao caixa. Marque também "TEF integrado ao caixa". Volte à etapa 1 para ajustar.');
    await y.ctx.close();
  });

  await t('formulário: tela final mostra o portal da PDVet quando a resposta da etapa 2 traz interesse_adicional e url_pdvet (e não mostra sem eles)', async () => {
    const URL_E2 = 'https://portal.pdvet.com.br/cadastro?origem=antere';
    for (const [prods, comPdvet] of [[['link', 'pdvet'], true], [['link'], false]]) {
      // como o n8n desde 17/10, 16h32: a etapa 1 não traz os campos da PDVet; a etapa 2 traz quando a PDVet veio junto
      const x = await contexto(b, { webhooks: (url, c) => url === E1
        ? { status: 200, body: { ok: true, lead_id: 'a'.repeat(24), pedido_token: 'b'.repeat(32), proximo: 'etapa2', produtos: prods, empresa: EMP } }
        : { status: 200, body: { ok: true, status: 'proposta_enviada', email: 'maria@empresa.com.br', escalonar: false, ...(comPdvet ? { interesse_adicional: ['pdvet'], url_pdvet: URL_E2 } : {}) } } });
      const p = await x.ctx.newPage(); await p.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p, prods); await p.click('#b1');
      await p.waitForSelector('#pf-e2:not([hidden])'); await p.selectOption('#f-faixa', 'ate_200'); await p.click('#b2'); await p.waitForSelector('#pf-fim:not([hidden])');
      assert.strictEqual(await p.textContent('#pf-fim .pf-titulo'), 'Sua proposta foi enviada.');
      assert.strictEqual(await p.isVisible('#pdvet-adicional'), comPdvet, prods.join('+'));
      if (comPdvet) { assert.strictEqual(await p.getAttribute('#l-pdvet-adicional', 'href'), URL_E2); assert.strictEqual(await p.textContent('#l-pdvet-adicional'), 'Continuar no site da PDVet'); }
      await x.ctx.close();
    }
  });

  await t('formulário: CNPJ não consultado pede a razão social digitada; "Corrigir" abre o campo', async () => {
    const { ctx, reqs } = await contexto(b, { webhooks: etapa1Ok({ cnpj_confirmado: false, razao_social: '', cidade: '', uf: '' }) }); const p = await ctx.newPage();
    await p.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p, ['link']); await p.click('#b1'); await p.waitForSelector('#pf-e2:not([hidden])');
    assert.ok(await p.isHidden('#bloco-empresa')); assert.ok(await p.isVisible('#f-razao'));
    assert.ok(await p.isHidden('#c-tef')); await p.selectOption('#f-faixa', 'acima_10000');
    await p.click('#b2'); assert.strictEqual(await p.textContent('#e-razao_social'), 'Informe a razão social.'); assert.strictEqual(reqs.length, 1);
    await p.fill('#f-razao', 'Minha Empresa Ltda'); await p.click('#b2'); await p.waitForSelector('#pf-fim:not([hidden])');
    assert.strictEqual(reqs[1].corpo.razao_social, 'Minha Empresa Ltda'); assert.ok(!('conta_pj_c6' in reqs[1].corpo)); assert.ok(!('vendas_cartao' in reqs[1].corpo)); assert.ok(await p.isVisible('#t-escalonar'));
    await ctx.close();
    const x = await contexto(b, { webhooks: etapa1Ok(EMP) }); const p2 = await x.ctx.newPage();
    await p2.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p2, ['tef', 'c6pay']); await p2.click('#b1'); await p2.waitForSelector('#pf-e2:not([hidden])');
    await p2.click('#b-corrigir'); assert.ok(await p2.isVisible('#f-razao')); await p2.fill('#f-razao', 'Nome Corrigido SA');
    await p2.fill('#f-sistema', 'Linx'); await p2.fill('#f-lojas', '1'); await p2.check('input[name=vendas_cartao][value=ate_8mil]'); await p2.check('input[name=recebimento][value=d31]');
    await p2.click('#b2'); await p2.waitForSelector('#pf-fim:not([hidden])'); assert.strictEqual(x.reqs[1].corpo.razao_social, 'Nome Corrigido SA'); assert.ok(!('faixa_link' in x.reqs[1].corpo));
    await x.ctx.close();
  });

  await t('formulário PDVet: tela "Seu contato está registrado" com o botão para o portal da PDVet; 1 conversão', async () => {
    const { ctx } = await contexto(b, { webhooks: etapa1Ok(EMP) }); const p = await ctx.newPage();
    await p.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p, 'pdvet'); await p.click('#b1'); await p.waitForSelector('#pf-pdvet:not([hidden])');
    assert.strictEqual(await p.textContent('#pf-pdvet .pf-titulo'), 'Seu contato está registrado.');
    assert.match(await p.textContent('#pf-pdvet'), /Para conhecer e contratar o sistema PDV, continue no formulário da PDVet\./);
    assert.strictEqual(await p.textContent('#l-pdvet'), 'Continuar no site da PDVet'); assert.strictEqual(await p.getAttribute('#l-pdvet', 'href'), 'https://portal.pdvet.com.br/cadastro');
    assert.strictEqual((await eventos(p, 'conversion')).length, 1);
    await ctx.close();
  });

  await t('formulário: 422 marca os campos de erros[]; 503 mostra a mensagem; nenhum erro conta conversão', async () => {
    let modo = 422;
    const { ctx } = await contexto(b, { webhooks: () => modo === 422 ? { status: 422, body: { ok: false, erro: 'validacao', erros: [{ campo: 'email', erro: 'invalido' }, { campo: 'cnpj', erro: 'invalido' }] } } : { status: 503, body: { ok: false, erro: 'indisponivel', mensagem: 'Sistema em manutenção. Tente de novo em alguns minutos.' } } });
    const p = await ctx.newPage(); await p.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p, 'c6pay'); await p.click('#b1');
    await p.waitForFunction(() => document.getElementById('e-email').textContent.length > 0);
    assert.strictEqual(await p.getAttribute('#f-email', 'aria-invalid'), 'true'); assert.strictEqual(await p.getAttribute('#f-cnpj', 'aria-invalid'), 'true');
    modo = 503; await p.click('#b1'); await p.waitForFunction(() => document.getElementById('s1').textContent.includes('manutenção'));
    assert.strictEqual((await eventos(p, 'conversion')).length, 0); assert.ok(await p.isVisible('#pf-e1'));
    await ctx.close();
  });

  await t('formulário: tema claro em todas as telas e estados (sem fundo escuro, contraste ≥ 4,5, controles nativos claros), com o aparelho em modo claro ou escuro', async () => {
    // o ponteiro sai da tela antes de medir: o estado de "passar o mouse" de um botão não é o tema da página
    const auditar = async (p, nome) => { await p.mouse.move(0, 0); await p.waitForTimeout(250); return medir(p, nome); };
    const medir = (p, nome) => p.evaluate((nome) => {
      const rgb = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(',').map(parseFloat); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
      const lum = (c) => { const f = (x) => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
      const fundo = (el) => { const pilha = []; for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c.a > 0) pilha.push(c); if (c && c.a >= 1) break; }
        let r = pilha.length && pilha[pilha.length - 1].a >= 1 ? pilha.pop() : { r: 255, g: 255, b: 255 }; while (pilha.length) { const c = pilha.pop(); r = { r: c.r * c.a + r.r * (1 - c.a), g: c.g * c.a + r.g * (1 - c.a), b: c.b * c.a + r.b * (1 - c.a) }; } return r; };
      const prob = [];
      for (const el of document.querySelectorAll('main *')) {
        const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
        if (!r.width || !r.height || cs.visibility === 'hidden' || el.closest('[hidden]') || el.closest('.hp')) continue;
        const bg = fundo(el), Lb = lum(bg);
        if (Lb < 0.6 && !el.closest('.btn-primary')) prob.push(nome + ': fundo escuro em ' + el.tagName + '#' + el.id);
        if (['INPUT', 'SELECT'].includes(el.tagName) && !/^light$/.test(cs.colorScheme.trim())) prob.push(nome + ': controle escuro ' + el.tagName + '#' + el.id);
        const texto = ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || ['INPUT', 'SELECT'].includes(el.tagName)) && !['radio', 'checkbox'].includes(el.type);
        if (texto) { const c = rgb(cs.color), t = { r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a) }; const L = lum(t), cr = (Math.max(L, Lb) + .05) / (Math.min(L, Lb) + .05);
          if (cr < 4.5) prob.push(nome + ': contraste ' + cr.toFixed(2) + ' em ' + el.tagName + '#' + el.id + ' "' + (el.innerText || '').slice(0, 30) + '"'); }
      }
      return prob;
    }, nome);
    const probs = [];
    for (const colorScheme of ['light', 'dark']) {
      let modo = 'etapa2';
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme });
      await ctx.route('**/*', async (r) => {
        const u = new URL(r.request().url());
        if (u.origin === BASE) { const f = u.pathname.slice(1) || 'index.html'; return r.fulfill({ body: fs.readFileSync(path.join(PUB, f)), contentType: f.endsWith('.js') ? 'application/javascript' : 'text/html' }); }
        if (u.href.startsWith(E1) || u.href.startsWith(E2)) { await new Promise(z => setTimeout(z, 300)); const c = JSON.parse(r.request().postData() || '{}');
          const resp = u.href.startsWith(E1) && modo === '422' ? { status: 422, body: { ok: false, erro: 'validacao', erros: [{ campo: 'email', erro: 'dominio_sem_email', sugestao: 'empresa.com.br' }] } } : etapa1Ok(EMP)(u.href.startsWith(E1) ? E1 : E2, c);
          return r.fulfill({ status: resp.status, body: JSON.stringify(resp.body), contentType: 'application/json' }); }
        return r.abort();
      });
      const p = await ctx.newPage(); const nome = (n) => colorScheme + '/' + n;
      const abre = async () => { await p.goto(BASE + '/proposta.html?previa=1'); await p.evaluate(() => sessionStorage.clear()); await p.goto(BASE + '/proposta.html?previa=1'); };
      await abre(); probs.push(...await auditar(p, nome('etapa 1')));
      await p.click('#b1'); probs.push(...await auditar(p, nome('erros da etapa 1')));
      await abre(); await p.fill('#f-email', 'maria@gmial.com'); await p.locator('#f-email').blur(); probs.push(...await auditar(p, nome('você quis dizer')));
      await abre(); modo = '422'; await preencheE1(p, 'c6pay'); await p.click('#b1'); await p.waitForTimeout(80); probs.push(...await auditar(p, nome('carregando etapa 1')));
      await p.waitForFunction(() => document.getElementById('e-email').textContent.length > 0); probs.push(...await auditar(p, nome('422')));
      await abre(); modo = 'pdvet'; await preencheE1(p, 'pdvet'); await p.click('#b1'); await p.waitForSelector('#pf-pdvet:not([hidden])'); probs.push(...await auditar(p, nome('PDVet')));
      await abre(); modo = 'etapa2'; await preencheE1(p, ['tef', 'c6pay', 'link']); await p.click('#b1'); await p.waitForSelector('#pf-e2:not([hidden])');
      probs.push(...await auditar(p, nome('etapa 2')));
      await p.click('#b2'); probs.push(...await auditar(p, nome('erros da etapa 2'))); await p.click('#b-corrigir'); probs.push(...await auditar(p, nome('corrigir')));
      await p.fill('#f-sistema', 'PDVet'); await p.fill('#f-lojas', '2'); await p.selectOption('#f-faixa', '201_600'); await p.check('input[name=vendas_cartao][value="8_30mil"]'); await p.check('input[name=recebimento][value=d1]');
      await p.click('#b2'); await p.waitForTimeout(80); probs.push(...await auditar(p, nome('carregando etapa 2')));
      await p.waitForSelector('#pf-fim:not([hidden])'); probs.push(...await auditar(p, nome('tela final')));
      await ctx.close();
    }
    assert.deepStrictEqual(probs, []);
  });

  // ---------------- e-mail (proposta_formulario_email_1610) ----------------
  const LID = 'c'.repeat(24), TK = 'd'.repeat(32);
  await t('e-mail: "Você quis dizer …?" para erros comuns (gmial.com, hotmial.com, gmail.com.br…); sem pergunta para olive.com e domínio de empresa (regra de 16/10: 1 letra até 5, 2 acima, mesma 1ª letra)', async () => {
    const { ctx } = await contexto(b); const p = await ctx.newPage(); await p.goto(BASE + '/proposta.html?previa=1');
    const casos = { 'maria@gmial.com': 'maria@gmail.com', 'maria@gmail.con': 'maria@gmail.com', 'ana@hotmial.com': 'ana@hotmail.com', 'ana@outlok.com': 'ana@outlook.com', 'jo@gmail.com.br': 'jo@gmail.com', 'jo@yaho.com.br': 'jo@yahoo.com.br', 'jo@gmal.com': 'jo@gmail.com', 'jo@gmai.com': 'jo@gmail.com', 'jo@hotmal.com': 'jo@hotmail.com', 'a@yhaoo.com': 'a@yahoo.com', 'jo@outllok.com': 'jo@outlook.com' };
    for (const [de, para] of Object.entries(casos)) { await p.fill('#f-email', de); await p.locator('#f-email').blur(); assert.ok(await p.isVisible('#sug-email'), de); assert.strictEqual(await p.textContent('#sug-texto'), para, de); }
    for (const ok of ['maria@gmail.com', 'compras@empresaexemplo.com.br', 'jo@yahoo.com.br', 'x@terra.com.br', 'jo@uol.com', 'contato@olive.com', 'a@blive.com', 'a@gmaxyz.com']) { await p.fill('#f-email', ok); await p.locator('#f-email').blur(); assert.ok(await p.isHidden('#sug-email'), ok); }
    await ctx.close();
  });
  await t('e-mail: a sugestão não troca sozinha; envio com erro comum espera a resposta; "Sim, trocar" e "Não, está certo" seguem', async () => {
    const { ctx, reqs } = await contexto(b, { webhooks: etapa1Ok(EMP) }); const p = await ctx.newPage();
    await p.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p, 'pdvet'); await p.fill('#f-email', 'maria@gmial.com');
    await p.click('#b1'); assert.ok(await p.isVisible('#sug-email')); assert.strictEqual(reqs.length, 0, 'enviou sem a resposta do lead');
    assert.strictEqual(await p.inputValue('#f-email'), 'maria@gmial.com', 'trocou sozinho');
    await p.click('#sug-sim'); assert.strictEqual(await p.inputValue('#f-email'), 'maria@gmail.com');
    await p.click('#b1'); await p.waitForSelector('#pf-pdvet:not([hidden])'); assert.strictEqual(reqs[0].corpo.email, 'maria@gmail.com');
    assert.ok(!('email_alterado' in reqs[0].corpo) && !('lead_id_cadastro' in reqs[0].corpo), 'campos de cadastro sem link de lote');
    await ctx.close();
    const x = await contexto(b, { webhooks: etapa1Ok(EMP) }); const p2 = await x.ctx.newPage();
    await p2.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p2, 'pdvet'); await p2.fill('#f-email', 'jo@gmial.com');
    await p2.click('#b1'); await p2.click('#sug-nao'); await p2.click('#b1'); await p2.waitForSelector('#pf-pdvet:not([hidden])');
    assert.strictEqual(x.reqs[0].corpo.email, 'jo@gmial.com');
    await x.ctx.close();
  });
  await t('e-mail: 422 dominio_sem_email mostra "Esse endereço não recebe e-mail…" e a sugestão do servidor', async () => {
    const { ctx, reqs } = await contexto(b, { webhooks: () => ({ status: 422, body: { ok: false, erro: 'validacao', erros: [{ campo: 'email', erro: 'dominio_sem_email', sugestao: 'empresa.com.br' }] } }) });
    const p = await ctx.newPage(); await p.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p, 'c6pay'); await p.fill('#f-email', 'compras@empesa.com.br'); await p.click('#b1');
    await p.waitForFunction(() => document.getElementById('e-email').textContent.length > 0);
    assert.strictEqual(await p.textContent('#e-email'), 'Esse endereço não recebe e-mail. Confira o que vem depois do @.');
    assert.strictEqual(await p.getAttribute('#f-email', 'aria-invalid'), 'true');
    assert.strictEqual(await p.textContent('#sug-texto'), 'compras@empresa.com.br'); assert.strictEqual(reqs.length, 1);
    assert.strictEqual((await eventos(p, 'conversion')).length, 0);
    await ctx.close();
  });
  await t('e-mail: link com lead_id e token abre com nome e e-mail cadastrados, limpa a URL e manda email_alterado', async () => {
    const dados = (sp) => sp.get('lead_id') === LID && sp.get('token') === TK ? { status: 200, body: { email: 'contato@empresa.com.br', nome_contato: 'Carla Souza', empresa: 'EMPRESA EXEMPLO LTDA' } } : { status: 404, body: { ok: false } };
    for (const [novo, alterado] of [[null, false], ['carla@gmail.com', true]]) {
      const { ctx, reqs } = await contexto(b, { webhooks: etapa1Ok(EMP), dados }); const p = await ctx.newPage();
      await p.goto(BASE + '/proposta.html?previa=1&utm_source=lote&lead_id=' + LID + '&token=' + TK);
      await p.waitForFunction(() => document.getElementById('f-email').value !== '');
      assert.strictEqual(await p.inputValue('#f-email'), 'contato@empresa.com.br'); assert.strictEqual(await p.inputValue('#f-nome'), 'Carla Souza');
      const u = new URL(p.url()); assert.ok(!u.searchParams.has('lead_id') && !u.searchParams.has('token'), p.url()); assert.strictEqual(u.searchParams.get('utm_source'), 'lote');
      assert.strictEqual(reqs[0].metodo, 'GET');
      await p.type('#f-whatsapp', '11987654321'); await p.type('#f-cnpj', '11222333000181'); await p.check('input[name=produtos][value=pdvet]'); await p.check('#f-lgpd');
      if (novo) await p.fill('#f-email', novo);
      await p.click('#b1'); await p.waitForSelector('#pf-pdvet:not([hidden])');
      const c = reqs[1].corpo;
      assert.deepStrictEqual([c.lead_id_cadastro, c.token_cadastro, c.email_alterado, c.email, c.utm_source], [LID, TK, alterado, novo || 'contato@empresa.com.br', 'lote']);
      if (confereLib(c)) assert.ok(lib.validarEtapa1(c).ok);
      await ctx.close();
    }
    const { ctx, reqs } = await contexto(b, { webhooks: etapa1Ok(EMP), dados }); const p = await ctx.newPage();
    await p.goto(BASE + '/proposta.html?previa=1&lead_id=' + LID + '&token=' + 'e'.repeat(32)); await p.waitForTimeout(300);
    assert.strictEqual(await p.inputValue('#f-email'), ''); await preencheE1(p, 'pdvet'); await p.click('#b1'); await p.waitForSelector('#pf-pdvet:not([hidden])');
    assert.ok(!('lead_id_cadastro' in reqs[1].corpo), 'token inválido não manda os campos de cadastro');
    await ctx.close();
  });

  // ---------------- WhatsApp ----------------
  await t('WhatsApp (13/12): nas 7 páginas, link secundário (sem bolha) com a mensagem e a origem; nas legais, a bolha de antes; clique vira whatsapp_click, sem conversão', async () => {
    const { ctx } = await contexto(b);
    for (const pg of [...PAGINAS, ...LEGAIS]) {
      const p = await ctx.newPage(); await p.goto(BASE + '/' + pg + UTM); await semNavegar(p);
      const legal = pg.startsWith('legal/');
      assert.strictEqual(await p.locator('#wa-float').count(), legal ? 1 : 0, pg + ': bolha');
      const f = legal ? p.locator('#wa-float') : p.locator('a[data-wa]:visible').first();
      const u = new URL(await f.getAttribute('href'));
      assert.strictEqual(u.origin + u.pathname, 'https://wa.me/5511955032670');
      assert.strictEqual(u.searchParams.get('text'), 'Olá! Vim pelo site da Antere\n\nOrigem: google / cpc / pagamento_integrado', pg);
      await f.click();
      const ev = await eventos(p, 'whatsapp_click'); assert.strictEqual(ev.length, 1, pg); assert.strictEqual(ev[0].utm_campaign, 'pagamento_integrado');
      assert.strictEqual((await eventos(p, 'conversion')).length, 0, pg);
      await p.close();
    }
    await ctx.close();
  });

  await t('cookies: site-config.js publicado com a chave do aviso ligada (17/10/2026, Consent Mode v2)', async () => {
    assert.match(fs.readFileSync(path.join(PUB, 'site-config.js'), 'utf8'), /^window\.ANTERE_COOKIES = true;/m);
    assert.match(fs.readFileSync(path.join(SRC, 'componentes.py'), 'utf8'), /^window\.ANTERE_COOKIES = true;/m, 'gerador igual ao publicado');
  });
  await t('cookies desligado (simulado, o caminho de volta): nada muda (tag carrega em toda página sem clique, sem faixa, sem link de preferências, nada guardado)', async () => {
    const { ctx, gtagJs } = await contexto(b, { chave: true, cookies: false, viewport: { width: 390, height: 844 } });
    for (const pg of [...PAGINAS, ...LEGAIS, 'proposta.html?previa=1']) {
      const p = await ctx.newPage(); const antes = gtagJs.length;
      await p.goto(BASE + '/' + pg); await p.waitForTimeout(100);
      assert.strictEqual(await p.evaluate(() => window.ANTERE_COOKIES), false, pg);
      assert.strictEqual(gtagJs.length - antes, 1, 'gtag.js em ' + pg);
      assert.ok(await p.evaluate(() => window.dataLayer.some(a => a[0] === 'config' && a[1] === 'AW-18479570694')), pg);
      assert.strictEqual(await p.locator('#cookie-faixa, #cookie-preferencias').count(), 0, pg);
      assert.strictEqual(await p.evaluate(() => window.localStorage.getItem('antere_cookies')), null, pg);
      assert.strictEqual(await p.evaluate(() => window.dataLayer.filter(a => a[0] === 'consent' || (a[0] === 'set' && a[1] === 'ads_data_redaction')).length), 0, 'consentimento enviado com o aviso desligado: ' + pg);
      assert.strictEqual(await p.evaluate(() => document.body.classList.contains('cookies-aberto')), false, pg);
      if (await p.locator('#wa-float').count()) assert.strictEqual(await p.evaluate(() => getComputedStyle(document.getElementById('wa-float')).bottom), '16px', pg);
      await p.close();
    }
    await ctx.close();
  });
  const consent = (p) => p.evaluate(() => window.dataLayer.filter(a => a[0] === 'consent').map(a => [a[1], a[2]]));
  const NEG = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }, LIB = { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' };
  await t('cookies ligado (Consent Mode v2, simulado): a tag carrega com os 3 consentimentos negados antes do config; faixa e link da política; Recusar mantém negado', async () => {
    const { ctx, gtagJs } = await contexto(b, { cookies: true, viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage(); await p.goto(BASE + '/como-funciona.html'); await p.waitForTimeout(100);
    assert.ok(await p.isVisible('#cookie-faixa'));
    assert.strictEqual(await p.getAttribute('#cookie-faixa a', 'href'), 'https://legal.antere.com.br/privacidade.html');
    assert.strictEqual(await p.textContent('#cookie-aceitar'), 'Aceitar'); assert.strictEqual(await p.textContent('#cookie-recusar'), 'Recusar');
    assert.strictEqual(gtagJs.length, 1, 'a tag carrega mesmo sem escolha');
    const ordem = await p.evaluate(() => window.dataLayer.map(a => a[0] + (a[0] === 'consent' ? ':' + a[1] : '')));
    assert.ok(ordem.indexOf('consent:default') >= 0 && ordem.indexOf('consent:default') < ordem.indexOf('config'), ordem.join(','));
    assert.deepStrictEqual(await consent(p), [['default', NEG]]);
    assert.ok(await p.evaluate(() => window.dataLayer.some(a => a[0] === 'set' && a[1] === 'ads_data_redaction' && a[2] === true)));
    if (await p.$('#wa-float')) { const fb = await p.evaluate(() => document.getElementById('wa-float').getBoundingClientRect().bottom), cf = await p.evaluate(() => document.getElementById('cookie-faixa').getBoundingClientRect().top); assert.ok(fb <= cf, 'WhatsApp por baixo da faixa'); } // 13/12: as 7 páginas não têm mais a bolha
    await p.click('#cookie-recusar');
    assert.ok(await p.isHidden('#cookie-faixa')); assert.strictEqual(JSON.parse(await p.evaluate(() => localStorage.getItem('antere_cookies'))).escolha, 'recusado');
    assert.deepStrictEqual(await consent(p), [['default', NEG], ['update', NEG]]);
    for (const pg of ['sobre.html', 'proposta.html?previa=1', 'legal/termos.html']) { await p.goto(BASE + '/' + pg); await p.waitForTimeout(100); assert.strictEqual(await p.locator('#cookie-faixa').count(), 0, pg); assert.deepStrictEqual(await consent(p), [['default', NEG]], pg); }
    await ctx.close();
  });
  await t('cookies ligado (Consent Mode v2, simulado): Aceitar libera os 3 consentimentos na hora e nas próximas páginas; "Preferências de cookies" permite voltar atrás', async () => {
    const { ctx, gtagJs } = await contexto(b, { cookies: true });
    const p = await ctx.newPage(); await p.goto(BASE + '/calculadora.html'); await p.waitForTimeout(100);
    await p.click('#cookie-aceitar');
    assert.deepStrictEqual(await consent(p), [['default', NEG], ['update', LIB]]); assert.ok(await p.isHidden('#cookie-faixa'));
    assert.ok(await p.evaluate(() => window.dataLayer.some(a => a[0] === 'set' && a[1] === 'ads_data_redaction' && a[2] === false)));
    await p.goto(BASE + '/contato.html'); await p.waitForTimeout(100);
    assert.deepStrictEqual(await consent(p), [['default', LIB]]); assert.strictEqual(await p.locator('#cookie-faixa').count(), 0);
    await p.click('#cookie-preferencias'); assert.ok(await p.isVisible('#cookie-faixa'));
    await p.click('#cookie-recusar'); assert.deepStrictEqual(await consent(p), [['default', LIB], ['update', NEG]]);
    await p.goto(BASE + '/index.html'); await p.waitForTimeout(100); assert.deepStrictEqual(await consent(p), [['default', NEG]]);
    assert.strictEqual(gtagJs.length, 3, 'a tag carrega em todas as páginas');
    await ctx.close();
  });

  // ---------------- nome ----------------
  await t('cookies ligado (o site-config.js publicado): faixa em todas as páginas e nas legais, com a política; depois do Recusar não pergunta de novo; WhatsApp e formulário (etapas 1 e 2, conversão) funcionam', async () => {
    const { ctx, reqs, gtagJs } = await contexto(b, { webhooks: etapa1Ok(EMP), viewport: { width: 390, height: 844 } });
    for (const pg of [...PAGINAS, ...LEGAIS, 'proposta.html']) {
      const p = await ctx.newPage(); await p.goto(BASE + '/' + pg); await p.waitForTimeout(100);
      assert.strictEqual(await p.evaluate(() => window.ANTERE_COOKIES), true, pg);
      assert.ok(await p.isVisible('#cookie-faixa'), pg); assert.strictEqual(await p.getAttribute('#cookie-faixa a', 'href'), 'https://legal.antere.com.br/privacidade.html', pg);
      assert.deepStrictEqual(await consent(p), [['default', NEG]], pg);
      if (await p.locator('#wa-float').count()) { const fb = await p.evaluate(() => document.getElementById('wa-float').getBoundingClientRect().bottom), cf = await p.evaluate(() => document.getElementById('cookie-faixa').getBoundingClientRect().top); assert.ok(fb <= cf, 'WhatsApp por baixo da faixa: ' + pg); }
      await p.close();
    }
    assert.strictEqual(gtagJs.length, PAGINAS.length + LEGAIS.length + 1, 'a tag carrega em toda página, com os anúncios negados');
    const p = await ctx.newPage(); await p.goto(BASE + '/como-funciona.html' + UTM); await p.waitForTimeout(100);
    await p.click('#cookie-recusar'); assert.ok(await p.isHidden('#cookie-faixa'));
    assert.strictEqual(JSON.parse(await p.evaluate(() => localStorage.getItem('antere_cookies'))).escolha, 'recusado');
    assert.deepStrictEqual(await consent(p), [['default', NEG], ['update', NEG]]);
    // WhatsApp com "Recusar": link, mensagem com a origem e o evento whatsapp_click
    await semNavegar(p); const f = p.locator('a[data-wa]:visible').first(); // 13/12: link secundário no lugar da bolha
    const u = new URL(await f.getAttribute('href')); assert.strictEqual(u.origin + u.pathname, 'https://wa.me/5511955032670');
    assert.strictEqual(u.searchParams.get('text'), 'Olá! Vim pelo site da Antere\n\nOrigem: google / cpc / pagamento_integrado');
    await f.click(); const ev = await eventos(p, 'whatsapp_click'); assert.strictEqual(ev.length, 1);
    for (const pg of ['sobre.html', 'legal/termos.html']) { await p.goto(BASE + '/' + pg); await p.waitForTimeout(100); assert.strictEqual(await p.locator('#cookie-faixa').count(), 0, 'perguntou de novo: ' + pg); assert.deepStrictEqual(await consent(p), [['default', NEG]], pg); }
    // formulário com "Recusar" (chave do formulário publicada, sem ?previa=1): etapa 1, conversão, etapa 2, tela final
    await p.goto(BASE + '/proposta.html?ref=site_institucional'); await p.waitForTimeout(100);
    assert.strictEqual(await p.locator('#cookie-faixa').count(), 0); assert.deepStrictEqual(await consent(p), [['default', NEG]]);
    await preencheE1(p, ['tef']); await p.click('#b1'); await p.waitForSelector('#pf-e2:not([hidden])');
    assert.deepStrictEqual(reqs[0].corpo.produtos, ['tef']); assert.strictEqual(reqs[0].corpo.utm_campaign, 'pagamento_integrado');
    const conv = await eventos(p, 'conversion'); assert.strictEqual(conv.length, 1); assert.strictEqual(conv[0].send_to, SEND_TO);
    await p.fill('#f-sistema', 'Linx'); await p.fill('#f-lojas', '1'); await p.click('#b2'); await p.waitForSelector('#pf-fim:not([hidden])');
    assert.strictEqual(reqs.length, 2); assert.strictEqual(reqs[1].corpo.sistema_pdv, 'Linx');
    assert.strictEqual(await p.textContent('#pf-fim .pf-titulo'), 'Sua proposta foi enviada.');
    assert.strictEqual(new URL(await p.getAttribute('#pf-fim a[data-wa]', 'href')).origin, 'https://wa.me');
    await ctx.close();
  });
  await t('rodapé (05/11): "Política de Privacidade" e "Termos de Serviço" (13/12 23h; era "Termos de uso") nas 7 páginas, no formulário e no 404, para legal.antere.com.br; frase da LGPD com o link da política', async () => {
    for (const pg of [...PAGINAS, 'proposta.html']) {
      const s = fs.readFileSync(path.join(PUB, pg), 'utf8'), rod = s.slice(s.indexOf('<footer'));
      assert.ok(rod.includes('<a href="https://legal.antere.com.br/privacidade.html">Política de Privacidade</a>\n    <a href="https://legal.antere.com.br/termos.html">Termos de Serviço</a>\n    ' + IG), pg);
      assert.ok(rod.includes('<div class="legal">' + MARCA + ' Tratamos seus dados conforme a LGPD e a nossa <a href="https://legal.antere.com.br/privacidade.html">Política de Privacidade</a>.</div>'), pg);
      assert.ok(!/exclusivamente para elaborar/.test(s), pg);
    }
  });
  await t('Pix (regra de 13/12: grátis e ilimitado somente no C6 Bank; nos demais bancos, condição de cada banco) e Instagram no rodapé (11/12)', async () => {
    const ler = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
    const todas = [...PAGINAS, ...LEGAIS, 'proposta.html'];
    for (const f of todas) {
      const h = ler(f);
      assert.ok(!/condições reais C6 Pay|PIX grátis pela conta C6 Bank|política vigente do C6 Bank|aproximação, PIX e link|0,82% e Pix grátis/.test(h), f + ': Pix ligado ao C6 Pay ou a condição');
      assert.strictEqual(h.split(IG).length - 1, 1, f + ': um link do Instagram');
    }
    assert.ok(ler('proposta.html').includes('<p class="pf-destaque">C6 Pay: crédito a partir de 1,84% (31 dias) e débito a partir de 0,82%. Pix grátis e ilimitado somente no C6 Bank. Nos demais bancos que atendemos, cada um tem a sua condição, e o cliente trata direto com o banco.</p>'));
    assert.ok(ler('proposta.html').includes('content="C6 Pay: crédito a partir de 1,84% (31 dias) e débito a partir de 0,82%. Pix grátis e ilimitado somente no C6 Bank."'));
    const calc = ler('calculadora.html');
    assert.ok(calc.includes('content="Simule quanto sua empresa economiza com as taxas do C6 Pay e o Pix grátis e ilimitado somente no C6 Bank, comparando com o que paga hoje."'));
    assert.ok(calc.includes('Compare o que você paga hoje com as taxas do C6 Pay. É só uma simulação: nada é enviado.'));
    assert.ok(calc.includes('<p class="publico">Pix grátis e ilimitado somente no C6 Bank. Nos demais bancos que atendemos, cada um tem a sua condição, e o cliente trata direto com o banco.</p>') && calc.includes('<b>Pix</b><label for="fatPix">Recebido no mês'));
    // 13/12: a página inicial redesenhada traz a regra do Pix na linha "Pix" e o C6 Pay sem o Pix
    assert.ok(ler('index.html').includes('<b>Pix</b><span class="txt">Pix grátis e ilimitado somente no C6 Bank. Nos demais bancos que atendemos, cada um tem a sua condição, e o cliente trata direto com o banco.'));
    assert.ok(ler('index.html').includes('<b>C6 Pay</b><span class="txt">Cartão, voucher, aproximação e link,'));
    const sol = ler('solucoes.html');
    assert.ok(sol.includes('<li>Cartão, voucher, aproximação e link</li>') && sol.includes('Conta empresarial com Pix e boletos'));
    assert.ok(sol.includes('<li>Pix grátis e ilimitado somente no C6 Bank. Nos demais bancos que atendemos, cada um tem a sua condição, e o cliente trata direto com o banco.</li>'), 'Pix em Soluções');
    for (const f of PAGINAS) assert.ok(!/como em qualquer banco|terminais (e caixas )?ilimitados|caixas ilimitados/i.test(ler(f)), f + ': Pix e terminais');
  });

  await t('página inicial redesenhada (SIT-05, 13/12): slogan, botões, cores, Pix, pendências e mini simulação igual à calculadora', async () => {
    const h = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
    assert.ok(h.includes('<h1>Automação comercial, do caixa ao pagamento.</h1>'), 'slogan é o título');
    assert.ok(!/data-theme="dark"/.test(h.slice(0, 200)) && !/prefers-color-scheme:\s*dark/.test(h), 'sempre claro (13/12 17h20): sem tema escuro');
    assert.ok(h.includes('<meta name="color-scheme" content="light">') && /color-scheme:light/.test(h), 'color-scheme: light');
    assert.ok(!/gradient/i.test(h), 'sem gradiente');
    assert.ok(!/ecossistema|sem atrito|jornada/i.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), 'linguagem');
    assert.ok(!/Quero minha proposta|Simule sua economia/.test(h), 'botões com o texto novo');
    const secoes = ['topo', 'final']; // 13/12, 15h50: "Receber proposta" no topo e no fim; WhatsApp como link secundário
    for (const l of secoes) {
      assert.ok(h.includes('data-local="' + l + '">Receber proposta</a>'), 'proposta em ' + l);
      assert.ok(h.includes('data-wa="inicio_' + l + '"'), 'WhatsApp em ' + l);
    }
    assert.ok(!/(mais de|\+)\s*\d+\s*(estabelecimentos|clientes)/i.test(h), 'sem volume de clientes');
    assert.ok(h.includes('<span class="selo">Novo na Antere</span>') && h.includes('href="https://pdvet.com.br/"') && h.includes('Revenda e implantação Antere.'), 'PDVet (pontos 1 a 3)');
    assert.deepStrictEqual([...h.matchAll(/data-pendente="([^"]+)"/g)].map(m => m[1]), [], 'sem selos internos na versão a publicar (13/12)');
    for (const x of ['Integre os pagamentos ao seu sistema de vendas e tenha mais controle do caixa. A Antere ajuda a escolher e implantar TEF, maquininha, Pix e link de pagamento, com suporte para sua operação.',
      '<b>Valor digitado duas vezes?</b><span>Com o TEF integrado, o valor da venda vai do caixa à maquininha, sem redigitar.</span>',
      '<b>Difícil saber o que já caiu?</b><span>Confira as vendas e os recebíveis por adquirente, sem cruzar tudo à mão.</span>',
      '<b>Não sabe se paga caro?</b><span>Compare as taxas e os prazos de recebimento atuais com as condições da proposta do C6 Pay.</span>',
      '<b>Lojas e restaurantes</b><span>Envie direto do caixa para o terminal o valor da venda.</span>',
      '<b>Quem vende a distância</b><span>Envie um link de pagamento por WhatsApp, e-mail ou redes sociais.</span>']) assert.ok(h.includes(x), 'texto de 13/12: ' + x.slice(0, 40));
    assert.ok(h.includes('<b>Pet shops e clínicas veterinárias</b><span>Conheça o <a href="#pdvet">PDVet</a> para organizar caixa, agenda e cobranças.</span>'));
    assert.ok(!/class="eyebrow"|terminais (e caixas )?ilimitados|caixas ilimitados/.test(h.replace(/<style>[\s\S]*?<\/style>/, '')), 'sem sobrancelhas e sem terminais ilimitados');
    const ordem = ['class="hero"', 'id="ganhos"', 'id="como-funciona"', 'id="simulacao"', 'id="solucoes"', 'id="quem-somos"', 'id="perguntas"', 'id="contato"'].map(x => h.indexOf(x));
    assert.ok(ordem.every((x, i) => x > 0 && (i === 0 || x > ordem[i - 1])), 'ordem nova da página: ' + ordem);
    assert.ok(!h.includes('id="wa-float"'), 'sem bolha flutuante do WhatsApp');
    assert.ok(!/acaba o erro|em instantes/i.test(h), 'frases retiradas (13/12, 15h50)');
    for (const n of ['<li><b>0</b> redigitação de valor</li>', '<b>minutos</b> na conciliação', '<b>&lt; 2 min</b> para o diagnóstico', '<li><b>até 10</b> dias úteis para a ativação</li>']) assert.ok(h.includes(n), 'número ' + n);
    for (const f of ['Venda no PDV', 'Valor na maquininha', 'Conferência do recebível']) assert.ok(h.includes('<b>' + f + '</b>'), 'diagrama ' + f);
    const pol = fs.readFileSync(path.join(PUB, 'legal', 'privacidade.html'), 'utf8').match(/— Antere \(([^)]+)\)/)[1];
    assert.ok(h.includes('Antere é o nome comercial de ' + pol + '. <a href="sobre.html">Conheça a Antere</a> · <a href="https://legal.antere.com.br/termos.html">Termos de uso</a>'), 'Quem implanta com o nome da política e os Termos de uso');
    assert.ok(h.includes('<summary>Tem mensalidade?</summary><p>Sim. A mensalidade varia conforme o número de caixas e os produtos que você escolher. O valor exato vem na sua proposta, sem compromisso.</p>'), 'mensalidade (Rodrigo, 13/12)');
    assert.ok(fs.readFileSync(path.join(PUB, 'site-config.js'), 'utf8').includes("if(/^((www|legal)\\.)?antere\\.com\\.br$/.test(window.location.hostname))return;"), 'prévia: formulários desligados fora do site oficial, em todas as páginas');
    assert.ok(fs.readFileSync(path.join(PUB, '_headers'), 'utf8').includes('https://:branch.antere-site.pages.dev/*\n  X-Robots-Tag: noindex'), 'prévia com noindex');
    for (const id of ['produtos', 'pdvet', 'tef-paygo', 'gateway', 'c6-pay', 'c6-bank']) assert.ok(h.includes('id="' + id + '"'), 'âncora ' + id);
    // linguagem "Operação" (13/12, 16h40): cupom com o mesmo valor e a legenda, mono só onde indicado, sem sombra, verde só em sucesso
    assert.ok(h.includes('<span>VALOR NO PDV</span><span>R$ 86,40</span>') && h.includes('<span>VALOR NO TERMINAL</span><span>R$ 86,40</span>') && h.includes('<span class="ok">APROVADA</span>'), 'cupom');
    assert.ok(h.includes('<figcaption class="legenda">Exemplo ilustrativo. Não é um comprovante.</figcaption>'), 'legenda do cupom');
    const css = h.match(/<style>([\s\S]*?)<\/style>/)[1];
    assert.ok(!/box-shadow|gradient/i.test(css), 'sem sombra nem degradê');
    assert.ok(!/h1[^{]*\{[^}]*var\(--mono\)|h2[^{]*\{[^}]*var\(--mono\)/.test(css), 'mono nunca em h1/h2');
    assert.deepStrictEqual([...css.matchAll(/color:var\(--sucesso\)/g)].length, 1, 'verde só no estado de sucesso do cupom');
    assert.ok(h.includes('family=Inter+Tight') && h.includes('family=JetBrains+Mono'), 'fontes');
    assert.ok(h.includes('class="nav-cta"') && h.includes('class="btn btn-primary menu-cta"'), 'Receber proposta como link no desktop e botão no menu do celular');
    assert.ok(h.includes('class="logo-light" src="assets/logo-h-light.png"'), 'logo atual');
    // a tabela da mini simulação é a mesma da calculadora
    const tab = (x) => JSON.parse(x.match(/TABELA_C6 = (\{[\s\S]*?\n\});/)[1].replace(/(\w+):/g, '"$1":').replace(/""/g, '"'));
    assert.deepStrictEqual(tab(h), tab(fs.readFileSync(path.join(PUB, 'calculadora.html'), 'utf8')));
    { const cx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' }); await cx.route('**/*', r => { const u = new URL(r.request().url()); return u.origin === BASE ? r.fulfill({ body: fs.readFileSync(path.join(PUB, u.pathname.slice(1) || 'index.html')), contentType: 'text/html' }) : r.abort(); });
      const q = await cx.newPage(); await q.goto(BASE + '/'); assert.strictEqual(await q.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(255, 255, 255)', 'claro com o aparelho no modo escuro'); await cx.close(); }
    const { ctx } = await contexto(b, { viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); await p.goto(BASE + '/'); await semNavegar(p);
    const c = await ctx.newPage(); await c.goto(BASE + '/calculadora.html');
    assert.strictEqual(await p.textContent('#sim-res'), 'Preencha os campos para simular.', 'estado inicial neutro, sem R$ 0');
    for (const r of ['BASE', 'FAIXA', 'RECEBIMENTO', 'TABELA']) assert.ok((await p.textContent('.extrato')).includes(r), 'premissa ' + r);
    // a mesma conta da calculadora: débito com a taxa do C6 da faixa (diferença zero) e o crédito à vista com a taxa atual
    const DEB = { ate_8k: '1,07', '8k_30k': '0,82', acima_30k: '0,82' };
    for (const [total, fat, taxa, faixa] of [['5000', '5000', '3,99', 'ate_8k'], ['20000', '8000', '3,5', '8k_30k'], ['45000', '15000', '4,2', 'acima_30k']]) {
      await p.fill('#sim-total', total); await p.fill('#sim-fat', fat); await p.fill('#sim-taxa', taxa);
      await c.fill('#fatDebito', Number(total) > Number(fat) ? String(Number(total) - Number(fat)) : ''); /* QA de 13/12: 0 é entrada inválida; sem débito, o campo fica vazio */ await c.fill('#taxaDebito', DEB[faixa]); await c.fill('#fatCredito', fat); await c.fill('#taxaCredito', taxa); await c.evaluate(() => calcular());
      assert.strictEqual(await p.textContent('#sim-res'), await c.textContent('#econMensal'), total + '/' + fat + ' a ' + taxa);
    }
    await p.fill('#sim-total', '20000'); await p.fill('#sim-fat', '8000'); await p.fill('#sim-taxa', '2,5');
    assert.strictEqual(await p.textContent('#sim-res'), 'Sua taxa atual já é menor neste cenário.');
    await p.fill('#sim-taxa', '2,95');
    assert.strictEqual(await p.textContent('#sim-res'), 'Neste cenário não há economia: sua taxa atual é igual à estimada.');
    assert.match(await p.textContent('.extrato'), /sujeita a análise/);
    const cu = await eventos(c, 'calculadora_uso');
    assert.strictEqual(cu.length, 1, 'calculadora: um evento de uso por página');
    assert.deepStrictEqual(Object.keys(cu[0]).sort(), ['faixa', 'modo', 'pagina'], 'calculadora: só faixa e modo');
    const usos = await eventos(p, 'simulacao_uso');
    assert.strictEqual(usos.length, 1, 'um evento por página');
    assert.deepStrictEqual(Object.keys(usos[0]).sort(), ['faixa', 'local', 'modo', 'pagina'], 'nenhum valor digitado no evento');
    await p.click('a[data-local="final"]');
    assert.deepStrictEqual((await eventos(p, 'proposta_click')).map(e => e.local), ['final']);
    assert.strictEqual(await p.$$eval('a.link-wa', as => as.length), 2, 'WhatsApp como link secundário no topo e no fim');
    await ctx.close();
  });
  await t('prévia (13/12): cloudflare/previa.sh tira os destinos reais e põe noindex fora da main; na main não muda nada', async () => {
    const { execFileSync } = require('child_process'), os = require('os');
    for (const ramo of ['claude/redesenho-inicio', 'main']) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'previa-'));
      execFileSync('cp', ['-R', PUB + '/.', d]);
      execFileSync('sh', [path.join(__dirname, '..', 'cloudflare', 'previa.sh'), d], { env: { ...process.env, CF_PAGES_BRANCH: ramo } });
      for (const f of [...PAGINAS, ...LEGAIS, 'proposta.html']) {
        const h = fs.readFileSync(path.join(d, f), 'utf8'), orig = fs.readFileSync(path.join(PUB, f), 'utf8');
        if (ramo === 'main') { assert.strictEqual(h, orig, 'main sem mudança: ' + f); continue; }
        assert.ok(!/href="[^"]*(wa\.me\/|\/form\/proposta|proposta\.html)/.test(h), 'sem destino real: ' + f);
        assert.ok(!/ data-wa="/.test(h), 'sem data-wa (o script não recria o link do WhatsApp): ' + f);
        assert.strictEqual((h.match(/<meta name="robots" content="noindex[^"]*">/g) || []).length, 1, 'noindex: ' + f);
      }
      fs.rmSync(d, { recursive: true, force: true });
    }
  });
  await t('MKT-08 (13/12 22h): páginas de busca (TEF integrado, Pix no caixa, maquininha integrada) no layout novo, com título, descrição e endereço para busca, links a partir de Soluções e no sitemap', async () => {
    const ler = (f) => fs.readFileSync(path.join(PUB, f), 'utf8'), cssDe = (h) => h.match(/<style>([\s\S]*?)<\/style>/)[1];
    const cab = (h) => h.slice(h.indexOf('<header class="top">'), h.indexOf('</header>')).replace(/ aria-current="page"/g, '');
    const rod = (h) => h.slice(h.indexOf('<footer>'), h.indexOf('</footer>'));
    const base = ler('index.html'), sol = ler('solucoes.html'), mapa = ler('sitemap.xml');
    const PIX = 'Pix grátis e ilimitado somente no C6 Bank. Nos demais bancos que atendemos, cada um tem a sua condição, e o cliente trata direto com o banco.';
    const NUM = ['<li><b>0</b> redigitação de valor</li>', '<li><b>minutos</b> na conciliação, em vez de horas</li>', '<li><b>&lt; 2 min</b> para o diagnóstico</li>', '<li><b>até 10</b> dias úteis para a ativação</li>'];
    const BUSCA = { 'tef-integrado.html': /TEF integrado/, 'pix-no-caixa.html': /Pix no caixa/, 'maquininha-integrada.html': /Maquininha integrada/ };
    for (const [f, termo] of Object.entries(BUSCA)) {
      const h = ler(f), main = h.slice(h.indexOf('<main'), h.indexOf('</main>'));
      const titulo = h.match(/<title>(.*?)<\/title>/)[1], desc = h.match(/<meta name="description" content="(.*?)">/)[1];
      assert.ok(termo.test(titulo) && titulo.length <= 60 && titulo.endsWith(' · Antere'), f + ': título');
      assert.ok(desc.length >= 110 && desc.length <= 160, f + ': descrição com ' + desc.length);
      assert.ok(h.includes('<link rel="canonical" href="https://www.antere.com.br/' + f + '">') && h.includes('<meta property="og:url" content="https://www.antere.com.br/' + f + '">'), f + ': endereço com www');
      assert.ok(termo.test(main.match(/<h1>(.*?)<\/h1>/)[1]), f + ': h1 com o termo');
      assert.strictEqual(cssDe(h), cssDe(base), f + ': mesmo tema'); assert.strictEqual(cab(h), cab(base), f + ': mesmo cabeçalho'); assert.strictEqual(rod(h), rod(base), f + ': mesmo rodapé');
      assert.ok(!/prefers-color-scheme:\s*dark/.test(h) && h.includes('<meta name="color-scheme" content="light">'), f + ': sempre claro');
      assert.strictEqual([...main.matchAll(/class="btn btn-primary"/g)].length, 1, f + ': um botão principal');
      assert.ok(!h.includes('id="wa-float"') && h.includes('href="https://raregoat-n8n.cloudfy.live/form/proposta?ref=site_institucional" data-local="'), f + ': proposta e sem bolha');
      for (const n of NUM) assert.ok(main.includes(n), f + ': ' + n);
      assert.strictEqual([...main.matchAll(/<ul class="numeros">/g)].length, 1, f + ': só os quatro números de processo');
      assert.ok(!/qualquer banco|(mais de|\+)\s*\d+\s*(estabelecimentos|clientes)/i.test(main), f + ': sem Pix genérico, volume ou cliente');
      if (/Pix grátis/.test(main)) assert.ok(main.includes(PIX) || main.includes('Pix grátis e ilimitado somente no C6 Bank; nos demais bancos que atendemos, cada um tem a sua condição, e o cliente trata direto com o banco.'), f + ': Pix na regra de 13/12');
      const menu = h.slice(h.indexOf('<nav class="menu"'), h.indexOf('</nav>', h.indexOf('<nav class="menu"')));
      assert.ok(menu.includes('href="solucoes.html"') && !menu.includes('href="' + f + '"'), f + ': fora do menu');
      assert.ok(sol.includes('<a href="' + f + '">'), f + ': link em Soluções');
      assert.ok(mapa.includes('<loc>https://www.antere.com.br/' + f + '</loc>'), f + ': no sitemap');
      for (const g of Object.keys(BUSCA)) if (g !== f) assert.ok(main.includes('href="' + g + '"'), f + ': link para ' + g);
    }
    assert.ok(ler('pix-no-caixa.html').includes(PIX), 'Pix no caixa: frase da regra');
    // 13/12 22h15 (Rodrigo): não é só C6. C6 primeiro; depois os outros bancos e adquirentes, com os nomes do formulário de ativação
    // (antere-automacao, n8n/lib/implantacao_paygo.js), sem bandeiras nem logos
    const CART = 'Além do C6 Pay, o TEF funciona com Cielo, Rede, Getnet, Stone, PagSeguro, Safra, Vero, Banrisul, Bin, Sipag, Global Payments, Mercado Pago, Banesecard, DMCard e Conductor/Dock, e com vouchers e frotas como Ticket Log, CTF e Credishop.';
    const PIXO = 'Também recebemos Pix integrado pelo Bradesco, Itaú, Sicredi, Sicoob e Cielo.';
    for (const f of ['tef-integrado.html', 'maquininha-integrada.html']) assert.ok(ler(f).includes(CART), f + ': outros adquirentes');
    for (const f of Object.keys(BUSCA)) { const h = ler(f), main = h.slice(h.indexOf('<main'), h.indexOf('</main>'));
      assert.ok(main.includes(PIXO), f + ': outros bancos do Pix');
      assert.ok(main.indexOf('C6') < Math.min(...[main.indexOf('Cielo'), main.indexOf('Bradesco')].filter(i => i >= 0)), f + ': C6 primeiro');
      assert.ok(!/\b(visa|mastercard|master|elo|amex|american express|hipercard|diners|discover|jcb|cabal)\b/i.test(main), f + ': sem bandeiras');
      assert.ok(!/<img[^>]+(cielo|rede|getnet|stone|pagseguro|bradesco|ita[uú]|sicredi|sicoob|c6)/i.test(main), f + ': sem logos'); }
    const LIB_PAYGO = path.join(__dirname, '..', '..', 'antere-automacao', 'n8n', 'lib', 'implantacao_paygo.js');
    if (fs.existsSync(LIB_PAYGO)) {
      const src = fs.readFileSync(LIB_PAYGO, 'utf8'), bloco = (n) => src.slice(src.indexOf('const ' + n + ' = {'), src.indexOf('};', src.indexOf('const ' + n + ' = {')));
      const chaves = (n) => [...bloco(n).matchAll(/^\s*'([^']+)':/gm)].map(m => m[1]);
      const nrm = (x) => x.split(' (')[0].replace(/\s*\/\s*/g, '/').toLowerCase();
      const adq = chaves('ADQUIRENTES').map(nrm), bancos = chaves('BANCOS_PIX').map(nrm);
      const nomes = (frase, de) => frase.replace(/^.*?funciona com |^.*?pelo /, '').replace(/,? e com vouchers e frotas como /, ', ').replace(/\.$/, '').split(/, | e /).map(nrm);
      const nc = nomes(CART), np = nomes(PIXO);
      for (const n of nc) assert.ok(adq.includes(n), 'adquirente fora do formulário: ' + n);
      for (const n of np) assert.ok(bancos.includes(n), 'banco fora do formulário: ' + n);
      assert.deepStrictEqual([...nc].sort(), adq.filter(n => n !== 'c6 pay').sort(), 'todos os adquirentes do formulário, nenhum a mais');
      assert.deepStrictEqual([...np].sort(), bancos.filter(n => n !== 'c6 bank').sort(), 'todos os bancos do formulário, nenhum a mais');
    } else console.log('  (sem ../antere-automacao: nomes dos bancos e adquirentes não conferidos com o formulário de ativação)');
    const cx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    await cx.route('**/*', r => { const u = new URL(r.request().url()); return u.origin === BASE ? r.fulfill({ body: fs.readFileSync(path.join(PUB, u.pathname.slice(1) || 'index.html')), contentType: 'text/html' }) : r.abort(); });
    for (const f of Object.keys(BUSCA)) {
      const q = await cx.newPage(); await q.goto(BASE + '/' + f);
      assert.strictEqual(await q.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(255, 255, 255)', f + ': claro com o aparelho escuro');
      assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), f + ': sem rolagem lateral no celular');
      await q.close();
    }
    await cx.close();
  });

  await t('calculadoras (QA de produção de 13/12): BUG-01 taxa com ponto ou vírgula; BUG-02 limites; BUG-03 faixa pelo total em cartão; BUG-04 entrada inválida com mensagem e sem letras', async () => {
    const { ctx } = await contexto(b, { viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage(); await p.goto(BASE + '/'); await semNavegar(p);
    const c = await ctx.newPage(); await c.goto(BASE + '/calculadora.html');
    // leitura pura (a mesma nas duas páginas)
    const L = (pg, fn, v, z) => pg.evaluate(([fn, v, z]) => window.antereLeitura[fn](v, z), [fn, v, z]);
    for (const pg of [p, c]) {
      for (const [v, n] of [['1.5', 1.5], ['1,5', 1.5], ['1,55', 1.55], ['1.55', 1.55], ['2', 2], ['0,1', 0.1], ['30', 30], ['3,5 %', 3.5]]) assert.strictEqual((await L(pg, 'lerTaxa', v)).valor, n, 'taxa ' + v);
      for (const [v, n] of [['12.500', 12500], ['12.500,50', 12500.5], ['12500', 12500], ['R$ 1.000', 1000], ['1.000.000', 1000000]]) assert.strictEqual((await L(pg, 'lerValor', v)).valor, n, 'valor ' + v);
      for (const [v, m] of [['0', /pelo menos 0,1%/], ['0,05', /pelo menos 0,1%/], ['31', /no máximo 30%/], ['1.500', /no máximo 30%/], ['1,555', /Confira a taxa/], ['-2', /só números/], ['abc', /só números/]]) { const r = await L(pg, 'lerTaxa', v); assert.ok(!r.ok && m.test(r.erro), 'taxa inválida ' + v + ': ' + r.erro); }
      for (const [v, m] of [['0', /maior que zero/], ['-100', /só números/], ['dez mil', /só números/], ['12.50', /Confira o número/], ['10.000.001', /10 milhões/]]) { const r = await L(pg, 'lerValor', v); assert.ok(!r.ok && m.test(r.erro), 'valor inválido ' + v + ': ' + r.erro); }
      assert.ok((await L(pg, 'lerTaxa', '0', true)).ok, 'tarifa Pix 0 = sem tarifa');
    }
    // BUG-01: "1.5" e "1,5" dão o mesmo resultado, nas duas calculadoras
    const sim = async (t, f, x) => { await p.fill('#sim-total', t); await p.fill('#sim-fat', f); await p.fill('#sim-taxa', x); return p.textContent('#sim-res'); };
    assert.strictEqual(await sim('20000', '8000', '3.5'), await sim('20000', '8000', '3,5'));
    assert.match(await sim('20000', '8000', '3.5'), /^R\$\s44$/);
    assert.match(await sim('20.000', '8.000', '3,50'), /^R\$\s44$/, 'ponto de milhar nos valores');
    await c.fill('#fatCredito', '20000'); await c.fill('#taxaCredito', '3.5'); assert.match(await c.textContent('#econMensal'), /^R\$\s110$/);
    await c.fill('#taxaCredito', '3,5'); assert.match(await c.textContent('#econMensal'), /^R\$\s110$/);
    // BUG-02: fora dos limites, mensagem no campo e nenhum resultado
    for (const [t, f, x, campo, m] of [['20000', '8000', '45', '#e-sim-taxa', /no máximo 30%/], ['20000', '8000', '0,05', '#e-sim-taxa', /pelo menos 0,1%/], ['20000000', '8000', '3', '#e-sim-total', /10 milhões/]]) {
      assert.strictEqual(await sim(t, f, x), 'Corrija os campos marcados para simular.', t + '/' + f + '/' + x);
      assert.match(await p.textContent(campo), m); assert.strictEqual(await p.getAttribute(campo.replace('#e-', '#'), 'aria-invalid'), 'true');
    }
    await c.fill('#taxaCredito', '35'); assert.strictEqual(await c.textContent('#calc-estado'), 'Corrija os campos marcados para simular.');
    assert.ok(await c.isHidden('#calc-valores'), 'sem resultado com taxa fora do limite'); assert.match(await c.textContent('#e-taxaCredito'), /no máximo 30%/);
    await c.fill('#taxaCredito', '3,5'); assert.ok(await c.isVisible('#calc-valores')); assert.strictEqual(await c.textContent('#e-taxaCredito'), '', 'mensagem some quando corrige');
    // BUG-03: a faixa sai do total em cartão; crédito maior que o total é bloqueado
    await sim('20000', '5000', '3,5'); assert.strictEqual(await p.textContent('#sim-faixa'), 'R$ 8 mil a R$ 30 mil/mês');
    await sim('5000', '5000', '3,5'); assert.strictEqual(await p.textContent('#sim-faixa'), 'até R$ 8 mil/mês');
    assert.strictEqual(await sim('20000', '25000', '3,5'), 'Corrija os campos marcados para simular.');
    assert.strictEqual(await p.textContent('#e-sim-fat'), 'O crédito à vista não pode ser maior que o total em cartão.');
    assert.strictEqual(await p.evaluate(() => window.antereSimInicio(7000, 7000, 3.99).faixa), 'ate_8k');
    assert.strictEqual(await p.evaluate(() => window.antereSimInicio(40000, 5000, 3.99).faixa), 'acima_30k');
    // BUG-04: 0, negativo e letras mostram o que está errado; letras e sinal de menos não entram no campo
    assert.strictEqual(await sim('0', '8000', '3'), 'Corrija os campos marcados para simular.'); assert.match(await p.textContent('#e-sim-total'), /maior que zero/);
    await p.fill('#sim-total', '20000'); await p.fill('#sim-fat', '8000'); await p.fill('#sim-taxa', '');
    await p.locator('#sim-taxa').type('a-3,5x'); assert.strictEqual(await p.inputValue('#sim-taxa'), '3,5', 'letras e sinal de menos saem do campo');
    assert.match(await p.textContent('#e-sim-taxa'), /só números/, 'avisa que tirou');
    // 13/12 (Rodrigo): se só apagou a letra, o aviso é neutro: sem borda vermelha, sem aria-invalid, e o valor que ficou entra na conta
    assert.strictEqual(await p.getAttribute('#e-sim-taxa', 'class'), 'erro-campo aviso', 'aviso neutro');
    assert.strictEqual(await p.getAttribute('#sim-taxa', 'aria-invalid'), null, 'sem aria-invalid');
    assert.notStrictEqual(await p.evaluate(() => getComputedStyle(document.getElementById('sim-taxa')).borderTopColor), 'rgb(180, 35, 24)', 'sem borda vermelha');
    assert.notStrictEqual(await p.evaluate(() => getComputedStyle(document.getElementById('e-sim-taxa')).color), 'rgb(180, 35, 24)', 'texto do aviso sem vermelho');
    assert.match(await p.textContent('#sim-res'), /^R\$\s44$/, 'o valor que ficou entra na conta');
    await c.fill('#fatCredito', '20000'); await c.fill('#taxaCredito', ''); await c.locator('#taxaCredito').type('3,5a');
    assert.strictEqual(await c.getAttribute('#taxaCredito', 'aria-invalid'), null); assert.ok(await c.isVisible('#calc-valores'), 'calculadora: resultado com o aviso neutro');
    await c.fill('#taxaCredito', '35'); assert.strictEqual(await c.getAttribute('#e-taxaCredito', 'class'), 'erro-campo', 'erro de verdade volta a ser vermelho');
    await c.fill('#taxaCredito', '3,5'); await c.fill('#fatCredito', '');
    await c.fill('#fatDebito', ''); await c.locator('#fatDebito').type('-500'); assert.strictEqual(await c.inputValue('#fatDebito'), '500');
    await c.fill('#fatDebito', '0'); assert.match(await c.textContent('#e-fatDebito'), /maior que zero/); assert.strictEqual(await c.textContent('#calc-estado'), 'Corrija os campos marcados para simular.');
    for (const pg of [p, c]) for (const id of await pg.$$eval('input[data-leitura]', es => es.map(e => e.id))) assert.strictEqual(await pg.getAttribute('#' + id, 'inputmode'), 'decimal', id + ': teclado com vírgula');
    // sem rolagem lateral com as mensagens no celular
    for (const pg of [p, c]) assert.strictEqual(await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0);
    await ctx.close();
  });

  await t('13/12 23h (B a F): adquirentes e Pix em Soluções e na inicial; logos escuros fora; Termos de Serviço; pular para o conteúdo; um só h1 no formulário; consentimento no Contato; FASE e a frase da implantação', async () => {
    const ler = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
    const TODAS = [...PAGINAS, 'proposta.html', 'tef-integrado.html', 'pix-no-caixa.html', 'maquininha-integrada.html'];
    const PIXC = 'Pix grátis e ilimitado somente no C6 Bank. Nos demais bancos que atendemos, cada um tem a sua condição, e o cliente trata direto com o banco.';
    // C: Soluções com o bloco; C6 antes das listas; nomes do formulário de ativação; sem bandeiras
    const sol = ler('solucoes.html'), bl = sol.slice(sol.indexOf('<section id="adquirentes-e-pix">'), sol.indexOf('</section>', sol.indexOf('<section id="adquirentes-e-pix">')));
    assert.ok(bl.includes('<h2>Adquirentes e Pix que funcionam no nosso TEF</h2>'), 'bloco em Soluções');
    assert.ok(bl.indexOf('<b>C6 Pay</b>') > 0 && bl.indexOf('<b>C6 Bank</b>') < bl.indexOf('Cielo'), 'C6 Pay e C6 Bank primeiro');
    assert.ok(bl.includes(PIXC), 'frase de custo do Pix como está');
    const listas = { adq: 'Cielo, Rede, Getnet, Stone, PagSeguro, Safra, Vero, Banrisul, Bin, Sipag, Global Payments, Mercado Pago, Banesecard, DMCard e Conductor/Dock', vou: 'Ticket Log, CTF e Credishop', pix: 'Bradesco, Itaú, Sicredi, Sicoob e Cielo' };
    for (const v of Object.values(listas)) assert.ok(bl.includes(v), 'lista ' + v);
    assert.ok(!/\b(visa|mastercard|elo|amex|hipercard|diners)\b/i.test(bl) && !/<img/.test(bl), 'sem bandeiras e sem logos');
    const LIB = path.join(__dirname, '..', '..', 'antere-automacao', 'n8n', 'lib', 'implantacao_paygo.js');
    if (fs.existsSync(LIB)) {
      const src = fs.readFileSync(LIB, 'utf8'), ch = (n) => [...src.slice(src.indexOf('const ' + n + ' = {'), src.indexOf('};', src.indexOf('const ' + n + ' = {'))).matchAll(/^\s*'([^']+)':/gm)].map(m => m[1].split(' (')[0].replace(/\s*\/\s*/g, '/').toLowerCase());
      const sep = (x) => x.split(/, | e /).map(n => n.toLowerCase());
      assert.deepStrictEqual([...sep(listas.adq), ...sep(listas.vou)].sort(), ch('ADQUIRENTES').filter(n => n !== 'c6 pay').sort(), 'adquirentes = formulário de ativação');
      assert.deepStrictEqual(sep(listas.pix).sort(), ch('BANCOS_PIX').filter(n => n !== 'c6 bank').sort(), 'bancos Pix = formulário de ativação');
    }
    assert.ok(sol.includes('<a href="#adquirentes-e-pix">'), 'índice de Soluções');
    const ini = ler('index.html');
    assert.ok(ini.includes('<p class="nota-homolog">Funciona com o C6 Pay e com as principais adquirentes; Pix pelo C6 Bank e por outros bancos. <a href="solucoes.html#adquirentes-e-pix">Ver a lista</a></p>'), 'linha curta na inicial');
    // F: FASE, "Ver as sete etapas" e a meia frase da implantação; o que não muda
    for (const n of ['Fase 01 · Diagnóstico', 'Fase 02 · Proposta', 'Fase 03 · Ativação']) assert.ok(ini.includes('<span class="rotulo">' + n + '</span>'), n);
    assert.ok(!/Etapa 0[123] ·/.test(ini) && ini.includes('<a href="como-funciona.html">Ver as sete etapas</a>'));
    for (const f of ['index.html', 'tef-integrado.html', 'pix-no-caixa.html']) assert.ok(ler(f).includes('R$ 10 mil por mês em C6 Pay ou Pix (limite só da isenção, diferente das faixas de taxa da calculadora), e a isenção não depende de conta PJ no C6.'), f + ': implantação');
    assert.ok(ini.includes('<li><b>minutos</b> na conciliação, em vez de horas</li>') && ini.includes('Antere é o nome comercial de') && ini.includes(PIXC.replace('C6 Bank. Nos', 'C6 Bank; nos')) || ini.includes(PIXC), 'números, Quem implanta e Pix sem mudança');
    // E: logos escuros, Termos de Serviço, pular para o conteúdo
    for (const f of TODAS) { const h = ler(f);
      assert.ok(!h.includes('logo-dark'), f + ': sem logo escuro');
      assert.ok(h.includes('>Termos de Serviço</a>') && !/<footer>[\s\S]*Termos de uso[\s\S]*<\/footer>/.test(h), f + ': Termos de Serviço no rodapé');
      assert.ok(h.includes('<a class="pular" href="#conteudo">Pular para o conteúdo</a>') && /<main[^>]* id="conteudo"/.test(h), f + ': pular para o conteúdo'); }
    // E: um só h1 no formulário (as outras telas com h2 do mesmo tamanho)
    assert.strictEqual((ler('proposta.html').match(/<h1[ >]/g) || []).length, 1, 'um só h1 no formulário');
    const { ctx } = await contexto(b, { viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage(); await p.goto(BASE + '/index.html'); await p.keyboard.press('Tab');
    assert.strictEqual(await p.evaluate(() => document.activeElement.className), 'pular', 'primeiro Tab no link');
    assert.ok(await p.evaluate(() => document.activeElement.getBoundingClientRect().top >= 0), 'visível com o foco');
    await p.keyboard.press('Enter'); assert.strictEqual(await p.evaluate(() => location.hash), '#conteudo');
    // E: consentimento explícito no Contato; o corpo enviado ao n8n não muda
    const reqs = []; await ctx.route('https://raregoat-n8n.cloudfy.live/webhook/site-contato', r => { reqs.push(JSON.parse(r.request().postData())); r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
    const c = await ctx.newPage(); await c.goto(BASE + '/contato.html');
    await c.fill('#c-nome', 'ZZ TESTE'); await c.fill('#c-email', 'teste@exemplo.com.br'); await c.fill('#c-msg', 'teste'); await c.click('#c-btn');
    assert.strictEqual(await c.textContent('#c-status'), 'Marque a caixa de consentimento para enviar.'); assert.strictEqual(reqs.length, 0, 'sem consentimento, nada sai');
    await c.check('#c-lgpd'); await c.click('#c-btn'); await c.waitForFunction(() => /Recebemos/.test(document.getElementById('c-status').textContent));
    assert.strictEqual(reqs.length, 1); assert.deepStrictEqual(Object.keys(reqs[0]).sort(), ['email', 'mensagem', 'nome', 'telefone', 'website'], 'mesmo corpo de antes');
    await ctx.close();
  });

  await t('Pix (13/12 23h49): no corpo de todas as páginas, a frase do Pix grátis vem completa (somente no C6 Bank e a condição dos demais bancos); as meta descriptions podem ficar curtas', async () => {
    const todas = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? todas(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
    const SEGUNDA = /^[.;] [Nn]os demais bancos que atendemos, cada um tem a sua condição, e o cliente trata direto com o banco\./;
    let n = 0;
    for (const arq of todas(PUB)) {
      const h = fs.readFileSync(arq, 'utf8'), corpo = h.slice(h.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      for (const m of corpo.matchAll(/Pix grátis e ilimitado/g)) {
        const resto = corpo.slice(m.index + m[0].length);
        assert.ok(resto.startsWith(' somente no C6 Bank'), path.relative(PUB, arq) + ': "somente no C6 Bank" depois de "Pix grátis e ilimitado"');
        assert.ok(SEGUNDA.test(resto.slice(' somente no C6 Bank'.length)), path.relative(PUB, arq) + ': frase do Pix incompleta: "' + resto.slice(0, 90) + '"');
        n++;
      }
    }
    assert.ok(n >= 10, 'a frase aparece nas páginas (' + n + ')');
    // 14/12 0h05 (Rodrigo): descrições do Google e das redes ficam curtas, mas toda descrição com "ilimitado" diz "somente no C6 Bank" e cabe em 160 caracteres
    for (const arq of todas(PUB)) { const h = fs.readFileSync(arq, 'utf8');
      for (const m of h.matchAll(/<meta (?:name="description"|property="og:description"|name="twitter:description") content="([^"]*)"/g)) {
        if (/ilimitado/.test(m[1])) assert.ok(/ilimitado somente no C6 Bank/.test(m[1]), path.relative(PUB, arq) + ': descrição sem "somente": ' + m[1]);
        assert.ok(m[1].length <= 160, path.relative(PUB, arq) + ': descrição com ' + m[1].length + ' caracteres'); } }
    assert.ok(fs.readFileSync(path.join(PUB, 'proposta.html'), 'utf8').includes('<p class="pf-destaque">C6 Pay: crédito a partir de 1,84% (31 dias) e débito a partir de 0,82%. Pix grátis e ilimitado somente no C6 Bank. Nos demais bancos que atendemos, cada um tem a sua condição, e o cliente trata direto com o banco.</p>'), 'faixa roxa do formulário, com o C6 Pay como estava');
  });

  // corpo da etapa 1 na main de 15/12 (d51edba), lido com o envio simulado: o consentimento pelos termos não muda nada nele
  const CAMPOS_E1_1512 = ['caixas', 'cnpj', 'consentimento_lgpd', 'email', 'gclid', 'nome', 'optin_whatsapp', 'optin_whatsapp_texto', 'produtos', 'ref', 'utm_campaign', 'utm_content', 'utm_medium', 'utm_source', 'utm_term', 'website', 'whatsapp'];
  await t('consentimento pelos termos (Rodrigo, 15/12 23h56): frase acima do "Continuar", sem caixa nova, link para os Termos; envio igual; Termos com a seção de comunicação e a Política com o mesmo aceite', async () => {
    const FRASE = 'Ao enviar, você aceita receber contato da Antere por e-mail, telefone e WhatsApp. Veja os termos.';
    const prop = fs.readFileSync(path.join(PUB, 'proposta.html'), 'utf8');
    const e1 = prop.slice(prop.indexOf('<form id="f1"'), prop.indexOf('</form>', prop.indexOf('<form id="f1"')));
    assert.ok(e1.indexOf('id="t-contato"') > 0 && e1.indexOf('id="t-contato"') < e1.indexOf('id="b1"'), 'frase antes do botão de enviar da etapa 1');
    assert.ok(e1.includes('Veja os <a href="https://legal.antere.com.br/termos.html#comunicacao" target="_blank" rel="noopener">termos</a>.</p>'), 'link para os termos');
    assert.strictEqual((e1.match(/type="checkbox"/g) || []).length, 1 + 4, 'só a caixa da LGPD e os 4 produtos (a caixa do WhatsApp saiu em 29/12)');
    const { ctx, reqs } = await contexto(b, { viewport: { width: 390, height: 844 }, webhooks: etapa1Ok(EMP) }); const p = await ctx.newPage();
    await p.goto(BASE + '/proposta.html?previa=1');
    assert.strictEqual((await p.textContent('#t-contato')).replace(/\s+/g, ' ').trim(), FRASE);
    assert.ok(await p.isVisible('#t-contato'));
    await preencheE1(p, 'c6pay'); await p.click('#b1'); await p.waitForSelector('#pf-e2:not([hidden])');
    assert.deepStrictEqual(Object.keys(reqs[0].corpo).sort(), [...CAMPOS_E1_1512, 'optin_versao'].sort(), 'o corpo da etapa 1 é o de antes, mais a versão do texto do opt-in (AUT-133, 29/12)');
    await ctx.close();
    const ter = fs.readFileSync(path.join(PUB, 'legal', 'termos.html'), 'utf8');
    assert.ok(ter.includes('<h2 id="comunicacao">5. Comunicação com você</h2>'), 'seção nova nos Termos');
    assert.ok(/autoriza a Antere a entrar em contato por e-mail, telefone e WhatsApp sobre a proposta que pediu e sobre o serviço/.test(ter));
    assert.ok(ter.includes('responda <strong>SAIR</strong> no WhatsApp, use o link Descadastrar, quando houver no e-mail ou escreva para <strong>comercial@antere.com.br</strong>'), 'como parar (29/12: com o Descadastrar dos e-mails)');
    assert.deepStrictEqual([...ter.matchAll(/<h2[^>]*>(\d+)\./g)].map(m => Number(m[1])), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 'seções renumeradas');
    assert.match(ter, /Última atualização: (__DATA_PUBLICACAO__|\d{1,2} de [a-zç]+ de 20\d\d) —/);
    const pol = fs.readFileSync(path.join(PUB, 'legal', 'privacidade.html'), 'utf8');
    assert.ok(pol.includes('conforme a seção 5 dos nossos <a href="./termos.html#comunicacao">Termos de Serviço</a>'), 'Política, seção 4');
    assert.ok(pol.slice(pol.indexOf('<h2>7.'), pol.indexOf('<h2>8.')).includes('responda <strong>SAIR</strong> no WhatsApp'), 'Política, seção 7');
  });

  await t('proteção da prévia (16/12): não age no site oficial, inclusive em legal.antere.com.br (sem aviso de demonstração, WhatsApp e proposta funcionam); age nos endereços de prévia', async () => {
    const cfg = fs.readFileSync(path.join(PUB, 'site-config.js'), 'utf8');
    for (const [host, ativo] of [['www.antere.com.br', false], ['antere.com.br', false], ['legal.antere.com.br', false], ['claude-redesenho-inicio.antere-site.pages.dev', true], ['antere-legal.pages.dev', true]]) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.route('**/*', r => { const u = new URL(r.request().url());
        if (u.hostname === host && u.pathname === '/t.html') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><script>' + cfg + '</script></head><body><a id="wa" href="https://wa.me/5511955032670">WhatsApp</a> <a id="pr" href="/proposta.html">Proposta</a></body></html>' });
        return r.abort(); });
      const p = await ctx.newPage(); await p.goto('https://' + host + '/t.html');
      const aviso = await p.evaluate(() => { const a = document.getElementById('aviso-demo'); return !!a && !a.hidden; });
      const bloqueado = await p.evaluate(() => { const e = new MouseEvent('click', { bubbles: true, cancelable: true }); document.getElementById('wa').dispatchEvent(e); return e.defaultPrevented; });
      assert.strictEqual(aviso, ativo, host + ': aviso de demonstração');
      assert.strictEqual(bloqueado, ativo, host + ': clique no WhatsApp ' + (ativo ? 'bloqueado' : 'livre'));
      await ctx.close();
    }
  });

  await t('layout novo em todas as páginas (13/12 17h34): sempre claras, mesmo tema, cabeçalho e rodapé; um botão principal; calculadora com os estados', async () => {
    const ler = (f) => fs.readFileSync(path.join(PUB, f), 'utf8'), cssDe = (h) => h.match(/<style>([\s\S]*?)<\/style>/)[1];
    const cab = (h) => h.slice(h.indexOf('<header class="top">'), h.indexOf('</header>')).replace(/ aria-current="page"/g, '');
    const rod = (h) => h.slice(h.indexOf('<footer>'), h.indexOf('</footer>'));
    const base = ler('index.html');
    for (const f of PAGINAS) {
      const h = ler(f);
      assert.strictEqual(cssDe(h), cssDe(base), f + ': mesmo tema');
      assert.ok(!/prefers-color-scheme:\s*dark/.test(h) && h.includes('<meta name="color-scheme" content="light">'), f + ': sempre claro');
      assert.strictEqual(cab(h), cab(base), f + ': mesmo cabeçalho'); assert.strictEqual(rod(h), rod(base), f + ': mesmo rodapé');
      assert.ok(!h.includes('id="wa-float"') && !/class="eyebrow"/.test(h), f + ': sem bolha e sem sobrancelhas');
      const principais = [...h.slice(h.indexOf('<main'), h.indexOf('</main>')).matchAll(/class="btn btn-primary"/g)].length;
      assert.strictEqual(principais, f === 'index.html' ? 2 : 1, f + ': botões principais no conteúdo');
      assert.ok(!/(mais de|\+)\s*\d+\s*(estabelecimentos|clientes)|atende parceiros como/i.test(h), f + ': sem volume nem cliente citado');
    }
    const { ctx } = await contexto(b, { viewport: { width: 390, height: 844 } });
    for (const f of PAGINAS) {
      const cx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
      await cx.route('**/*', r => { const u = new URL(r.request().url()); return u.origin === BASE ? r.fulfill({ body: fs.readFileSync(path.join(PUB, u.pathname.slice(1) || 'index.html')), contentType: 'text/html' }) : r.abort(); });
      const q = await cx.newPage(); await q.goto(BASE + '/' + f);
      assert.strictEqual(await q.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(255, 255, 255)', f + ': claro com o aparelho escuro');
      assert.strictEqual(await q.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0, f + ': sem rolagem lateral');
      await cx.close();
    }
    const p = await ctx.newPage(); await p.goto(BASE + '/calculadora.html');
    assert.strictEqual(await p.textContent('#calc-estado'), 'Preencha os campos para simular.');
    assert.ok(await p.isHidden('#calc-valores'), 'sem R$ 0 no início');
    await p.fill('#fatCredito', '20000'); await p.fill('#taxaCredito', '3,5');
    assert.ok(await p.isVisible('#calc-valores')); assert.match(await p.textContent('#econMensal'), /^R\$\s110$/);
    await p.fill('#taxaCredito', '2,5'); assert.strictEqual(await p.textContent('#calc-estado'), 'Sua taxa atual já é menor neste cenário.');
    await p.fill('#taxaCredito', '2,95'); assert.strictEqual(await p.textContent('#calc-estado'), 'Neste cenário não há economia: sua taxa atual é igual à estimada.');
    assert.ok((await p.textContent('.cupom')).includes('R$ 86,40'));
    await ctx.close();
  });
  await t('política (05/11): seção 5 com Chatwoot, Brevo/Emailable, Slack, Anthropic e Cloudflare; PayGo, C6 Bank e PDVet no parágrafo dos parceiros; data do dia da publicação (04/11)', async () => {
    const pol = fs.readFileSync(path.join(PUB, 'legal', 'privacidade.html'), 'utf8'), s5 = pol.slice(pol.indexOf('<h2>5.'), pol.indexOf('<h2>6.'));
    const itens = [...s5.matchAll(/<li><strong>([^<]+)<\/strong>/g)].map(m => m[1]);
    assert.deepStrictEqual(itens, ['RD Station', 'Google (Google Sheets)', 'Meta (WhatsApp Business Platform)', 'Google (Google Ads)', 'Google (Gemini)', 'Resend', 'Chatwoot', 'Brevo e Emailable', 'Slack', 'Anthropic (Claude)', 'Cloudflare', 'Provedor de hospedagem (Cloudfy)']);
    for (const x of ['Chatwoot</strong> — plataforma de atendimento onde a nossa equipe conversa com você por WhatsApp e e-mail.', 'Brevo e Emailable</strong> — envio de e-mails de campanhas comerciais e verificação de endereços de e-mail.', 'Slack</strong> — avisos internos para a nossa equipe sobre o andamento do seu atendimento.', 'Anthropic (Claude)</strong> — assistentes de inteligência artificial usados pela nossa equipe na operação interna, como a organização de relatórios e o apoio ao atendimento.', 'Cloudflare</strong> — hospedagem do nosso site e das páginas legais.', '<p>Quando você contrata um serviço de parceiros que atendemos, como a PayGo, o C6 Bank ou o PDVet, seus dados são compartilhados com eles para o cadastro, a ativação, a cobrança e a continuidade do serviço contratado.</p>']) assert.ok(s5.includes(x), x);
    // a data é a do dia em que a política foi publicada em legal.antere.com.br, depois da troca do DNS (04/11/2026, Brasília)
    assert.match(pol, /Última atualização: (__DATA_PUBLICACAO__|\d{1,2} de [a-zç]+ de 20\d\d) —/); // 16/12: comunicação pelos termos (seções 4 e 7) assert.ok(!pol.includes('__DATA_PUBLICACAO__'));
  });
  await t('marca (10/11, Meta): "Antere é uma marca de … — CNPJ …" no rodapé das 8 páginas e das 3 legais; CNPJ válido e igual ao da documentação', async () => {
    const cnpj = MARCA.match(/CNPJ (\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})\.$/)[1], d = cnpj.replace(/\D/g, '').split('').map(Number);
    const dv = (n, p) => { const r = n.reduce((s, x, i) => s + x * p[i], 0) % 11; return r < 2 ? 0 : 11 - r; };
    assert.strictEqual(dv(d.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]), d[12]); assert.strictEqual(dv(d.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]), d[13]);
    if (!fs.existsSync(DOC_EMPRESA)) console.log('  (sem ../antere-automacao: CNPJ conferido só pelos dígitos)');
    for (const pg of [...PAGINAS, 'proposta.html']) assert.ok(fs.readFileSync(path.join(PUB, pg), 'utf8').includes('<div class="legal">' + MARCA + ' '), pg);
    assert.ok(fs.readFileSync(path.join(SRC, 'inicio', 'casca_depois.html'), 'utf8').includes(MARCA), 'gerador');
    for (const pg of LEGAIS) { const s = fs.readFileSync(path.join(PUB, pg), 'utf8'); assert.ok(s.includes('<footer class="marca">' + MARCA + '<br>' + IG + '</footer>'), pg); }
    // grafia do cartão do CNPJ e da verificação da Meta (sem ponto depois do F, "Ltda") em todo o site e nas páginas legais
    for (const pg of [...PAGINAS, 'proposta.html', ...LEGAIS]) { const s = fs.readFileSync(path.join(PUB, pg), 'utf8'); assert.ok(!/F\. de Carvalho|Informação LTDA/.test(s), pg); }
    assert.ok(!/F\. de Carvalho|Informação LTDA/.test(fs.readFileSync(path.join(SRC, 'inicio', 'casca_depois.html'), 'utf8')), 'gerador');
    const { ctx } = await contexto(b, { viewport: { width: 390, height: 844 } });
    for (const pg of ['index.html', 'proposta.html', ...LEGAIS]) { const p = await ctx.newPage(); await p.goto(BASE + '/' + pg); assert.ok(await p.isVisible('text=' + MARCA), pg); await p.close(); }
    await ctx.close();
  });
  await t('404 com o menu igual ao das outras páginas e sem item destacado; topo das 3 páginas legais com a razão social (10/11)', async () => {
    const menu = (pg) => { const s = fs.readFileSync(path.join(PUB, pg), 'utf8'); return s.match(/<nav class="menu"[^>]*>(.*?)<\/nav>/)[1]; };
    assert.strictEqual(menu('404.html'), menu('index.html').replace(' aria-current="page"', '')); // 13/12: todas com o mesmo menu (botão do celular incluído)
    assert.ok(!menu('404.html').includes('aria-current'));
    for (const pg of LEGAIS) assert.match(fs.readFileSync(path.join(PUB, pg), 'utf8'), /<div class="updated">Última atualização: [^<]+ — Antere \(F de Carvalho Spahn Consultoria em Tecnologia da Informação Ltda\)<\/div>/, pg);
    assert.match(fs.readFileSync(path.join(PUB, 'legal', 'exclusao-dados.html'), 'utf8'), /Última atualização: 11 de setembro de 2026 — /);
  });
  await t('Sobre: "Quem acompanha você" / Equipe comercial Antere; nenhum "Fernanda" em public/ nem no gerador', async () => {
    const h = fs.readFileSync(path.join(PUB, 'sobre.html'), 'utf8');
    assert.ok(h.includes('<b>Equipe comercial Antere</b><span>Assina as propostas e acompanha cada cliente, da proposta até a ativação.</span>')); // 13/12: layout novo
    const todos = [...PAGINAS, ...LEGAIS, 'proposta.html', 'sitemap.xml', 'robots.txt'].map(f => path.join(PUB, f)).concat(fs.readdirSync(SRC).filter(f => f.endsWith('.py')).map(f => path.join(SRC, f)));
    for (const f of todos) assert.ok(!/fernanda/i.test(fs.readFileSync(f, 'utf8')), f);
  });

  await t('WhatsApp (09/12): todo link do WhatsApp em public/ abre com "Olá! Vim pelo site da Antere" (o agente separa o site do Instagram pela frase)', async () => {
    const MSG = 'Olá! Vim pelo site da Antere';
    // a mesma regra de lib/origem_conversa.js (antere-automacao): sem acento, minúsculas, saudação opcional, frase no começo
    const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
      .replace(/^(?:(?:ola|oi|opa|bom dia|boa tarde|boa noite|tudo bem|tudo bom)\s+)*/, '');
    assert.ok(norm(MSG).startsWith('vim pelo site da antere'));
    let n = 0;
    for (const f of [...PAGINAS, ...LEGAIS, 'proposta.html']) {
      const h = fs.readFileSync(path.join(PUB, f), 'utf8');
      for (const m of h.matchAll(/href="(https:\/\/wa\.me\/[^"]*)"/g)) {
        const u = new URL(m[1]); n++;
        assert.strictEqual(u.searchParams.get('text'), MSG, f + ': ' + m[1]);
      }
      if (h.includes("MSG='")) assert.ok(h.includes("MSG='" + MSG + "'"), f + ': mensagem do script');
      assert.ok(!h.includes('quero saber mais sobre as soluções'), f);
    }
    assert.ok(n >= 13, 'links do WhatsApp: ' + n);
  });

  // ---------------- taxas do C6 (29/12, PR #19) ----------------
  // As taxas da calculadora e da mini simulação da inicial são fixas no código (TABELA_C6). A cópia da aba c6pay_taxas da planilha fica em
  // testes/c6pay_taxas.json, com a data da cópia. Sem rede: este teste não lê a planilha. Passo a passo de quando uma taxa mudar: README.
  const COPIA_TAXAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'c6pay_taxas.json'), 'utf8'));
  const MOD_TAXA = { 'Débito': 'debito', 'Crédito à vista': 'credito', 'Parcelado 2 a 6': 'parcelado', 'Adicional por parcela': 'adicional' }, REC_TAXA = { D1_com_antecipacao: 'D1', D31_sem_antecipacao: 'D31' };
  const tabelaDaCopia = (c) => { const o = {}; for (const l of c.linhas) { const k = MOD_TAXA[l.modalidade], r = REC_TAXA[l.recebimento]; if (!k || !r) continue;
    ((o[r] = o[r] || {})[l.faixa_tpv] = o[r][l.faixa_tpv] || {})[k] = Number(String(l.taxa).replace('%', '').replace(',', '.')); } return o; };
  const tabelasDoTexto = (txt) => [...txt.matchAll(/TABELA_C6 = (\{[\s\S]*?\n\});/g)].map(m => Function('return ' + m[1])());
  function diferencasTaxas(a, b) {
    const d = [], chaves = (x, y) => [...new Set([...Object.keys(x || {}), ...Object.keys(y || {})])];
    for (const r of chaves(a, b)) for (const f of chaves(a[r], b[r])) for (const k of chaves((a[r] || {})[f], (b[r] || {})[f])) {
      const x = ((a[r] || {})[f] || {})[k], y = ((b[r] || {})[f] || {})[k]; if (x !== y) d.push(r + ' ' + f + ' ' + k + ': ' + x + ' no código, ' + y + ' na cópia'); }
    return d;
  }
  await t('taxas do C6: calculadora e inicial iguais à cópia da planilha (testes/c6pay_taxas.json, com data)', async () => {
    assert.match(COPIA_TAXAS.copiado_em, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} \(Brasília\)$/, 'data da cópia');
    assert.strictEqual(COPIA_TAXAS.linhas.length, 30, 'linhas da aba');
    const copia = tabelaDaCopia(COPIA_TAXAS);
    assert.strictEqual(Object.values(copia).flatMap(r => Object.values(r)).flatMap(f => Object.values(f)).filter(Number.isFinite).length, 24, '2 prazos × 3 faixas × 4 (débito, crédito à vista, parcelado e adicional por parcela)');
    const fontes = [['_src/inicio/inicio.js', path.join(SRC, 'inicio', 'inicio.js')], ['_src/inicio/paginas/calculadora.js.html', path.join(SRC, 'inicio', 'paginas', 'calculadora.js.html')]];
    for (const f of fs.readdirSync(PUB).filter(x => x.endsWith('.html'))) fontes.push(['public/' + f, path.join(PUB, f)]);
    let n = 0;
    for (const [nome, arq] of fontes) for (const tab of tabelasDoTexto(fs.readFileSync(arq, 'utf8'))) { n++; assert.deepStrictEqual(diferencasTaxas(tab, copia), [], nome); }
    assert.ok(n >= 12, 'tabelas conferidas: ' + n); // as 2 fontes, a calculadora (2 cópias) e a inicial de cada página
  });
  await t('taxas do C6: o teste acusa quando só uma das duas tabelas muda (código ou cópia)', async () => {
    const copia = tabelaDaCopia(COPIA_TAXAS), codigo = tabelasDoTexto(fs.readFileSync(path.join(SRC, 'inicio', 'paginas', 'calculadora.js.html'), 'utf8'))[0];
    assert.deepStrictEqual(diferencasTaxas(codigo, copia), []);
    const codigoMudado = JSON.parse(JSON.stringify(codigo)); codigoMudado.D31['8k_30k'].debito = 0.82; // só o código muda
    assert.deepStrictEqual(diferencasTaxas(codigoMudado, copia), ['D31 8k_30k debito: 0.82 no código, 0.94 na cópia']);
    const copiaMudada = JSON.parse(JSON.stringify(COPIA_TAXAS)); copiaMudada.linhas.find(l => l.modalidade === 'Crédito à vista' && l.recebimento === 'D1_com_antecipacao' && l.faixa_tpv === 'ate_8k').taxa = '3.10%';
    assert.deepStrictEqual(diferencasTaxas(codigo, tabelaDaCopia(copiaMudada)), ['D1 ate_8k credito: 3.2 no código, 3.1 na cópia']); // só a cópia muda
    const semLinha = JSON.parse(JSON.stringify(COPIA_TAXAS)); semLinha.linhas = semLinha.linhas.filter(l => !(l.modalidade === 'Débito' && l.recebimento === 'D31_sem_antecipacao' && l.faixa_tpv === 'acima_30k'));
    assert.deepStrictEqual(diferencasTaxas(codigo, tabelaDaCopia(semLinha)), ['D31 acima_30k debito: 0.82 no código, undefined na cópia']); // linha some da cópia
  });

  await t('calculadora (29/12): com venda parcelada em D+1, o aviso do adicional por parcela fica junto do resultado; D+31 ou sem parcelado, sem aviso (celular e computador)', async () => {
    const AVISO = 'Não inclui o adicional por parcela do D+1. O custo real do parcelado é maior.';
    for (const viewport of [{ width: 390, height: 844 }, { width: 1366, height: 900 }]) {
      const { ctx } = await contexto(b, { viewport }); const p = await ctx.newPage(); await p.goto(BASE + '/calculadora.html');
      assert.ok(await p.isHidden('#parcNote'), 'vazio');
      for (const [modo, parcelado, aviso] of [['D1', true, true], ['D1', false, false], ['D31', true, false], ['D31', false, false]]) {
        await p.click(modo === 'D1' ? '#opt-d1' : '#opt-d31');
        await p.fill('#fatCredito', '20000'); await p.fill('#taxaCredito', '3,5');
        await p.fill('#fatParcelado', parcelado ? '5000' : ''); await p.fill('#taxaParcelado', parcelado ? '3,9' : '');
        const nome = viewport.width + ' ' + modo + (parcelado ? ' com' : ' sem') + ' parcelado';
        assert.strictEqual(await p.isVisible('#parcNote'), aviso, nome);
        if (aviso) {
          assert.strictEqual((await p.textContent('#parcNote')).trim(), AVISO, nome);
          assert.ok(await p.evaluate(() => !document.getElementById('parcNote').closest('details')), nome + ': fora do "Ver condições"');
          const r = await p.evaluate(() => { const a = document.getElementById('resultado').getBoundingClientRect(), n = document.getElementById('parcNote').getBoundingClientRect(); return n.top >= a.top && n.bottom <= a.bottom; });
          assert.ok(r, nome + ': dentro do bloco do resultado');
        }
        // a conta não muda: 25 mil em cartão = faixa 8k_30k; crédito 20 mil × (3,5 − taxa do C6) + parcelado 5 mil × (3,9 − taxa do C6)
        const tab = { D1: { credito: 2.95, parcelado: 2.14 }, D31: { credito: 1.96, parcelado: 2.46 } }[modo], tot = parcelado ? 25000 : 20000;
        const f = tot <= 30000 ? (tot <= 8000 ? null : tab) : null;
        const esperado = Math.round(20000 * (3.5 - f.credito) / 100 + (parcelado ? 5000 * (3.9 - f.parcelado) / 100 : 0));
        assert.strictEqual(Number((await p.textContent('#econMensal')).replace(/\D/g, '')), esperado, nome + ': economia');
      }
      // erro num campo esconde o aviso junto com o resultado
      await p.click('#opt-d1'); await p.fill('#fatParcelado', '5000'); await p.fill('#taxaParcelado', '3,9'); assert.ok(await p.isVisible('#parcNote'));
      await p.fill('#taxaCredito', '35'); assert.strictEqual(await p.textContent('#calc-estado'), 'Corrija os campos marcados para simular.'); assert.ok(await p.isHidden('#parcNote'), 'campo com erro');
      await ctx.close();
    }
  });
  await t('mini simulação da inicial (29/12): usa só a taxa do crédito à vista, nunca a do parcelado (não precisa do aviso do adicional)', async () => {
    const js = fs.readFileSync(path.join(SRC, 'inicio', 'inicio.js'), 'utf8');
    const sim = js.slice(js.indexOf('window.antereSimInicio'), js.indexOf('window.antereSimInicio') + 600);
    assert.ok(/TABELA_C6\[MODO\]\[f\]\.credito/.test(sim) && !/parcelado|adicional/.test(sim), sim.slice(0, 200));
  });

  await t('AUT-133 (29/12, 21h06): sem a caixa do WhatsApp; a etapa 1 manda optin_whatsapp true, o texto da frase dos termos lido da tela e optin_versao site-v3-2912; LGPD e frase iguais', async () => {
    const FRASE = 'Ao enviar, você aceita receber contato da Antere por e-mail, telefone e WhatsApp. Veja os termos.', VERSAO = 'site-v3-2912';
    for (const viewport of [{ width: 390, height: 844 }, { width: 1366, height: 900 }]) {
      const { ctx, reqs } = await contexto(b, { viewport, webhooks: etapa1Ok(EMP) }); const p = await ctx.newPage();
      await p.goto(BASE + '/proposta.html?previa=1');
      assert.strictEqual(await p.locator('#f-optin, #t-optin, input[name=optin_whatsapp]').count(), 0, 'sem a caixa do WhatsApp');
      assert.ok(!(await p.textContent('#pf-e1')).includes('Quero receber a proposta e o acompanhamento'), 'sem o texto da caixa');
      assert.strictEqual((await p.textContent('#t-contato')).replace(/\s+/g, ' ').trim(), FRASE, 'frase dos termos igual');
      assert.match(await p.textContent('label:has(#f-lgpd)'), /^\s*Concordo com o uso dos meus dados para elaboração da proposta, conforme a LGPD e a Política de Privacidade\.\s*$/, 'LGPD igual');
      await preencheE1(p, ['tef']); await p.uncheck('#f-lgpd'); await p.click('#b1');
      assert.strictEqual(reqs.length, 0, 'a LGPD continua obrigatória'); assert.ok((await p.textContent('#e-consentimento_lgpd')).length > 0);
      await p.check('#f-lgpd'); await p.click('#b1'); await p.waitForSelector('#pf-e2:not([hidden])');
      const c1 = reqs[0].corpo;
      assert.deepStrictEqual([c1.optin_whatsapp, c1.optin_whatsapp_texto, c1.optin_versao, c1.consentimento_lgpd], [true, FRASE, VERSAO, true], String(viewport.width));
      if (confereLib(c1)) assert.ok(lib.validarEtapa1(c1).ok, JSON.stringify(lib.validarEtapa1(c1)));
      await p.fill('#f-sistema', 'Linx'); await p.fill('#f-lojas', '1'); await p.click('#b2'); await p.waitForSelector('#pf-fim:not([hidden])');
      assert.ok(!Object.keys(reqs[1].corpo).some(k => /optin/.test(k)), 'a etapa 2 não muda');
      await ctx.close();
    }
    // tabela de textos da Operação: a versão mandada tem de estar lá com a mesma frase; senão o n8n descarta o opt-in
    const LIB_OV = process.env.OPTIN_VERSAO_LIB || path.join(__dirname, '..', '..', 'antere-automacao', 'n8n', 'lib', 'optin_versao.js');
    if (!fs.existsSync(LIB_OV)) { console.log('   (tabela da Operação não encontrada em ' + LIB_OV + ': conferência de versão pulada)'); return; }
    const ov = require(LIB_OV);
    assert.strictEqual(ov.OPTIN_VERSOES[VERSAO], FRASE, 'a Operação ainda não tem ' + VERSAO + ' com esta frase (versões: ' + Object.keys(ov.OPTIN_VERSOES).join(', ') + ')');
    const r = ov.optinEtapa1({ optin_versao: VERSAO }, { optin_whatsapp: 'sim', optin_whatsapp_origem: 'formulario_site' });
    assert.deepStrictEqual([r.optin_versao_desconhecida, r.optin_whatsapp, r.optin_whatsapp_texto], [false, 'sim', FRASE], 'o n8n grava o opt-in com a frase da versão');
  });
  await t('AUT-133 (29/12): Política e Termos dizem que, ao pedir a proposta, o cliente autoriza a proposta e as mensagens por e-mail e WhatsApp, e como parar (SAIR)', async () => {
    const pol = fs.readFileSync(path.join(PUB, 'legal', 'privacidade.html'), 'utf8'), ter = fs.readFileSync(path.join(PUB, 'legal', 'termos.html'), 'utf8');
    assert.ok(pol.includes('<li>Enviar, por e-mail e por WhatsApp, a proposta que você pediu e as mensagens sobre ela, como respostas a dúvidas, lembretes e acompanhamento até a sua decisão. Ao pedir a proposta pelo formulário do site, você autoriza esse envio; o pedido fica registrado com data, hora e a versão do texto exibido.</li>'), 'política, seção 4');
    assert.ok(pol.includes('responda <strong>SAIR</strong> no WhatsApp, use o link Descadastrar, quando houver no e-mail ou escreva para <strong>comercial@antere.com.br</strong>'), 'política, seção 7');
    assert.ok(ter.includes('<p>Ao pedir a proposta pelo formulário do site, você autoriza a Antere a enviar a proposta e as mensagens sobre ela por e-mail e por WhatsApp.</p>'), 'termos, seção 5');
    assert.ok(ter.includes('responda <strong>SAIR</strong> no WhatsApp, use o link Descadastrar, quando houver no e-mail'), 'termos, SAIR');
    assert.ok(pol.includes('O Cloudflare também conta as visitas ao site (páginas vistas, de onde veio a visita, país, tipo de aparelho e navegador) e nos mostra só números agregados; essa contagem não usa cookies.'), 'política, medição de visitas (30/12)');
  });
  await t('formulário (30/12): o título da tela final recebe o foco (leitor de tela) sem borda de foco, no computador e no celular, com clique e com Enter', async () => {
    for (const viewport of [{ width: 1366, height: 900 }, { width: 390, height: 844 }]) for (const tecla of [false, true]) {
      const { ctx } = await contexto(b, { viewport, webhooks: etapa1Ok(EMP) }); const p = await ctx.newPage();
      await p.goto(BASE + '/proposta.html?previa=1'); await preencheE1(p, ['tef']);
      if (tecla) { await p.focus('#b1'); await p.keyboard.press('Enter'); } else await p.click('#b1');
      await p.waitForSelector('#pf-e2:not([hidden])');
      await p.fill('#f-sistema', 'Linx'); await p.fill('#f-lojas', '1');
      if (tecla) { await p.focus('#b2'); await p.keyboard.press('Enter'); } else await p.click('#b2');
      await p.waitForSelector('#pf-fim:not([hidden])');
      const r = await p.evaluate(() => { const h = document.querySelector('#pf-fim .pf-titulo'), cs = getComputedStyle(h); return { foco: document.activeElement === h, tab: h.getAttribute('tabindex'), estilo: cs.outlineStyle, largura: cs.outlineWidth }; });
      const nome = viewport.width + (tecla ? ' Enter' : ' clique');
      assert.ok(r.foco, nome + ': o título recebe o foco'); assert.strictEqual(r.tab, '-1', nome);
      assert.ok(r.estilo === 'none' || r.largura === '0px', nome + ': sem borda de foco (' + r.estilo + ' ' + r.largura + ')');
      await ctx.close();
    }
  });
  await t('publicação: Política e Termos com a data do dia da publicação (sem o marcador __DATA_PUBLICACAO__)', async () => {
    for (const f of ['privacidade.html', 'termos.html']) assert.ok(!fs.readFileSync(path.join(PUB, 'legal', f), 'utf8').includes('__DATA_PUBLICACAO__'), 'legal/' + f + ': trocar o marcador pela data da publicação antes do merge');
  });

  await t('busca (29/12, revisão da pouca visita): título da inicial com TEF, Pix e maquininha; as 3 páginas de busca no rodapé de todas as páginas do gerador e na inicial', async () => {
    const ler = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
    assert.ok(ler('index.html').includes('<title>TEF, Pix e maquininha integrados ao seu PDV · Antere</title>'), 'título');
    assert.ok(ler('index.html').includes('<meta property="og:title" content="TEF, Pix e maquininha integrados ao seu PDV · Antere">'), 'og:title');
    const BUSCA = [['tef-integrado.html', 'TEF integrado ao PDV'], ['pix-no-caixa.html', 'Pix no caixa'], ['maquininha-integrada.html', 'Maquininha integrada']];
    for (const f of [...PAGINAS, ...BUSCA.map(x => x[0])]) {
      const pe = ler(f), rod = pe.slice(pe.indexOf('<footer'));
      for (const [href, txt] of BUSCA) assert.ok(rod.includes('<a href="' + href + '">' + txt + '</a>'), f + ': rodapé sem ' + href);
    }
    const ini = ler('index.html'), prod = ini.slice(ini.indexOf('id="por-produto"'), ini.indexOf('</p>', ini.indexOf('id="por-produto"')));
    for (const [href, txt] of BUSCA) assert.ok(prod.includes('<a href="' + href + '">' + txt + '</a>'), 'inicial sem ' + href);
  });

  await b.close();
  console.log(`${ok} testes ok, ${falhas} falharam` + (libNova ? ' (com as regras do n8n)' : lib ? ' (a lib do n8n ao lado ainda tem o contrato antigo: corpos do formulário não conferidos por ela)' : ' (sem o antere-automacao ao lado: regras do n8n não conferidas)'));
  process.exitCode = falhas ? 1 : 0;
})();
