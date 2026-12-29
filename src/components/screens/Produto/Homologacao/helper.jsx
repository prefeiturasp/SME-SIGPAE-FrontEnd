export const formataInformacoesNutricionais = (produto) => {
  let informacoesFormatadas = [];
  produto.informacoes_nutricionais.forEach((informacao) => {
    if (
      informacoesFormatadas.length === 0 ||
      !informacoesFormatadas.find(
        (informacao_) =>
          informacao_.nome ===
          informacao.informacao_nutricional.tipo_nutricional.nome,
      )
    ) {
      informacoesFormatadas.push({
        nome: informacao.informacao_nutricional.tipo_nutricional.nome,
        valores: [
          {
            nome: informacao.informacao_nutricional.nome,
            quantidade_porcao: informacao.quantidade_porcao,
            valor_diario: informacao.valor_diario,
            medida: informacao.informacao_nutricional.medida,
          },
        ],
        active: false,
      });
    } else {
      let index = informacoesFormatadas.findIndex(
        (informacao_) =>
          informacao_.nome ===
          informacao.informacao_nutricional.tipo_nutricional.nome,
      );
      informacoesFormatadas[index].valores.push({
        nome: informacao.informacao_nutricional.nome,
        quantidade_porcao: informacao.quantidade_porcao,
        valor_diario: informacao.valor_diario,
        medida: informacao.informacao_nutricional.medida,
      });
    }
  });
  return informacoesFormatadas;
};

export const formataValoresBooleanos = (value) => {
  if (value) {
    return "SIM";
  } else {
    return "NÃO";
  }
};
