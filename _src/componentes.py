# -*- coding: utf-8 -*-
# Componentes do site (15/10/2026): chave do formulário em 2 etapas, conversão do Google Ads, WhatsApp flutuante e o formulário.
# Usados pelo antigo build_site.py (retirado em 13/12/2026) e copiados iguais para as páginas de public/. Contrato do formulário com o n8n:
# antere-automacao/docs/contrato_formulario_site.md.

WHATSAPP_NUMERO = "5511955032670"  # atendimento com IA (o mesmo "WhatsApp comercial" da página de contato e da Campanha TEF)
WHATSAPP_MSG = "Olá! Vim pelo site da Antere"  # 09/12: texto pronto curto; o agente separa site de Instagram pela frase (lib/origem_conversa.js)
WEBHOOK_ETAPA1 = "https://raregoat-n8n.cloudfy.live/webhook/site-proposta-etapa1"
WEBHOOK_ETAPA2 = "https://raregoat-n8n.cloudfy.live/webhook/site-proposta-etapa2"
# 16/10/2026 (proposta_formulario_email_1610 da Operação): dados do lead cadastrado, só leitura, com lead_id e token de uso único
WEBHOOK_DADOS = "https://raregoat-n8n.cloudfy.live/webhook/form-proposta-dados"
# Domínios comuns para a sugestão "Você quis dizer …?" (a mesma lista da Operação). Regra de 16/10: distância 1 até 5 letras antes do
# ponto, 2 acima; mesma primeira letra; um domínio da lista com ".br" sobrando sugere o da lista
DOMINIOS_COMUNS = ["gmail.com", "hotmail.com", "outlook.com", "live.com", "yahoo.com", "yahoo.com.br", "icloud.com", "uol.com.br", "bol.com.br", "terra.com.br"]
FORM_ANTIGO = "https://raregoat-n8n.cloudfy.live/form/proposta?ref=site_institucional"
URL_PDVET = "https://portal.pdvet.com.br/cadastro"
# 17/10/2026 (Rodrigo): a pergunta da conta PJ C6 saiu da etapa 2 e o campo conta_pj_c6 saiu do contrato (Operação, 17/10): vazio = o
# campo não vai. Se um dia o contrato voltar a exigir, pôr o valor aqui ("nao" não promete a isenção).
CONTA_PJ_ENVIO = ""
ADS_SEND_TO = "AW-18479570694/4-TPCPzV6ZcdEIa-3-tE"

# ---- AS CHAVES -------------------------------------------------------------------------------------------------------
# public/site-config.js (fora de assets/, que tem cache de 1 ano). false = desligada; true = ligada. Ver o README.
SITE_CONFIG_JS = """/* Chave do formulário de proposta em 2 etapas (antere-site, README, seção "Chave do formulário").
   false: os botões "Quero minha proposta" levam ao formulário antigo do n8n (/form/proposta) e a conversão do Google Ads
          dispara no clique do botão.
   true:  os botões levam a /proposta.html (formulário em 2 etapas) e a conversão dispara no envio com sucesso da etapa 1.
   Só ligar depois de os webhooks site-proposta-etapa1/2 estarem publicados e do teste de ponta a ponta. */
window.ANTERE_FORM_NOVO = true;  /* religada em 17/10/2026, depois do teste final do Rodrigo (proposta no modelo novo) */

/* Chave do aviso de cookies (LGPD), README, seção "Aviso de cookies".
   false: a tag do Google Ads carrega em toda visita, como antes, e não aparece aviso.
   true:  aparece a faixa "Aceitar" / "Recusar" (Consent Mode v2): a tag carrega com os cookies de anúncios negados e o "Aceitar" os
          libera; a escolha fica guardada no navegador.
   Voltar para false desliga a faixa e o Consent Mode (a tag segue carregando, como antes). */
window.ANTERE_COOKIES = true;  /* ligada em 17/10/2026, com o Consent Mode v2 (anúncios negados até o "Aceitar") */

/* Prévia (13/12/2026): fora do site oficial (endereços de prévia do Cloudflare), nada de destino real. O build da prévia
   (cloudflare/previa.sh) já tira do HTML os links de proposta e do WhatsApp; aqui fica a camada extra: cliques em proposta, WhatsApp
   ou "#demonstracao" mostram o aviso de demonstração, e nenhum envio sai para os webhooks do n8n. O aviso aparece compacto uma vez
   por sessão. No site oficial, não faz nada.
   16/12: "site oficial" inclui legal.antere.com.br, onde as páginas legais também carregam este arquivo (antes, ali o aviso aparecia e o
   WhatsApp ficava travado). */
(function(){if(/^((www|legal)\\.)?antere\\.com\\.br$/.test(window.location.hostname))return;
var TXT='Prévia de demonstração: formulários e WhatsApp desligados. No site oficial (www.antere.com.br) funcionam normalmente.';
function aviso(){var a=document.getElementById('aviso-demo');if(!a){a=document.createElement('div');a.id='aviso-demo';a.setAttribute('role','status');
 a.style.cssText='position:fixed;left:12px;right:12px;top:12px;z-index:60;max-width:560px;margin:0 auto;background:#101010;color:#F6F6F3;font:500 14px/1.4 system-ui,sans-serif;padding:10px 40px 10px 14px;border-radius:3px';
 a.innerHTML='<span></span><button type="button" aria-label="Fechar" style="position:absolute;right:6px;top:4px;background:none;border:0;color:inherit;font-size:20px;cursor:pointer;min-width:32px;min-height:32px">×</button>';
 a.firstChild.textContent=TXT;a.lastChild.addEventListener('click',function(){a.hidden=true});document.body.appendChild(a)}a.hidden=false}
document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href*="/form/proposta"],a[href*="proposta.html"],a[href*="wa.me/"],a[href="#demonstracao"]'):null;
 if(!a)return;e.preventDefault();e.stopImmediatePropagation();aviso()},true);
if(window.fetch){var f0=window.fetch;window.fetch=function(u,o){var s=String(u&&u.url||u||'');if(/raregoat-n8n\\.cloudfy\\.live\\/(webhook|form)\\//.test(s)){aviso();return Promise.reject(new Error('prévia'))}return f0.apply(this,arguments)}}
document.addEventListener('DOMContentLoaded',function(){var k='antere_aviso_demo';try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1')}catch(e){}aviso()});
})();
"""

SWITCH_SCRIPT = r"""
<script>
/* Chave do formulário (15/10/2026): com window.ANTERE_FORM_NOVO === true (site-config.js), os links de proposta passam a
   levar a /proposta.html com os mesmos parâmetros (ref e UTM). Desligada ou sem site-config.js, nada muda. */
(function(){if(window.ANTERE_FORM_NOVO!==true)return;
var as=document.querySelectorAll('a[href*="/form/proposta"]');
for(var i=0;i<as.length;i++){try{var u=new URL(as[i].href,window.location.href);as[i].href='/proposta.html'+u.search}catch(e){}}
})();
</script>
"""

CONV_SCRIPT = r"""
<script>
/* Google Ads (09/10/2026): conversão no clique de qualquer link para /form/proposta. ATIVA desde 10/10/2026; esvaziar ROTULO desliga (send_to = AW-18479570694/<rótulo>).
   15/10/2026: com a chave do formulário ligada (ANTERE_FORM_NOVO), a conversão passa a ser no envio da etapa 1 e o clique não conta. */
(function(){var ROTULO='4-TPCPzV6ZcdEIa-3-tE';if(!ROTULO)return;
document.addEventListener('click',function(e){if(window.ANTERE_FORM_NOVO===true)return;var a=e.target&&e.target.closest?e.target.closest('a[href*="/form/proposta"]'):null;if(!a||typeof window.gtag!=='function')return;
try{window.gtag('event','conversion',{send_to:'AW-18479570694/'+ROTULO})}catch(x){}},true);
})();
</script>
"""

WA_FLOAT = """
<style>
.wa-float{position:fixed;right:16px;bottom:calc(16px + var(--faixa-cookies,0px) + env(safe-area-inset-bottom,0px));z-index:30;display:inline-flex;align-items:center;gap:.5rem;padding:.7rem 1.05rem .7rem .85rem;border-radius:999px;background:#0F7B40;color:#fff;font:600 .95rem/1.1 'Sora',ui-sans-serif,system-ui,sans-serif;text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,.25);transition:opacity .15s ease,transform .15s ease}
.wa-float:hover{background:#0B6534}
.wa-float:focus-visible{outline:3px solid #D9822B;outline-offset:2px}
.wa-float svg{width:22px;height:22px;flex:none}
.wa-float.wa-oculto{opacity:0;visibility:hidden;pointer-events:none;transform:translateY(8px)}
@media (max-width:760px){body{padding-bottom:80px}}
@media print{.wa-float{display:none}}
</style>
<a class="wa-float" id="wa-float" href="https://wa.me/%s?text=%s" target="_blank" rel="noopener" data-wa="flutuante" aria-label="Fale com a gente pelo WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1 0 12 3.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.8 8.6c.2-.5.5-.5.8-.5h.5c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.6 1 1.4 1.8 2.4 2.3.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.3.1.3.3.3.5 0 .5-.2 1.1-.7 1.4-.6.4-1.4.5-2.3.2-1.9-.6-3.6-2-4.6-3.8-.6-1-.8-2.4-.3-3.6z" fill="currentColor"/></svg><span>Fale com a gente</span></a>
""" % (WHATSAPP_NUMERO, __import__('urllib.parse').parse.quote(WHATSAPP_MSG))

WA_SCRIPT = r"""
<script>
/* WhatsApp (15/10/2026): links com data-wa levam ao atendimento com IA com a mensagem padrão e a origem (UTM) da visita;
   o clique em qualquer link do WhatsApp vira o evento whatsapp_click no Google Ads, sem conversão. O botão flutuante some
   quando estaria por cima de um botão de proposta. */
(function(){var NUM='__NUM__',MSG='__MSG__',g=null,q=null;
try{g=JSON.parse(window.sessionStorage.getItem('antere_utm')||'null')}catch(e){g=null}
try{q=new URLSearchParams(window.location.search)}catch(e){q=null}
function v(k){return String((q&&q.get(k))||(g&&g[k])||'').slice(0,100)}
var o=[v('utm_source'),v('utm_medium'),v('utm_campaign')].filter(Boolean).join(' / ');
var href='https://wa.me/'+NUM+'?text='+encodeURIComponent(MSG+(o?'\n\nOrigem: '+o:''));
var ws=document.querySelectorAll('a[data-wa]');for(var i=0;i<ws.length;i++)ws[i].href=href;
document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href*="wa.me/"]'):null;if(!a||typeof window.gtag!=='function')return;
try{window.gtag('event','whatsapp_click',{local:a.getAttribute('data-wa')||'link',pagina:window.location.pathname,utm_source:v('utm_source'),utm_medium:v('utm_medium'),utm_campaign:v('utm_campaign'),gclid:v('gclid')})}catch(x){}},true);
var f=document.getElementById('wa-float');if(!f)return;
var SEL='a[href*="/form/proposta"],a[href*="proposta.html"]',pend=false;
function confere(){pend=false;f.classList.remove('wa-oculto');var r=f.getBoundingClientRect(),m=10,cobre=false,cs=document.querySelectorAll(SEL);
for(var j=0;j<cs.length&&!cobre;j++){var c=cs[j];if(c===f||!c.offsetParent)continue;var b=c.getBoundingClientRect();
if(b.width&&b.height&&b.left<r.right+m&&b.right>r.left-m&&b.top<r.bottom+m&&b.bottom>r.top-m)cobre=true}
if(cobre)f.classList.add('wa-oculto')}
function agenda(){if(!pend){pend=true;(window.requestAnimationFrame||setTimeout)(confere)}}
window.addEventListener('scroll',agenda,{passive:true});window.addEventListener('resize',agenda);document.addEventListener('click',agenda);agenda();
})();
</script>
""".replace('__NUM__', WHATSAPP_NUMERO).replace('__MSG__', WHATSAPP_MSG)

# <head>: site-config.js e a tag do Google Ads. A tag carrega em toda visita; com ANTERE_COOKIES ligada (17/10/2026), vai com o
# Consent Mode v2 (ver abaixo; escolha em localStorage "antere_cookies"). As legais usam o endereço absoluto do site-config.js,
# porque também são servidas em legal.antere.com.br.
ADS_ID = "AW-18479570694"
def gtag_head(config_src="/site-config.js"):
    # Consent Mode v2 (proposta de 16/10/2026): com ANTERE_COOKIES ligada, a tag carrega sempre, com ad_storage, ad_user_data e
    # ad_personalization negados por padrão (ou concedidos, para quem já aceitou); o "Aceitar" libera com antereConsentimento(true).
    # Com a chave desligada, nenhum comando de consentimento é enviado e tudo fica como antes.
    return """<script src="%s"></script>
<!-- Google Ads (09/10/2026): tag global gtag.js, ID %s. Consent Mode v2 quando o aviso de cookies está ligado -->
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
window.antereConsentimento=function(sim){var v=sim?'granted':'denied';gtag('consent','update',{ad_storage:v,ad_user_data:v,ad_personalization:v});gtag('set','ads_data_redaction',!sim)};
(function(){if(window.ANTERE_COOKIES!==true)return;var c=null;try{c=JSON.parse(window.localStorage.getItem('antere_cookies')||'null')}catch(e){c=null}
var sim=!!(c&&c.escolha==='aceito'),v=sim?'granted':'denied';
gtag('consent','default',{ad_storage:v,ad_user_data:v,ad_personalization:v});gtag('set','ads_data_redaction',!sim)})();
gtag('js',new Date());gtag('config','%s');
(function(){var t=document.createElement('script');t.async=true;t.src='https://www.googletagmanager.com/gtag/js?id=%s';document.head.appendChild(t)})();</script>
""" % (config_src, ADS_ID, ADS_ID, ADS_ID)
GTAG_HEAD = gtag_head()
GTAG_HEAD_LEGAL = gtag_head("https://www.antere.com.br/site-config.js")

COOKIE_SCRIPT = r"""
<style>
.cookie-faixa{position:fixed;left:0;right:0;bottom:0;z-index:40;background:#1C1E2A;color:#F1EFEA;border-top:1px solid #2C2F3E;box-shadow:0 -6px 20px rgba(0,0,0,.25);padding:1rem 16px calc(1rem + env(safe-area-inset-bottom,0px));font:400 .95rem/1.45 'Source Sans 3',ui-sans-serif,system-ui,sans-serif}
.cookie-faixa .cf-in{max-width:1120px;margin:0 auto;display:flex;flex-wrap:wrap;gap:.75rem 1.25rem;align-items:center;justify-content:space-between}
.cookie-faixa p{margin:0;flex:1 1 320px}
.cookie-faixa a{color:#A3A0F5}
.cookie-faixa .cf-bt{display:flex;gap:.6rem;flex:0 0 auto}
.cookie-faixa button{font:600 .95rem/1 'Sora',ui-sans-serif,system-ui,sans-serif;min-height:44px;padding:.65rem 1.2rem;border-radius:999px;border:2px solid #7B76F0;background:#7B76F0;color:#0F1020;cursor:pointer}
.cookie-faixa button:focus-visible{outline:3px solid #D9822B;outline-offset:2px}
@media (max-width:520px){.cookie-faixa .cf-bt{flex:1 1 100%}.cookie-faixa button{flex:1}}
body.cookies-aberto{padding-bottom:calc(var(--faixa-cookies,0px) + 16px)}
@media print{.cookie-faixa{display:none}}
</style>
<script>
/* Aviso de cookies (15/10/2026), atrás da chave ANTERE_COOKIES (site-config.js). Desligada: não faz nada.
   Ligada (Consent Mode v2, proposta de 16/10/2026): sem escolha guardada, mostra a faixa; "Aceitar" libera ad_storage, ad_user_data e
   ad_personalization (antereConsentimento, no <head>) e "Recusar" os mantém negados; a tag carrega nos dois casos;
   a escolha fica em localStorage "antere_cookies". O link "Preferências de cookies" no rodapé reabre a faixa. */
(function(){if(window.ANTERE_COOKIES!==true)return;var K='antere_cookies',f=null;
function le(){try{return JSON.parse(window.localStorage.getItem(K)||'null')}catch(e){return null}}
function grava(v){try{window.localStorage.setItem(K,JSON.stringify({escolha:v,em:new Date().toISOString()}))}catch(e){}}
function altura(){document.documentElement.style.setProperty('--faixa-cookies',(f&&!f.hidden?f.offsetHeight:0)+'px')}
function fecha(){if(f)f.hidden=true;document.body.classList.remove('cookies-aberto');altura()}
function abre(){if(!f){f=document.createElement('div');f.className='cookie-faixa';f.id='cookie-faixa';f.setAttribute('role','region');f.setAttribute('aria-label','Aviso de cookies');
 f.innerHTML='<div class="cf-in"><p>Usamos cookies do Google Ads para medir o resultado dos nossos anúncios. Sem o seu aceite, nenhum cookie de anúncio é gravado e o Google recebe só sinais sem identificação. Saiba mais na <a href="https://legal.antere.com.br/privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.</p><div class="cf-bt"><button type="button" id="cookie-recusar">Recusar</button><button type="button" id="cookie-aceitar">Aceitar</button></div></div>';
 document.body.appendChild(f);
 f.querySelector('#cookie-aceitar').addEventListener('click',function(){grava('aceito');fecha();if(window.antereConsentimento)window.antereConsentimento(true)});
 f.querySelector('#cookie-recusar').addEventListener('click',function(){grava('recusado');fecha();if(window.antereConsentimento)window.antereConsentimento(false)});
 window.addEventListener('resize',altura)}
 f.hidden=false;document.body.classList.add('cookies-aberto');altura()}
var cols=document.querySelector('footer .cols');if(cols){var a=document.createElement('a');a.href='#';a.id='cookie-preferencias';a.textContent='Preferências de cookies';a.addEventListener('click',function(e){e.preventDefault();abre()});cols.appendChild(a)}
if(!le())abre();
})();
</script>
"""

# ---- FORMULÁRIO (proposta.html) -------------------------------------------------------------------------------------
FORM_HEAD = """<meta name="robots" content="noindex">
<style>
.top .btn-primary{display:none}
.pf section{padding-block:clamp(1.5rem,5vw,3.5rem)}
/* 17/10/2026: o formulário inteiro no tema escuro do site, inclusive os controles nativos (opções, caixas, lista, setas dos números) */
.pf,.pf input,.pf select,.pf textarea{color-scheme:dark}
.pf a:not(.btn){color:var(--indigo-ink)}
.pf select option{background:var(--surface);color:var(--ink)}
.pf input:-webkit-autofill,.pf input:-webkit-autofill:hover,.pf input:-webkit-autofill:focus{-webkit-text-fill-color:var(--ink);-webkit-box-shadow:0 0 0 1000px var(--surface) inset;caret-color:var(--ink);transition:background-color 9999s}
.pf input::placeholder{color:var(--ink-3);opacity:1}
.pf-wrap{max-width:640px}
.pf-passo{display:grid;gap:1.1rem}
.pf-passo h1{font-size:clamp(1.7rem,6vw,2.4rem)}
.pf-destaque{background:var(--indigo-tint);border-left:4px solid var(--indigo);border-radius:10px;padding:.9rem 1rem;font-family:var(--font-display);font-weight:600;color:var(--ink);font-size:1.02rem}
.pf form{display:grid;gap:1.05rem}
.pf .campo{display:grid;gap:.35rem}
.pf label,.pf legend{font-weight:600;color:var(--ink)}
.pf .dica{color:var(--ink-3);font-size:.9rem}
.pf input[type=text],.pf input[type=email],.pf input[type=tel],.pf input[type=number],.pf select{font:inherit;font-size:1.05rem;width:100%;min-height:50px;padding:.7rem .85rem;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink)}
.pf fieldset{border:0;margin:0;padding:0;display:grid;gap:.5rem}
.pf .opcao{display:flex;gap:.7rem;align-items:flex-start;padding:.8rem .9rem;border:1px solid var(--line);border-radius:10px;background:var(--surface);cursor:pointer;font-weight:500}
.pf .opcao input{width:20px;height:20px;margin:.15rem 0 0;flex:none;accent-color:var(--indigo)}
.pf .opcao:has(input:checked){border-color:var(--indigo);background:var(--indigo-tint)}
.pf .consent{font-weight:400;font-size:.95rem;color:var(--ink-2)}
.pf .optin{margin-top:.55rem}
.pf .erro{color:#C0392B;font-size:.92rem;font-weight:600;margin:0}
.pf .erro:empty{display:none}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .pf .erro{color:#FF8A7A}}
:root[data-theme="dark"] .pf .erro{color:#FF8A7A}
.pf [aria-invalid="true"]{border-color:#C0392B!important}
.pf .btn{justify-content:center;min-height:52px;font-size:1.02rem}
.pf .btn-primary[disabled]{cursor:progress;transform:none}
.pf .btn-ghost{color:var(--indigo-ink);border-color:var(--indigo-soft)}
.pf .btn-ghost:hover{background:var(--indigo-tint)}
.pf .acoes{display:grid;gap:.75rem}
@media (min-width:600px){.pf .acoes{grid-template-columns:auto auto;justify-content:start}}
.pf .aviso{color:var(--ink-2);font-size:.95rem}
.pf .status{color:var(--ink);font-weight:600}
.pf .status:empty{display:none}
.pf .empresa{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:1.1rem 1.2rem;display:grid;gap:.5rem}
.pf .empresa dl{display:grid;grid-template-columns:auto 1fr;gap:.25rem .9rem;margin:0}
.pf .empresa dt{color:var(--ink-3)}
.pf .empresa dd{margin:0;font-weight:600;color:var(--ink);overflow-wrap:anywhere}
.pf .empresa .acoes{display:flex;flex-wrap:nowrap;gap:.5rem}
.pf .empresa .acoes .btn{min-height:36px;height:36px;padding:0 .95rem;font-size:.9rem;white-space:nowrap;line-height:1}
.pf .btn{white-space:normal;text-align:center;line-height:1.2}
.pf .ok-marca{color:var(--petroleo);font-weight:600}
.pf .grupo{display:grid;gap:1.05rem;padding-top:1rem;border-top:1px solid var(--line)}
.pf .grupo-t{font-size:1.05rem;color:var(--ink)}
.pf .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.pf .sugestao{background:var(--ambar-tint);border-left:4px solid var(--ambar);border-radius:10px;padding:.8rem .9rem;display:grid;gap:.6rem;color:var(--ink)}
.pf .sugestao .acoes{grid-template-columns:auto auto;justify-content:start}
.pf .sugestao .btn{min-height:44px;font-size:.95rem;padding:.55rem 1rem}
.pf [hidden]{display:none!important}
</style>
"""

FORM_BODY = r"""
<main class="pf">
<section><div class="wrap pf-wrap">

<div class="pf-passo" id="pf-e1">
  <span class="eyebrow">Etapa 1 de 2</span>
  <h1 tabindex="-1">Quero minha proposta</h1>
  <p class="pf-destaque">C6 Pay: crédito a partir de 1,84% (31 dias) e débito a partir de 0,82%. Pix grátis e ilimitado somente no C6 Bank. Nos demais bancos que atendemos, cada um tem a sua condição, e o cliente trata direto com o banco.</p>
  <form id="f1" novalidate>
    <div class="campo"><label for="f-nome">Nome completo</label><input id="f-nome" name="nome" type="text" autocomplete="name" maxlength="80" required><p class="erro" id="e-nome"></p></div>
    <div class="campo"><label for="f-whatsapp">WhatsApp</label><input id="f-whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(11) 91234-5678" maxlength="16" required><p class="erro" id="e-whatsapp"></p>
      <label class="opcao consent optin"><input type="checkbox" id="f-optin" name="optin_whatsapp"> <span id="t-optin">Quero receber a proposta e o acompanhamento da Antere pelo WhatsApp</span></label></div>
    <div class="campo"><label for="f-email">E-mail</label><input id="f-email" name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" required><span class="dica">A proposta chega neste e-mail.</span><p class="erro" id="e-email"></p>
      <div class="sugestao" id="sug-email" role="status" aria-live="polite" hidden><span>Você quis dizer <strong id="sug-texto"></strong>?</span><div class="acoes"><button class="btn btn-primary" type="button" id="sug-sim">Sim, trocar</button><button class="btn btn-ghost" type="button" id="sug-nao">Não, está certo</button></div></div></div>
    <div class="campo"><label for="f-cnpj">CNPJ</label><input id="f-cnpj" name="cnpj" type="text" inputmode="numeric" autocomplete="off" placeholder="00.000.000/0000-00" maxlength="18" required><p class="erro" id="e-cnpj"></p></div>
    <fieldset class="campo" id="g-produtos"><legend>O que você procura?</legend><span class="dica">Marque uma ou mais opções.</span>
      <label class="opcao"><input type="checkbox" name="produtos" value="tef"> TEF integrado ao caixa</label>
      <label class="opcao"><input type="checkbox" name="produtos" value="c6pay"> C6 Pay: crédito a partir de 1,84% (31 dias) e débito a partir de 0,82%</label>
      <label class="opcao"><input type="checkbox" name="produtos" value="link"> Link de pagamento / pagamento online</label>
      <label class="opcao"><input type="checkbox" name="produtos" value="pdvet"> Sistema PDV (PDVet)</label>
      <p class="aviso" id="n-c6tef" hidden>O C6 Pay é oferecido junto com o TEF integrado ao caixa.</p>
      <p class="erro" id="e-produtos"></p></fieldset>
    <div class="campo" id="c-caixas" hidden><label for="f-caixas">Nº de caixas</label><input id="f-caixas" name="caixas" type="number" inputmode="numeric" min="1" max="999" step="1"><span class="dica">Quantos pontos de venda (caixas) a empresa tem.</span><p class="erro" id="e-caixas"></p></div>
    <div class="campo"><label class="opcao consent"><input type="checkbox" id="f-lgpd" name="consentimento_lgpd" required> <span>Concordo com o uso dos meus dados para elaboração da proposta, conforme a LGPD e a <a href="https://legal.antere.com.br/privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.</span></label><p class="erro" id="e-consentimento_lgpd"></p></div>
    <label class="hp" aria-hidden="true">Site<input name="website" type="text" tabindex="-1" autocomplete="off"></label>
    <p class="status" id="s1" role="status" aria-live="polite"></p>
    <p class="aviso-contato" id="t-contato">Ao enviar, você aceita receber contato da Antere por e-mail, telefone e WhatsApp. Veja os <a href="https://legal.antere.com.br/termos.html#comunicacao" target="_blank" rel="noopener">termos</a>.</p>
    <div class="acoes"><button class="btn btn-primary" type="submit" id="b1">Continuar</button></div>
  </form>
  <p><a class="btn btn-ghost" data-wa="formulario_etapa1" href="https://wa.me/__NUM__?text=__MSGQ__" target="_blank" rel="noopener">Falar no WhatsApp</a></p>
</div>

<div class="pf-passo" id="pf-pdvet" hidden>
  <span class="eyebrow">Sistema PDV (PDVet)</span>
  <h1 tabindex="-1">Seu contato está registrado.</h1>
  <p class="lede">Para conhecer e contratar o sistema PDV, continue no formulário da PDVet.</p>
  <div class="acoes"><a class="btn btn-primary" id="l-pdvet" href="__PDVET__" rel="noopener">Continuar no site da PDVet</a></div>
</div>

<div class="pf-passo" id="pf-e2" hidden>
  <span class="eyebrow">Etapa 2 de 2</span>
  <h1 tabindex="-1">Falta pouco para sua proposta</h1>
  <form id="f2" novalidate>
    <div class="empresa" id="bloco-empresa">
      <strong>Sua empresa (consultada pelo CNPJ)</strong>
      <dl><dt>Razão social</dt><dd id="v-razao"></dd><dt>CNPJ</dt><dd id="v-cnpj"></dd><dt>Cidade/UF</dt><dd id="v-cidade"></dd></dl>
      <div class="acoes" id="acoes-empresa"><button class="btn btn-primary" type="button" id="b-correto">✓ Dados corretos</button><button class="btn btn-ghost" type="button" id="b-corrigir">Corrigir</button></div>
      <p class="ok-marca" id="m-correto" hidden>Dados confirmados.</p>
    </div>
    <div class="campo" id="c-razao" hidden><label for="f-razao">Razão social</label><input id="f-razao" name="razao_social" type="text" autocomplete="organization" maxlength="120"><span class="dica" id="d-razao"></span><p class="erro" id="e-razao_social"></p></div>
    <div class="grupo" id="c-tef" hidden><h2 class="grupo-t">TEF integrado ao caixa</h2>
      <div class="campo"><label for="f-sistema">Sistema PDV</label><input id="f-sistema" name="sistema_pdv" type="text" maxlength="80"><span class="dica">O sistema de caixa que você usa hoje. Se não usa nenhum, escreva "nenhum".</span><p class="erro" id="e-sistema_pdv"></p></div>
      <div class="campo"><label for="f-lojas">Nº de lojas</label><input id="f-lojas" name="lojas" type="number" inputmode="numeric" min="1" max="999" step="1"><p class="erro" id="e-lojas"></p></div>
    </div>
    <div class="grupo" id="c-c6" hidden><h2 class="grupo-t">C6 Pay</h2>
      <fieldset class="campo" id="c-vendas"><legend>Vendas no cartão por mês</legend>
        <label class="opcao"><input type="radio" name="vendas_cartao" value="ate_8mil"> Até R$ 8 mil</label>
        <label class="opcao"><input type="radio" name="vendas_cartao" value="8_30mil"> R$ 8 mil a R$ 30 mil</label>
        <label class="opcao"><input type="radio" name="vendas_cartao" value="acima_30mil"> Acima de R$ 30 mil</label>
        <p class="erro" id="e-vendas_cartao"></p></fieldset>
      <fieldset class="campo" id="c-receb"><legend>Prazo de recebimento</legend>
        <label class="opcao"><input type="radio" name="recebimento" value="d1"> D+1 com antecipação</label>
        <label class="opcao"><input type="radio" name="recebimento" value="d31"> D+31 sem antecipação</label>
        <p class="erro" id="e-recebimento"></p></fieldset>
    </div>
    <div class="grupo" id="c-link" hidden><h2 class="grupo-t">Link de pagamento / pagamento online</h2>
      <div class="campo"><label for="f-faixa">Volume de transações por mês no link</label>
        <select id="f-faixa" name="faixa_link"><option value="">Escolha a faixa</option><option value="ate_200">Até 200</option><option value="201_600">201 a 600</option><option value="601_1000">601 a 1.000</option><option value="1001_1500">1.001 a 1.500</option><option value="1501_3000">1.501 a 3.000</option><option value="3001_6000">3.001 a 6.000</option><option value="6001_10000">6.001 a 10.000</option><option value="acima_10000">Acima de 10.000</option></select>
        <p class="erro" id="e-faixa_link"></p></div>
    </div>
    <label class="hp" aria-hidden="true">Site<input name="website" type="text" tabindex="-1" autocomplete="off"></label>
    <p class="status" id="s2" role="status" aria-live="polite"></p>
    <div class="acoes"><button class="btn btn-primary" type="submit" id="b2">Receber minha proposta</button></div>
    <p class="aviso">Se você parar aqui, tudo bem: nossa equipe comercial entra em contato para completar.</p>
  </form>
</div>

<div class="pf-passo" id="pf-fim" hidden>
  <span class="eyebrow">Pronto</span>
  <h1 tabindex="-1">Sua proposta foi enviada.</h1>
  <p class="lede" id="t-fim">Enviamos para <strong id="v-email"></strong>. Se não encontrar na caixa de entrada, procure também nas pastas Spam e Promoções.</p>
  <p class="aviso" id="t-escalonar" hidden>Pelo volume informado, um consultor vai falar com você para ajustar a proposta.</p>
  <div class="empresa" id="pdvet-adicional" hidden><strong>Você também marcou o Sistema PDV (PDVet).</strong><p class="aviso">Para conhecer e contratar o sistema PDV, continue no formulário da PDVet.</p><div class="acoes"><a class="btn btn-ghost" id="l-pdvet-adicional" href="__PDVET__" rel="noopener">Continuar no site da PDVet</a></div></div>
  <div class="acoes"><a class="btn btn-primary" data-wa="formulario_fim" href="https://wa.me/__NUM__?text=__MSGQ__" target="_blank" rel="noopener">Tirar dúvidas no WhatsApp</a></div>
</div>

</div></section>
</main>
""".replace('__NUM__', WHATSAPP_NUMERO).replace('__MSGQ__', __import__('urllib.parse').parse.quote(WHATSAPP_MSG)).replace('__PDVET__', URL_PDVET)

FORM_JS = r"""
<script>
/* Formulário de proposta em 2 etapas (15/10/2026). Contrato: antere-automacao/docs/contrato_formulario_site.md.
   Com a chave desligada (site-config.js), a página manda o visitante ao formulário antigo; ?previa=1 abre mesmo assim (teste). */
(function(){
/* AUT-133 (29/12): versão do texto do opt-in que está na tela (#t-optin, a caixa opcional de 30/10). Trocar sempre que o texto mudar,
   junto com a tabela OPTIN_VERSOES da Operação (antere-automacao, n8n/lib/optin_versao.js): versão que o n8n não conhece descarta o opt-in. */
var OPTIN_VERSAO='site-v1-3010';
var E1='__E1__',E2='__E2__',CONTA_PJ='__CONTA_PJ__',DADOS='__DADOS__',DOM=__DOM__,ANTIGO='__ANTIGO__',PDVET='__PDVET__',SEND_TO='__SENDTO__',K='antere_form_site';
var q;try{q=new URLSearchParams(window.location.search)}catch(e){q=new URLSearchParams('')}
var ORIG=['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','ref'];
if(window.ANTERE_FORM_NOVO!==true&&q.get('previa')!=='1'){var u0=new URL(ANTIGO);ORIG.forEach(function(k){var v=q.get(k);if(v&&k!=='ref')u0.searchParams.set(k,v)});window.location.replace(u0.toString());return}
var g=null;try{g=JSON.parse(window.sessionStorage.getItem('antere_utm')||'null')}catch(e){g=null}
function origem(){var o={};ORIG.forEach(function(k){var v=q.get(k)||(g&&g[k])||'';o[k]=String(v).slice(0,200)});if(!o.ref)o.ref='site_institucional';return o}
var $=function(id){return document.getElementById(id)};
var st={};try{st=JSON.parse(window.sessionStorage.getItem(K)||'{}')||{}}catch(e){st={}}
function salva(){try{window.sessionStorage.setItem(K,JSON.stringify(st))}catch(e){}}
function mostra(id){['pf-e1','pf-pdvet','pf-e2','pf-fim'].forEach(function(x){$(x).hidden=(x!==id)});window.scrollTo(0,0);var h=$(id).querySelector('h1');if(h)h.focus({preventScroll:true})}
var MSG={nome:{obrigatorio:'Informe seu nome completo.',invalido:'Informe seu nome completo.'},whatsapp:{obrigatorio:'Informe seu WhatsApp com DDD.',invalido:'Confira o WhatsApp: use o DDD e o número.'},
 email:{obrigatorio:'Informe seu e-mail.',invalido:'Confira o e-mail.',dominio_sem_email:'Esse endereço não recebe e-mail. Confira o que vem depois do @.'},cnpj:{obrigatorio:'Informe o CNPJ.',invalido:'Confira o CNPJ: os números não batem.'},
 caixas:{obrigatorio:'Informe o número de caixas.',invalido:'Use um número de 1 a 999.'},
 consentimento_lgpd:{obrigatorio:'Para continuar, marque a concordância com o uso dos dados.',invalido:'Para continuar, marque a concordância com o uso dos dados.'},
 razao_social:{obrigatorio:'Informe a razão social.',invalido:'Confira a razão social.'},sistema_pdv:{obrigatorio:'Informe o sistema PDV (ou "nenhum").',invalido:'Confira o sistema PDV.'},
 lojas:{obrigatorio:'Informe o número de lojas.',invalido:'Use um número de 1 a 999.'},produtos:{obrigatorio:'Escolha pelo menos uma opção.',invalido:'Escolha pelo menos uma opção.',c6pay_sem_tef:'O C6 Pay é oferecido junto com o TEF integrado ao caixa. Marque também "TEF integrado ao caixa".'},
 faixa_link:{obrigatorio:'Escolha o volume de transações por mês.',invalido:'Escolha o volume de transações por mês.'},vendas_cartao:{obrigatorio:'Escolha quanto vende no cartão.',invalido:'Escolha quanto vende no cartão.'},
 recebimento:{obrigatorio:'Escolha o prazo de recebimento.',invalido:'Escolha o prazo de recebimento.'}};
var ALVO={nome:'f-nome',whatsapp:'f-whatsapp',email:'f-email',cnpj:'f-cnpj',caixas:'f-caixas',consentimento_lgpd:'f-lgpd',razao_social:'f-razao',sistema_pdv:'f-sistema',lojas:'f-lojas',produtos:'g-produtos',faixa_link:'f-faixa',vendas_cartao:'c-vendas',recebimento:'c-receb'};
function limpaErros(f){var es=f.querySelectorAll('.erro');for(var i=0;i<es.length;i++)es[i].textContent='';var iv=f.querySelectorAll('[aria-invalid]');for(var j=0;j<iv.length;j++)iv[j].removeAttribute('aria-invalid')}
function marca(lista){var primeiro=null;(lista||[]).forEach(function(x){var e=$('e-'+x.campo);if(!e)return;e.textContent=(MSG[x.campo]||{})[x.erro]||'Confira este campo.';var a=$(ALVO[x.campo]);if(a){a.setAttribute('aria-invalid','true');a.setAttribute('aria-describedby','e-'+x.campo);if(!primeiro)primeiro=a}});
 if(primeiro){var foco=primeiro.matches('input,select')?primeiro:primeiro.querySelector('input');(foco||primeiro).focus();primeiro.scrollIntoView({block:'center'})}}
function dig(v){return String(v||'').replace(/\D/g,'')}
function cnpjOk(v){var d=dig(v);if(d.length!==14||/^(\d)\1{13}$/.test(d))return false;function dv(b){var w=b.length===12?[5,4,3,2,9,8,7,6,5,4,3,2]:[6,5,4,3,2,9,8,7,6,5,4,3,2],s=0;for(var i=0;i<b.length;i++)s+=+b[i]*w[i];var r=s%11;return r<2?0:11-r}return dv(d.slice(0,12))===+d[12]&&dv(d.slice(0,13))===+d[13]}
function zapOk(v){var d=dig(v).replace(/^55(?=\d{10,11}$)/,'');return /^[1-9]\d(9\d{8}|[2-8]\d{7})$/.test(d)}
function mCnpj(v){var d=dig(v).slice(0,14),r=d.slice(0,2);if(d.length>2)r+='.'+d.slice(2,5);if(d.length>5)r+='.'+d.slice(5,8);if(d.length>8)r+='/'+d.slice(8,12);if(d.length>12)r+='-'+d.slice(12);return r}
function mZap(v){var d=dig(v);if(d.length>11&&d.indexOf('55')===0)d=d.slice(2);d=d.slice(0,11);if(!d)return'';if(d.length<3)return'('+d;var n=d.slice(2),c=n.length>8?5:4;return'('+d.slice(0,2)+') '+n.slice(0,c)+(n.length>c?'-'+n.slice(c):'')}
function int(v){var s=String(v||'').trim();return /^\d{1,3}$/.test(s)?+s:NaN}
$('f-cnpj').addEventListener('input',function(){this.value=mCnpj(this.value)});
// 18/10 (Rodrigo): o C6 Pay só é oferecido junto com o TEF; o Nº de caixas só aparece (e só é pedido) com TEF
function regraTef(e){var t=$('f1').querySelector('input[name="produtos"][value="tef"]'),c6=$('f1').querySelector('input[name="produtos"][value="c6pay"]');
 if(e&&e.target===c6&&c6.checked)t.checked=true;if(e&&e.target===t&&!t.checked)c6.checked=false;
 $('n-c6tef').hidden=!c6.checked;$('c-caixas').hidden=!t.checked}
$('f1').addEventListener('change',function(e){if(e.target&&e.target.name==='produtos')regraTef(e)});
$('f-whatsapp').addEventListener('input',function(){this.value=mZap(this.value)});
function marcados(f,n){var r=[],cs=f.querySelectorAll('input[name="'+n+'"]:checked');for(var i=0;i<cs.length;i++)r.push(cs[i].value);return r}
function radio(f,n){var r=f.querySelector('input[name="'+n+'"]:checked');return r?r.value:''}
function envia(url,corpo){var c=window.AbortController?new AbortController():null,t=c?setTimeout(function(){c.abort()},30000):0;
 return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo),signal:c?c.signal:undefined})
  .then(function(r){clearTimeout(t);return r.json().catch(function(){return{}}).then(function(j){return{status:r.status,j:j||{}}})},function(e){clearTimeout(t);throw e})}
var FALHA='Não foi possível enviar agora. Tente de novo em instantes ou fale com a gente no WhatsApp.';
function conversao(){if(typeof window.gtag==='function'){try{window.gtag('event','conversion',{send_to:SEND_TO})}catch(e){}}}

// ---------- e-mail: sugestão de correção (o lead confirma) e dados do lead cadastrado
function dist(a,b){var m=a.length,n=b.length,d=[],i,j;for(i=0;i<=m;i++){d[i]=[i]}for(j=0;j<=n;j++)d[0][j]=j;
 for(i=1;i<=m;i++)for(j=1;j<=n;j++){var c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[m][n]}
function sugere(email){var e=String(email||'').trim(),i=e.lastIndexOf('@');if(i<1)return'';var u=e.slice(0,i),d=e.slice(i+1).toLowerCase();if(!d||DOM.indexOf(d)>=0)return'';
 if(/\.br$/.test(d)&&DOM.indexOf(d.slice(0,-3))>=0)return u+'@'+d.slice(0,-3);
 // regra de 16/10 (Rodrigo): distância 1 se o nome antes do primeiro ponto tem até 5 letras, 2 se é maior; a primeira letra tem de
 // ser a mesma (olive.com não vira live.com)
 var lim=d.split('.')[0].length<=5?1:2,melhor='',md=lim+1;for(var k=0;k<DOM.length;k++){if(DOM[k].charAt(0)!==d.charAt(0))continue;var x=dist(d,DOM[k]);if(x<md){md=x;melhor=DOM[k]}}return melhor?u+'@'+melhor:''}
var sug={valor:'',para:'',respondida:{}};
function mostraSugestao(valor,para){sug.valor=valor;sug.para=para;$('sug-texto').textContent=para;$('sug-email').hidden=false}
function escondeSugestao(){$('sug-email').hidden=true;sug.valor='';sug.para=''}
function confereEmail(){var v=$('f-email').value.trim(),p=sugere(v);if(p&&!sug.respondida[v.toLowerCase()]){mostraSugestao(v,p);return true}if(!p)escondeSugestao();return false}
$('f-email').addEventListener('blur',confereEmail);
$('f-email').addEventListener('input',function(){if(sug.valor&&this.value.trim()!==sug.valor)escondeSugestao()});
$('sug-sim').addEventListener('click',function(){$('f-email').value=sug.para;sug.respondida[sug.para.toLowerCase()]=true;escondeSugestao();$('e-email').textContent='';$('f-email').removeAttribute('aria-invalid');$('f-email').focus()});
$('sug-nao').addEventListener('click',function(){sug.respondida[sug.valor.toLowerCase()]=true;escondeSugestao();$('f-email').focus()});
// link de lote ou campanha com lead_id e token: abre com o nome e o e-mail cadastrados (o lead pode editar)
var cad=null;
(function(){var lid=q.get('lead_id')||'',tk=q.get('token')||'';if(!/^[0-9a-f]{24}$/.test(lid)||!/^[0-9a-f]{32}$/.test(tk))return;
 try{var u=new URL(window.location.href);u.searchParams.delete('lead_id');u.searchParams.delete('token');window.history.replaceState(null,'',u.pathname+u.search+u.hash)}catch(e){}
 if(st.lead_id)return;
 var c=window.AbortController?new AbortController():null,t=c?setTimeout(function(){c.abort()},8000):0;
 fetch(DADOS+'?lead_id='+lid+'&token='+tk,{signal:c?c.signal:undefined}).then(function(r){clearTimeout(t);return r.ok?r.json():null}).then(function(j){
  if(!j||!j.email)return;cad={lead_id:lid,token:tk,email:String(j.email).trim()};
  if(!$('f-email').value.trim())$('f-email').value=cad.email;if(j.nome_contato&&!$('f-nome').value.trim())$('f-nome').value=String(j.nome_contato).slice(0,80)}).catch(function(){clearTimeout(t)})})();

// ---------- etapa 1
var f1=$('f1'),b1=$('b1'),s1=$('s1');
f1.addEventListener('submit',function(e){e.preventDefault();limpaErros(f1);s1.textContent='';
 var c={nome:f1.nome.value.trim(),whatsapp:f1.whatsapp.value.trim(),email:f1.email.value.trim(),cnpj:dig(f1.cnpj.value),caixas:f1.caixas.value.trim(),produtos:marcados(f1,'produtos'),consentimento_lgpd:$('f-lgpd').checked,optin_whatsapp:$('f-optin').checked,optin_whatsapp_texto:$('t-optin').textContent,optin_versao:OPTIN_VERSAO,website:f1.website.value};
 var er=[];
 if(c.nome.length<2||!/[A-Za-zÀ-ÿ]/.test(c.nome))er.push({campo:'nome',erro:c.nome?'invalido':'obrigatorio'});
 if(!zapOk(c.whatsapp))er.push({campo:'whatsapp',erro:c.whatsapp?'invalido':'obrigatorio'});
 if(!/^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(c.email))er.push({campo:'email',erro:c.email?'invalido':'obrigatorio'});
 if(!cnpjOk(c.cnpj))er.push({campo:'cnpj',erro:c.cnpj?'invalido':'obrigatorio'});
 var temTef=c.produtos.indexOf('tef')>=0,cx=int(c.caixas);if(!temTef)delete c.caixas;else if(!(cx>=1&&cx<=999))er.push({campo:'caixas',erro:c.caixas?'invalido':'obrigatorio'});
 if(!c.produtos.length)er.push({campo:'produtos',erro:'obrigatorio'});
 if(!c.consentimento_lgpd)er.push({campo:'consentimento_lgpd',erro:'obrigatorio'});
 if(er.length){marca(er);return}
 if(confereEmail()){$('sug-email').scrollIntoView({block:'center'});$('sug-sim').focus();return}
 if(temTef)c.caixas=cx;var o=origem();for(var k in o)c[k]=o[k];
 if(cad){c.lead_id_cadastro=cad.lead_id;c.token_cadastro=cad.token;c.email_alterado=c.email.toLowerCase()!==cad.email.toLowerCase()}
 b1.disabled=true;s1.textContent='Enviando e consultando o CNPJ…';
 envia(E1,c).then(function(x){var j=x.j;b1.disabled=false;s1.textContent='';
  if(x.status===200&&j.ok){
   if(j.proximo==='pdvet'){conversao();$('l-pdvet').href=(j.url&&/^https:\/\//.test(j.url))?j.url:PDVET;mostra('pf-pdvet');return}
   if(j.proximo==='etapa2'&&j.lead_id&&j.pedido_token){conversao();st.lead_id=j.lead_id;st.pedido_token=j.pedido_token;st.produtos=(Array.isArray(j.produtos)&&j.produtos.length)?j.produtos:c.produtos;st.adicional=(Array.isArray(j.interesse_adicional)&&j.interesse_adicional.indexOf('pdvet')>=0)?((j.url_pdvet&&/^https:\/\//.test(j.url_pdvet))?j.url_pdvet:PDVET):'';st.email=c.email;st.cnpj=c.cnpj;st.empresa=j.empresa||{};salva();preparaE2();mostra('pf-e2');return}
   mostra('pf-fim');$('t-fim').textContent='Recebemos seus dados. Nossa equipe comercial entra em contato.';return}
  if(x.status===422&&j.erros){marca(j.erros);j.erros.forEach(function(y){if(y.campo==='email'&&y.sugestao){var sg=String(y.sugestao),v=$('f-email').value.trim();mostraSugestao(v,sg.indexOf('@')>0?sg:v.slice(0,v.lastIndexOf('@')+1)+sg)}});return}
  s1.textContent=j.mensagem||FALHA}).catch(function(){b1.disabled=false;s1.textContent=FALHA})});

// ---------- etapa 2
var f2=$('f2'),b2=$('b2'),s2=$('s2');
function preparaE2(){var em=st.empresa||{},conf=em.cnpj_confirmado===true&&em.razao_social;
 $('v-cnpj').textContent=mCnpj(st.cnpj||'');var pr=st.produtos||[];$('c-tef').hidden=pr.indexOf('tef')<0;$('c-c6').hidden=pr.indexOf('c6pay')<0;$('c-link').hidden=pr.indexOf('link')<0;
 if(conf){$('bloco-empresa').hidden=false;$('v-razao').textContent=em.razao_social;$('v-cidade').textContent=[em.cidade,em.uf].filter(Boolean).join('/')||'—';$('c-razao').hidden=true;$('f-razao').value=em.razao_social;st.razaoConfirmada=false}
 else{$('bloco-empresa').hidden=true;$('c-razao').hidden=false;$('f-razao').value='';$('d-razao').textContent='Não conseguimos consultar o CNPJ agora. Digite a razão social da empresa.'}}
$('b-correto').addEventListener('click',function(){$('acoes-empresa').hidden=true;$('m-correto').hidden=false;$('c-razao').hidden=true;$('f-razao').value=(st.empresa||{}).razao_social||''});
$('b-corrigir').addEventListener('click',function(){$('acoes-empresa').hidden=true;$('m-correto').hidden=true;$('c-razao').hidden=false;$('d-razao').textContent='Digite a razão social correta.';$('f-razao').focus()});
f2.addEventListener('submit',function(e){e.preventDefault();limpaErros(f2);s2.textContent='';
 // 17/10 (Rodrigo): os produtos vêm da etapa 1; a etapa 2 pede os campos dos produtos escolhidos (C6 Pay e link)
 // 18/10 (Rodrigo): sistema PDV e lojas só com TEF; os produtos ficam no pedido da etapa 1 (não vão de novo)
 var p=st.produtos||[],c={lead_id:st.lead_id,pedido_token:st.pedido_token,razao_social:$('f-razao').value.trim(),website:f2.website.value},er=[];
 if(c.razao_social.length<2){er.push({campo:'razao_social',erro:'obrigatorio'});$('c-razao').hidden=false}
 if(p.indexOf('tef')>=0){c.sistema_pdv=f2.sistema_pdv.value.trim();if(!c.sistema_pdv)er.push({campo:'sistema_pdv',erro:'obrigatorio'});
  var lj=int(f2.lojas.value);if(lj>=1&&lj<=999)c.lojas=lj;else er.push({campo:'lojas',erro:f2.lojas.value.trim()?'invalido':'obrigatorio'})}
 if(p.indexOf('c6pay')>=0){c.vendas_cartao=radio(f2,'vendas_cartao');c.recebimento=radio(f2,'recebimento');
  if(!c.vendas_cartao)er.push({campo:'vendas_cartao',erro:'obrigatorio'});if(!c.recebimento)er.push({campo:'recebimento',erro:'obrigatorio'})}
 if(p.indexOf('link')>=0){c.faixa_link=$('f-faixa').value;if(!c.faixa_link)er.push({campo:'faixa_link',erro:'obrigatorio'})}
 if(er.length){marca(er);return}
 if(CONTA_PJ)c.conta_pj_c6=CONTA_PJ;
 b2.disabled=true;s2.textContent='Enviando…';
 envia(E2,c).then(function(x){var j=x.j;b2.disabled=false;s2.textContent='';
  if((x.status===200&&j.ok)||j.erro==='ja_enviado'){$('v-email').textContent=j.email||st.email||'';$('t-escalonar').hidden=!j.escalonar;
   // AUT-156 (25/12, Rodrigo): rede = 2 ou mais lojas no corpo enviado; a proposta não vai por e-mail, a equipe entra em contato (vence o escalonar)
   if(x.status===200&&j.ok===true&&j.status==='proposta_enviada'&&typeof c.lojas==='number'&&c.lojas>=2){$('pf-fim').querySelector('.pf-titulo,h1').textContent='Recebemos seu pedido.';$('t-fim').textContent='Nossa equipe vai entrar em contato.';$('t-escalonar').hidden=true}
   var up=(Array.isArray(j.interesse_adicional)&&j.interesse_adicional.indexOf('pdvet')>=0&&j.url_pdvet&&/^https:\/\//.test(j.url_pdvet))?j.url_pdvet:st.adicional;$('pdvet-adicional').hidden=!up;if(up)$('l-pdvet-adicional').href=up;st={};salva();mostra('pf-fim');return}
  if(x.status===422&&j.erros){if(j.erros.some(function(y){return y.erro==='c6pay_sem_tef'})){s2.textContent=MSG.produtos.c6pay_sem_tef+' Volte à etapa 1 para ajustar.';return}marca(j.erros);return}
  if(j.erro==='pedido_nao_encontrado'){st={};salva();s2.textContent='Não encontramos seu pedido. Preencha a etapa 1 de novo.';setTimeout(function(){mostra('pf-e1')},2500);return}
  s2.textContent=j.mensagem||FALHA}).catch(function(){b2.disabled=false;s2.textContent=FALHA})});

if(st.lead_id&&st.pedido_token&&st.produtos){preparaE2();mostra('pf-e2')}else if(st.lead_id){st={};salva()}
})();
</script>
""".replace('__E1__', WEBHOOK_ETAPA1).replace('__CONTA_PJ__', CONTA_PJ_ENVIO).replace('__DADOS__', WEBHOOK_DADOS).replace('__DOM__', __import__('json').dumps(DOMINIOS_COMUNS)).replace('__E2__', WEBHOOK_ETAPA2).replace('__ANTIGO__', FORM_ANTIGO).replace('__PDVET__', URL_PDVET).replace('__SENDTO__', ADS_SEND_TO)
