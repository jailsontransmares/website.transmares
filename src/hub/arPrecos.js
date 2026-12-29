import { parseCrm2Money } from './crm2ProductCatalog.js';

// O Supabase devolve numeric como número; textos podem vir em formato brasileiro.
export function lerPreco(valor) {
  if (!/\d/.test(String(valor ?? ''))) return null;
  const numero = parseCrm2Money(valor);
  return Number.isFinite(numero) ? numero : null;
}

const formatar = numero => numero === null ? '' : numero.toFixed(2);

export function resumirPrecos(produto) {
  const comDesconto = lerPreco(produto.preco_com_desconto);
  const semDesconto = lerPreco(produto.preco_sem_desconto);
  const economia = comDesconto !== null && semDesconto !== null ? Math.max(semDesconto - comDesconto, 0) : null;

  return {
    preco_com_desconto: formatar(comDesconto),
    preco_sem_desconto: formatar(semDesconto),
    economia: formatar(economia)
  };
}
