<script>
/* Página inicial (SIT-05, linguagem "Operação", 13/12/2026).
   Mini simulação: a mesma tabela de /calculadora (TABELA_C6, getFaixa, recebimento D+1). O total vendido em cartão (débito + crédito
   à vista + parcelado) define só a faixa; a economia é calculada sobre o volume de crédito à vista, comparando a taxa atual com a taxa
   de crédito da faixa, na mesma base. Roda no navegador; nada é enviado.
   Medição (ponto 18): proposta_click (com o local) e simulacao_uso (só faixa e modo, uma vez por página). O clique no WhatsApp já vira
   whatsapp_click. Nenhum valor digitado sai do navegador. */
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
/* total: cartão no mês (define a faixa); fat: crédito à vista (base); taxa: taxa atual no crédito à vista, em % */
window.antereSimInicio=function(total,fat,taxa){var f=getFaixa(Math.max(total,fat)),c6=TABELA_C6[MODO][f].credito;
 var d=Math.round((taxa-c6)*10000)/10000;return {faixa:f,estado:d>0?'economia':(d<0?'menor':'igual'),economia:Math.max(0,fat*(taxa-c6)/100)}};
var tot=document.getElementById('sim-total'),fat=document.getElementById('sim-fat'),tx=document.getElementById('sim-taxa'),res=document.getElementById('sim-res'),fx=document.getElementById('sim-faixa'),usou=false;
function mostra(cls,txt){res.className=cls;res.textContent=txt}
function atualiza(){var T=parseNumero(tot.value),F=parseNumero(fat.value),X=parseNumero(tx.value);
 fx.textContent=T>0?NOME_FAIXA[getFaixa(Math.max(T,F))]:'pelo total em cartão';
 if(!(T>0&&F>0&&X>0)){mostra('vazio','Preencha os campos para simular.');return}
 var r=window.antereSimInicio(T,F,X);
 if(r.estado==='economia')mostra('valor',r.economia.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0}));
 else if(r.estado==='menor')mostra('msg','Sua taxa atual já é menor neste cenário.');
 else mostra('msg','Neste cenário não há economia: sua taxa atual é igual à estimada.');
 if(!usou){usou=true;ev('simulacao_uso',{local:'inicio',faixa:r.faixa,modo:MODO,pagina:window.location.pathname})}}
if(tot&&fat&&tx){tot.addEventListener('input',atualiza);fat.addEventListener('input',atualiza);tx.addEventListener('input',atualiza)}
document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href*="/form/proposta"],a[href*="proposta.html"],a[data-destino="proposta"]'):null;if(!a)return;
 ev('proposta_click',{local:a.getAttribute('data-local')||'link',pagina:window.location.pathname})},true);
})();
</script>
