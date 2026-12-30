export const getOpcoesStatusReclamacao = () => {
  return [
    { disabled: true, value: "Selecione", option: "Selecione" },
    {
      disabled: false,
      value: "AGUARDANDO_AVALIACAO",
      option: "Aguardando avaliação da CODAE",
    },
    {
      disabled: false,
      value: "AGUARDANDO_RESPOSTA_TERCEIRIZADA",
      option: "Aguardando resposta da terceirizada",
    },
    {
      disabled: false,
      value: "RESPONDIDO_TERCEIRIZADA",
      option: "Respondido pela terceirizada",
    },
    { disabled: false, value: "CODAE_ACEITOU", option: "CODAE aceitou" },
    { disabled: false, value: "CODAE_RECUSOU", option: "CODAE recusou" },
    { disabled: false, value: "CODAE_RESPONDEU", option: "CODAE respondeu" },
  ];
};

export const getTodosStatusReclamacao = () => {
  return [
    "AGUARDANDO_AVALIACAO",
    "AGUARDANDO_RESPOSTA_TERCEIRIZADA",
    "RESPONDIDO_TERCEIRIZADA",
    "AGUARDANDO_ANALISE_SENSORIAL",
    "ANALISE_SENSORIAL_RESPONDIDA",
    "AGUARDANDO_RESPOSTA_UE",
    "RESPONDIDO_UE",
    "AGUARDANDO_RESPOSTA_NUTRISUPERVISOR",
    "RESPONDIDO_NUTRISUPERVISOR",
    "CODAE_ACEITOU",
    "CODAE_RECUSOU",
    "CODAE_RESPONDEU",
  ];
};
