export const getDataMaisProxima = (solicitacao) => {
  let dataMaisProxima;
  if (solicitacao.inclusoes) {
    dataMaisProxima = solicitacao.inclusoes[0].data;
  } else if (solicitacao.dias_motivos_da_inclusao_cei) {
    dataMaisProxima = solicitacao.dias_motivos_da_inclusao_cei[0].data;
  } else if (solicitacao.dias_motivos_da_inclusao_cemei) {
    dataMaisProxima = solicitacao.dias_motivos_da_inclusao_cemei[0].data;
  } else {
    dataMaisProxima = solicitacao.data;
  }
  return dataMaisProxima;
};
