#!/usr/bin/env python3
# Monta public/index.html do redesenho (SIT-05, 13/12/2026) a partir das partes desta pasta:
#   casca_antes.html (head e barra do topo, sem o CSS antigo) + inicio.css + inicio_main.html + casca_depois.html (rodapé e scripts
#   de sempre: UTM, chave do formulário, conversão, WhatsApp, cookies) + inicio.js.
# {{CTAS:<local>}} vira o botão "Receber proposta" e o link "Falar no WhatsApp", com o local na medição.
# Uso: python3 _src/inicio/montar_inicio.py   (na raiz do repositório)
import os, re
D = os.path.dirname(os.path.abspath(__file__))
ler = lambda n: open(os.path.join(D, n), encoding='utf-8').read()
PROP = 'https://raregoat-n8n.cloudfy.live/form/proposta?ref=site_institucional'
WA = 'https://wa.me/5511955032670?text=Ol%C3%A1%21%20Vim%20pelo%20site%20da%20Antere'
ICONE = ler('wa_icone.svg').strip()
def ctas(m):
    l = m.group(1)
    # 13/12, 15h50: "Receber proposta" é a ação principal (topo e fim); o WhatsApp é link secundário, sem bolha flutuante
    return ('<div class="ctas"><a class="btn btn-primary" href="%s" data-local="%s">Receber proposta</a>'
            '<a class="link-wa" data-wa="inicio_%s" href="%s" target="_blank" rel="noopener">%s<span>Falar no WhatsApp</span></a></div>') % (PROP, l, l, WA, ICONE)
main = re.sub(r'\{\{CTAS:([a-z_]+)\}\}', ctas, ler('inicio_main.html'))
html = (ler('casca_antes.html').replace('{{CSS}}', '<style>\n' + ler('inicio.css') + '</style>')
        + main + ler('casca_depois.html').replace('{{JS}}', ler('inicio.js').strip()))
assert '{{' not in html
open(os.path.join(D, '..', '..', 'public', 'index.html'), 'w', encoding='utf-8').write(html)
print('public/index.html', len(html))
