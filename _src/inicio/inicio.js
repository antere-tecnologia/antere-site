<script>
/* Página inicial (redesenho SIT-05, 13/12/2026).
   Mini simulação (ponto 15): a mesma tabela e a mesma conta de /calculadora (TABELA_C6, getFaixa, recebimento padrão D+1), só com o
   crédito à vista. Roda no navegador; nada é enviado.
   Medição (ponto 18): cliques em "Receber proposta" (proposta_click, com o local) e uso da mini simulação (simulacao_uso, só a faixa
   e o modo, uma vez por página). Nenhum valor digitado sai do navegador. O clique no WhatsApp já vira whatsapp_click. */
(function(){
var TABELA_C6 = {
  D1: { ate_8k: { debito: 1.07, credito: 3.20, parcelado: 2.59 }, "8k_30k": { debito: 0.82, credito: 2.95, parcelado: 2.14 }, acima_30k: { debito: 0.82, credito: 2.95, parcelado: 2.14 } },
  D31: { ate_8k: { debito: 1.07, credito: 2.09, parcelado: 2.59 }, "8k_30k": { debito: 0.94, credito: 1.96, parcelado: 2.46 }, acima_30k: { debito: 0.82, credito: 1.84, parcelado: 2.34 } }
};
var NOME_FAIXA = { ate_8k: "até R$ 8 mil/mês", "8k_30k": "R$ 8 mil a R$ 30 mil/mês", acima_30k: "acima de R$ 30 mil/mês" };
var MODO = 'D1';
function parseNumero(str){if(!str)return 0;var l=String(str).replace(/[R$\s]/g,'').replace(/\./g,'').replace(',','.').replace('%','');var n=parseFloat(l);return isNaN(n)?0:n}
function getFaixa(t){if(t<=8000)return 'ate_8k';if(t<=30000)return '8k_30k';return 'acima_30k'}
function ev(nome,dados){try{if(typeof window.gtag==='function')window.gtag('event',nome,dados)}catch(e){}}
window.antereSimInicio=function(fat,taxa){var f=getFaixa(fat),c6=TABELA_C6[MODO][f];return {faixa:f,economia:Math.max(0,(fat*taxa/100)-(fat*c6.credito/100))}};
var fat=document.getElementById('sim-fat'),tx=document.getElementById('sim-taxa'),res=document.getElementById('sim-res'),info=document.getElementById('sim-info'),usou=false;
function atualiza(){var F=parseNumero(fat.value),T=parseNumero(tx.value),r=window.antereSimInicio(F,T);
 res.textContent=r.economia.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
 info.textContent='Estimativa com a tabela do C6 Pay, recebimento em D+1'+(F>0?', faixa '+NOME_FAIXA[r.faixa]:'')+'. Sujeito a análise.';
 if(!usou&&F>0&&T>0){usou=true;ev('simulacao_uso',{local:'inicio',faixa:r.faixa,modo:MODO,pagina:window.location.pathname})}}
if(fat&&tx){fat.addEventListener('input',atualiza);tx.addEventListener('input',atualiza)}
/* Prévia (13/12): fora do site oficial (ex.: endereço de prévia do Cloudflare), "Receber proposta" não abre o formulário real,
   para nenhum teste de navegação gravar lead. */
var OFICIAL=/^(www\.)?antere\.com\.br$/.test(window.location.hostname);
document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href*="/form/proposta"],a[href*="proposta.html"]'):null;if(!a)return;
 if(!OFICIAL){e.preventDefault();e.stopImmediatePropagation();alert('Prévia: o formulário de proposta fica desligado aqui. No site oficial, este botão abre o formulário.');return}
 ev('proposta_click',{local:a.getAttribute('data-local')||'link',pagina:window.location.pathname})},true);
})();
</script>
