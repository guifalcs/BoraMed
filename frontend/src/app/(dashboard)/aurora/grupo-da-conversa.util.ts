export function grupoDaConversa(em: Date, agora: Date): string {
  const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((dia(agora) - dia(em)) / 86_400_000);
  if (dias <= 0) return 'Hoje';
  if (dias === 1) return 'Ontem';
  return dias <= 7 ? 'Últimos 7 dias' : 'Mais antigas';
}
