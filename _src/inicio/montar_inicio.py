#!/usr/bin/env python3
# Monta as páginas do site na linguagem "Operação" (SIT-05, 13/12/2026): a página inicial e as internas (como-funciona, solucoes,
# calculadora, sobre, contato e 404) e as páginas de busca do MKT-08 (tef-integrado, pix-no-caixa e maquininha-integrada), todas com o mesmo cabeçalho, rodapé, tema (inicio.css) e scripts de sempre.
#   casca_antes.html: head (tag do Google, site-config.js, fontes) e barra do topo, com título, descrição, endereço e item do menu
#                     trocados por página; {{CSS}} recebe inicio.css.
#   inicio_main.html (página inicial) e paginas/<página>.html (internas): o conteúdo de cada página.
#   casca_depois.html: rodapé e os scripts de sempre (UTM, chave do formulário, conversão, WhatsApp, cookies); {{JS}} recebe o script
#                      da página (paginas/<página>.js.html, se houver) e inicio.js (mini simulação e medição de proposta_click).
# {{CTAS:<local>}} vira o botão "Receber proposta" e o link "Falar no WhatsApp", com o local na medição.
# proposta.html: só o bloco <style id="tema"> é atualizado (fim do arquivo).
# Uso: python3 _src/inicio/montar_inicio.py   (na raiz do repositório)
import os, re, html
D = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.join(D, '..', '..', 'public')
ler = lambda *n: open(os.path.join(D, *n), encoding='utf-8').read()
PROP = 'https://raregoat-n8n.cloudfy.live/form/proposta?ref=site_institucional'
WA = 'https://wa.me/5511955032670?text=Ol%C3%A1%21%20Vim%20pelo%20site%20da%20Antere'
ICONE = ler('wa_icone.svg').strip()
SITE = 'https://www.antere.com.br/'
# nome da empresa como está na política de privacidade publicada (copiado de public/legal/privacidade.html, sem digitar)
NOME_EMPRESA = re.search(r'Última atualização:[^—]*— Antere \(([^)]+)\)', open(os.path.join(PUB, 'legal', 'privacidade.html'), encoding='utf-8').read()).group(1).strip()

PAGINAS = {
    'index.html': ('TEF, Pix e maquininha integrados ao seu PDV · Antere', 'Automação comercial, do caixa ao pagamento: TEF, maquininha, Pix e link de pagamento integrados ao seu sistema de vendas.', '', 'inicio_main.html', None),
    'como-funciona.html': ('Como funciona · Antere', 'Sete passos da primeira conversa até sua operação rodando com cartão e Pix integrados, sem burocracia e sem retrabalho.', 'como-funciona.html', 'paginas/como-funciona.html', None),
    'solucoes.html': ('Soluções · Antere', 'Automação comercial, meios de pagamento (TEF e link), banking e adquirência integrados ao seu caixa.', 'solucoes.html', 'paginas/solucoes.html', None),
    'calculadora.html': ('Calculadora de economia · Antere', 'Simule quanto sua empresa economiza com as taxas do C6 Pay e o Pix grátis e ilimitado somente no C6 Bank, comparando com o que paga hoje.', 'calculadora.html', 'paginas/calculadora.html', 'paginas/calculadora.js.html'),
    'sobre.html': ('Sobre · Antere', 'A Antere é uma consultoria de automação comercial: pagamentos integrados, do caixa ao pagamento, sem trabalho manual.', 'sobre.html', 'paginas/sobre.html', None),
    'contato.html': ('Contato · Antere', 'Fale com a Antere para dúvidas gerais e parcerias.', 'contato.html', 'paginas/contato.html', 'paginas/contato.js.html'),
    # MKT-08 (13/12, 22h): páginas para buscas com intenção; fora do menu, com links a partir de Soluções e no sitemap
    'tef-integrado.html': ('TEF integrado ao PDV: venda sem redigitar o valor · Antere', 'TEF integrado ao seu sistema de vendas: o valor vai do caixa à maquininha sem redigitar, com débito, crédito, voucher e Pix e conciliação automática.', 'tef-integrado.html', 'paginas/tef-integrado.html', None),
    'pix-no-caixa.html': ('Pix no caixa integrado ao PDV e ao TEF · Antere', 'Receba Pix no caixa pelo TEF, integrado ao sistema de vendas e com conciliação automática. Pix grátis e ilimitado somente no C6 Bank.', 'pix-no-caixa.html', 'paginas/pix-no-caixa.html', None),
    'maquininha-integrada.html': ('Maquininha integrada ao sistema de vendas · Antere', 'Maquininha integrada ao PDV pelo TEF: o valor chega ao terminal sem redigitar. C6 Pay: crédito a partir de 1,84% (31 dias) e débito a partir de 0,82%.', 'maquininha-integrada.html', 'paginas/maquininha-integrada.html', None),
    '404.html': ('Página não encontrada · Antere', 'Fale com a Antere para dúvidas gerais e parcerias.', 'contato.html', 'paginas/404.html', None),
}

def ctas(m):
    l = m.group(1)
    # 13/12, 15h50: "Receber proposta" é a ação principal; o WhatsApp é link secundário, sem bolha flutuante
    return ('<div class="ctas"><a class="btn btn-primary" href="%s" data-local="%s">Receber proposta</a>'
            '<a class="link-wa" data-wa="%s_%s" href="%s" target="_blank" rel="noopener">%s<span>Falar no WhatsApp</span></a></div>') % (
            PROP, l, 'inicio' if l in ('topo', 'final') else 'pagina', l, WA, ICONE)

ANTES, DEPOIS, CSS, JS = ler('casca_antes.html'), ler('casca_depois.html'), ler('inicio.css'), ler('inicio.js').strip()
LEITURA = ler('calc_leitura.js').strip()
D_INICIO = 'Automação comercial, do caixa ao pagamento: TEF, maquininha, Pix e link de pagamento integrados ao seu sistema de vendas.'
for arq, (titulo, desc, canon, main_arq, js_arq) in PAGINAS.items():
    a = ANTES
    a = a.replace('<title>Antere</title>', '<title>%s</title>' % html.escape(titulo, quote=False))
    a = a.replace('content="%s"' % D_INICIO, 'content="%s"' % html.escape(desc))
    a = a.replace('<meta property="og:title" content="Antere">', '<meta property="og:title" content="%s">' % html.escape(titulo))
    a = a.replace('<link rel="canonical" href="%s">' % SITE, '<link rel="canonical" href="%s%s">' % (SITE, canon))
    a = a.replace('<meta property="og:url" content="%s">' % SITE, '<meta property="og:url" content="%s%s">' % (SITE, canon))
    a = a.replace('<a href="index.html" aria-current="page">Home</a>', '<a href="index.html">Home</a>')
    if arq != '404.html':
        a = a.replace('<a href="%s">' % arq, '<a href="%s" aria-current="page">' % arq, 1)
    main = re.sub(r'\{\{CTAS:([a-z_]+)\}\}', ctas, ler(main_arq)).replace('{{NOME_EMPRESA}}', NOME_EMPRESA)
    js = (ler(js_arq).strip() + '\n' if js_arq else '') + JS
    if arq in ('index.html', 'calculadora.html'):  # QA de 13/12: leitura e limites dos campos das duas calculadoras
        js = LEITURA + '\n' + js
    main = main.replace('<main>', '<main id="conteudo">', 1)  # 13/12 23h: alvo do "Pular para o conteúdo"
    pagina = a.replace('{{CSS}}', '<style>\n' + CSS + '</style>') + main + DEPOIS.replace('{{JS}}', js)
    assert '{{' not in pagina, arq
    open(os.path.join(PUB, arq), 'w', encoding='utf-8').write(pagina)
    print('public/' + arq, len(pagina))

# Formulário de proposta (13/12/2026): proposta.html não é montada daqui (campos, envio e medição ficam como estão); só o bloco
# <style id="tema"> dela recebe o mesmo inicio.css, para o formulário ficar no tema claro das outras páginas.
p = os.path.join(PUB, 'proposta.html')
s = open(p, encoding='utf-8').read()
s, n = re.subn(r'<style id="tema">.*?</style>', lambda m: '<style id="tema">\n' + CSS + '</style>', s, count=1, flags=re.S)
assert n == 1, 'proposta.html sem <style id="tema">'
open(p, 'w', encoding='utf-8').write(s)
print('public/proposta.html (tema)', len(s))
