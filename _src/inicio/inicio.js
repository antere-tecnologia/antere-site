<script>
/* Página inicial (SIT-05, linguagem "Operação", 13/12/2026).
   Mini simulação: a mesma tabela de /calculadora (TABELA_C6, getFaixa, recebimento D+1). O total vendido em cartão (débito + crédito
   à vista + parcelado) define só a faixa; a economia é calculada sobre o volume de crédito à vista, comparando a taxa atual com a taxa
   de crédito da faixa, na mesma base. Roda no navegador; nada é enviado.
   Medição (ponto 18): proposta_click (com o local) e simulacao_uso (só faixa e modo, uma vez por página). O clique no WhatsApp já vira
   whatsapp_click. Nenhum valor digitado sai do navegador. */
(function(){
/* Fonte: aba c6pay_taxas da planilha Leads Site (gid 1018233910), conferida em 29/12/2026 00h05 (cópia em testes/c6pay_taxas.json): igual linha a linha. Na D+1, as faixas
   "8 mil a 30 mil" e "acima de 30 mil" têm as mesmas taxas na própria tabela oficial (BUG-05 do QA de 13/12: não é linha faltando).
   adicional = "Adicional por parcela" da aba (29/12, Rodrigo): a conta ainda não o soma; com parcelado em D+1, a calculadora avisa que o custo real é maior. */
var TABELA_C6 = {
  D1: { ate_8k: { debito: 1.07, credito: 3.20, parcelado: 2.59, adicional: 0.99 }, "8k_30k": { debito: 0.82, credito: 2.95, parcelado: 2.14, adicional: 0.69 }, acima_30k: { debito: 0.82, credito: 2.95, parcelado: 2.14, adicional: 0.69 } },
  D31: { ate_8k: { debito: 1.07, credito: 2.09, parcelado: 2.59, adicional: 0 }, "8k_30k": { debito: 0.94, credito: 1.96, parcelado: 2.46, adicional: 0 }, acima_30k: { debito: 0.82, credito: 1.84, parcelado: 2.34, adicional: 0 } }
};
var NOME_FAIXA = { ate_8k: "até R$ 8 mil/mês", "8k_30k": "R$ 8 mil a R$ 30 mil/mês", acima_30k: "acima de R$ 30 mil/mês" };
var MODO = 'D1';
function getFaixa(t){if(t<=8000)return 'ate_8k';if(t<=30000)return '8k_30k';return 'acima_30k'}
function ev(nome,dados){try{if(typeof window.gtag==='function')window.gtag('event',nome,dados)}catch(e){}}
/* total: cartão no mês (define a faixa, como diz o rótulo; BUG-03 de 13/12); fat: crédito à vista (base, não pode passar do total);
   taxa: taxa atual no crédito à vista, em %. Leitura e limites dos campos: calc_leitura.js (window.antereLeitura). */
window.antereSimInicio=function(total,fat,taxa){var f=getFaixa(total),c6=TABELA_C6[MODO][f].credito;
 var d=Math.round((taxa-c6)*10000)/10000;return {faixa:f,estado:d>0?'economia':(d<0?'menor':'igual'),economia:Math.max(0,fat*(taxa-c6)/100)}};
var tot=document.getElementById('sim-total'),fat=document.getElementById('sim-fat'),tx=document.getElementById('sim-taxa'),res=document.getElementById('sim-res'),fx=document.getElementById('sim-faixa'),usou=false;
function mostra(cls,txt){res.className=cls;res.textContent=txt}
function atualiza(){var Lr=window.antereLeitura,rT=Lr.le(tot),rF=Lr.le(fat),rX=Lr.le(tx),T=rT.ok?rT.valor:0,F=rF.ok?rF.valor:0,X=rX.ok?rX.valor:0,erro=!(rT.ok&&rF.ok&&rX.ok);
 if(rT.ok&&rF.ok&&T>0&&F>T){Lr.marca(fat,'O crédito à vista não pode ser maior que o total em cartão.');erro=true}
 fx.textContent=T>0?NOME_FAIXA[getFaixa(T)]:'pelo total em cartão';
 if(erro){mostra('msg erro','Corrija os campos marcados para simular.');return}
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
