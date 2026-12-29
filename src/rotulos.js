// "nota de 20 de Ana"; numera só quando há outra igual.
export function rotuloDaNota(nota, notas, nomeDe) {
  const iguais = notas.filter((n) => n.valor === nota.valor && n.donoId === nota.donoId);
  const ordem = iguais.length > 1 ? ` (${iguais.findIndex((n) => n.id === nota.id) + 1}ª)` : '';
  return `nota de ${nota.valor} de ${nomeDe(nota.donoId)}${ordem}`;
}
