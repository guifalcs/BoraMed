/** Campos a gravar quando `oficial` muda; null mantém o deck como está. Deck oficial não tem dono (check no banco). */
export function mudancaOficial(pedido: boolean | undefined, atual: boolean, userId: string) {
  if (pedido === undefined || pedido === atual) return null
  return { oficial: pedido, user_id: pedido ? null : userId }
}
