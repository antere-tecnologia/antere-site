/* Chave do formulário de proposta em 2 etapas (antere-site, README, seção "Chave do formulário").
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
(function(){if(/^((www|legal)\.)?antere\.com\.br$/.test(window.location.hostname))return;
var TXT='Prévia de demonstração: formulários e WhatsApp desligados. No site oficial (www.antere.com.br) funcionam normalmente.';
function aviso(){var a=document.getElementById('aviso-demo');if(!a){a=document.createElement('div');a.id='aviso-demo';a.setAttribute('role','status');
 a.style.cssText='position:fixed;left:12px;right:12px;top:12px;z-index:60;max-width:560px;margin:0 auto;background:#101010;color:#F6F6F3;font:500 14px/1.4 system-ui,sans-serif;padding:10px 40px 10px 14px;border-radius:3px';
 a.innerHTML='<span></span><button type="button" aria-label="Fechar" style="position:absolute;right:6px;top:4px;background:none;border:0;color:inherit;font-size:20px;cursor:pointer;min-width:32px;min-height:32px">×</button>';
 a.firstChild.textContent=TXT;a.lastChild.addEventListener('click',function(){a.hidden=true});document.body.appendChild(a)}a.hidden=false}
document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href*="/form/proposta"],a[href*="proposta.html"],a[href*="wa.me/"],a[href="#demonstracao"]'):null;
 if(!a)return;e.preventDefault();e.stopImmediatePropagation();aviso()},true);
if(window.fetch){var f0=window.fetch;window.fetch=function(u,o){var s=String(u&&u.url||u||'');if(/raregoat-n8n\.cloudfy\.live\/(webhook|form)\//.test(s)){aviso();return Promise.reject(new Error('prévia'))}return f0.apply(this,arguments)}}
document.addEventListener('DOMContentLoaded',function(){var k='antere_aviso_demo';try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1')}catch(e){}aviso()});
})();
