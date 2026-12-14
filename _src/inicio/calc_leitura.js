<script>
/* Leitura dos campos das calculadoras (QA de produção, 13/12/2026, BUG-01 a BUG-04), usada pela calculadora e pela mini simulação da inicial.
   Valores em R$: ponto é milhar e vírgula é centavo ("12.500", "12.500,50", "12500").
   Taxas em %: um separador (ponto ou vírgula) seguido de 1 ou 2 dígitos é decimal ("1.5", "1,5", "1,55"); com os dois, ponto é milhar e
   vírgula é decimal. Limites: taxa entre 0,1% e 30%; valor maior que zero e até R$ 10 milhões por mês. Fora disso, a mensagem diz o que
   está errado e nenhum resultado aparece. Os campos não aceitam letras nem sinal de menos. Nada é enviado. */
(function(){
var TAXA_MIN = 0.1, TAXA_MAX = 30, VALOR_MAX = 10000000;
var SO_NUMEROS = 'Use só números: letras e sinal de menos não valem aqui.';
function limpo(s, tirar){ return String(s == null ? '' : s).replace(tirar, ''); }
function lerValor(s){
  s = limpo(s, /R\$|\s/g);
  if (!s) return { vazio: true, ok: true, valor: 0 };
  if (/[^0-9.,]/.test(s)) return { ok: false, erro: SO_NUMEROS };
  if (!/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s) && !/^\d+(,\d{1,2})?$/.test(s)) return { ok: false, erro: 'Confira o número: ponto para milhar e vírgula para centavos (ex.: 12.500,00).' };
  var v = parseFloat(s.replace(/\./g, '').replace(',', '.'));
  if (!(v > 0)) return { ok: false, erro: 'Informe um valor maior que zero.' };
  if (v > VALOR_MAX) return { ok: false, erro: 'Valor acima de R$ 10 milhões por mês: confira o número.' };
  return { ok: true, valor: v };
}
function lerTaxa(s, zeroVale){
  s = limpo(s, /%|\s/g);
  if (!s) return { vazio: true, ok: true, valor: 0 };
  if (/[^0-9.,]/.test(s)) return { ok: false, erro: SO_NUMEROS };
  var v;
  if (s.indexOf('.') >= 0 && s.indexOf(',') >= 0) {
    if (!/^\d{1,3}(\.\d{3})*,\d{1,2}$/.test(s)) return { ok: false, erro: 'Confira a taxa: use vírgula ou ponto para as casas decimais (ex.: 1,5).' };
    v = parseFloat(s.replace(/\./g, '').replace(',', '.'));
  } else if (/^\d+([.,]\d{1,2})?$/.test(s)) v = parseFloat(s.replace(',', '.'));
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) v = parseFloat(s.replace(/\./g, ''));
  else return { ok: false, erro: 'Confira a taxa: use vírgula ou ponto para as casas decimais (ex.: 1,5).' };
  if (v === 0 && zeroVale) return { vazio: true, ok: true, valor: 0 };
  if (v < TAXA_MIN) return { ok: false, erro: 'A taxa precisa ser de pelo menos 0,1%.' };
  if (v > TAXA_MAX) return { ok: false, erro: 'A taxa precisa ser de no máximo 30%.' };
  return { ok: true, valor: v };
}
/* mensagem do campo: um <span class="erro-campo"> logo depois do input, criado na primeira vez.
   neutro=true (13/12, Rodrigo): só um aviso, sem borda vermelha nem aria-invalid, porque o valor que ficou é válido e entra na conta. */
function marca(input, erro, neutro){
  var id = 'e-' + input.id, el = document.getElementById(id);
  if (!el) { el = document.createElement('span'); el.className = 'erro-campo'; el.id = id; el.setAttribute('role', 'alert'); input.insertAdjacentElement('afterend', el); }
  el.textContent = erro || ''; el.className = 'erro-campo' + (erro && neutro ? ' aviso' : ''); el.setAttribute('role', erro && neutro ? 'status' : 'alert');
  if (erro && !neutro) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  if (erro) input.setAttribute('aria-describedby', id); else input.removeAttribute('aria-describedby');
}
/* tira letras, sinal de menos e outros caracteres na hora de digitar ou colar; avisa uma vez */
function filtra(input){
  var antes = input.value, depois = antes.replace(/[^0-9.,%R$\s]/g, '');
  if (depois !== antes) { input.value = depois; input.dataset.filtrado = '1'; } else delete input.dataset.filtrado;
}
document.addEventListener('input', function(e){ var t = e.target; if (t && t.matches && t.matches('input[data-leitura]')) filtra(t); }, true);
/* lê um campo: tipo 'valor' ou 'taxa' (data-leitura); data-zero-vale="1" aceita 0 como "sem tarifa" */
function le(input){
  var r = input.dataset.leitura === 'taxa' ? lerTaxa(input.value, input.dataset.zeroVale === '1') : lerValor(input.value);
  if (r.ok && input.dataset.filtrado === '1') r = { ok: true, valor: r.valor, vazio: r.vazio, aviso: SO_NUMEROS };
  if (r.ok) marca(input, r.aviso || '', true); else marca(input, r.erro);
  return r;
}
window.antereLeitura = { lerValor: lerValor, lerTaxa: lerTaxa, le: le, marca: marca, TAXA_MIN: TAXA_MIN, TAXA_MAX: TAXA_MAX, VALOR_MAX: VALOR_MAX };
})();
</script>
