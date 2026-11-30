export const formataNome = (nome, maxWidth = 200) => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  context.font = "14px Arial";

  const textWidth = context.measureText(nome).width;
  if (textWidth <= maxWidth) {
    return nome;
  }

  let truncated = nome;
  while (
    context.measureText(truncated + "...").width > maxWidth &&
    truncated.length > 0
  ) {
    truncated = truncated.slice(0, -1);
  }

  return truncated + "...";
};

export const OPCOES_TIPO_PROGRAMA = [
  { label: "Alimentação Escolar", value: "ALIMENTACAO_ESCOLAR" },
  { label: "Leve Leite", value: "LEVE_LEITE" },
];

export const OPCOES_MODALIDADE = [
  { label: "Chamada Pública", value: "CHAMADA_PUBLICA" },
  { label: "Contratação Direta", value: "CONTRATACAO_DIRETA" },
  { label: "Não Informado", value: "NAO_INFORMADO" },
  { label: "Pregão Eletrônico", value: "PREGAO_ELETRONICO" },
];
