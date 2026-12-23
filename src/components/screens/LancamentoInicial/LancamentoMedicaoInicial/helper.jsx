export const ehMedicaoDividida = (solicitacao) =>
  solicitacao?.eh_medicao_dividida === true;

export const parseDataApontamento = (data) => {
  if (!data) return null;
  const texto = String(data).trim();
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(texto)) return null;
  const [dia, mes, ano] = texto.split("/").map(Number);
  if (!ano || !mes || !dia) return null;
  return new Date(ano, mes - 1, dia);
};

export const nomeEmpresaMedicao = (solicitacao) =>
  solicitacao?.terceirizada_responsavel?.nome_fantasia || null;

export const rotuloComEmpresa = (rotulo, solicitacao) => {
  const nomeEmpresa = nomeEmpresaMedicao(solicitacao);
  if (!ehMedicaoDividida(solicitacao) || !nomeEmpresa) return rotulo;
  return `${rotulo} (${nomeEmpresa})`;
};

export const diaDentroDoPeriodoApontamento = (
  solicitacao,
  dia,
  mes = solicitacao?.mes,
  ano = solicitacao?.ano,
) => {
  if (!ehMedicaoDividida(solicitacao)) return true;

  const inicio = parseDataApontamento(solicitacao.data_inicio_apontamento);
  const fim = parseDataApontamento(solicitacao.data_fim_apontamento);
  if (!inicio || !fim || !dia || !mes || !ano) return true;

  const data = new Date(Number(ano), Number(mes) - 1, Number(dia));
  return data.getTime() >= inicio.getTime() && data.getTime() <= fim.getTime();
};

export const podeFinalizarMedicaoDividida = (
  solicitacao,
  hoje = new Date(),
) => {
  const fim = parseDataApontamento(solicitacao?.data_fim_apontamento);
  if (!fim) return true;
  fim.setHours(23, 59, 59, 999);
  return hoje.getTime() > fim.getTime();
};

export const filtrarPorPeriodoApontamento = (itens, solicitacao, mes, ano) => {
  if (!ehMedicaoDividida(solicitacao) || !Array.isArray(itens)) return itens;
  return itens.filter(
    (item) =>
      item?.dia === undefined ||
      item?.dia === null ||
      diaDentroDoPeriodoApontamento(solicitacao, item.dia, mes, ano),
  );
};

const compararPorInicioApontamento = (a, b) =>
  (parseDataApontamento(a.data_inicio_apontamento)?.getTime() || 0) -
  (parseDataApontamento(b.data_inicio_apontamento)?.getTime() || 0);

export const ordenarPorInicioApontamento = (solicitacoes = []) =>
  [...solicitacoes].sort(compararPorInicioApontamento);

export const avisoContratoMedicaoDividida = (solicitacao) => {
  const nomeEmpresa = nomeEmpresaMedicao(solicitacao);
  if (!ehMedicaoDividida(solicitacao) || !nomeEmpresa) return null;

  const numeroContrato = solicitacao.terceirizada_responsavel?.numero_contrato;
  const contrato = numeroContrato ? `Contrato ${numeroContrato}` : "Contrato";
  const prefixo = `${contrato} com a empresa ${nomeEmpresa}`;
  const inicio = parseDataApontamento(solicitacao.data_inicio_apontamento);
  const empresaAssumiu = inicio?.getDate() !== 1;

  return empresaAssumiu
    ? `${prefixo} foi iniciado dia ${solicitacao.data_inicio_apontamento}.`
    : `${prefixo} foi encerrado dia ${solicitacao.data_fim_apontamento}.`;
};

export const editalMedicaoDividida = (solicitacao) => {
  if (!ehMedicaoDividida(solicitacao)) return null;
  return solicitacao?.terceirizada_responsavel?.edital_uuid || null;
};

export const ehIMRDaMedicao = (solicitacao, ehIMRLote) => {
  if (!editalMedicaoDividida(solicitacao)) return ehIMRLote;
  return solicitacao.terceirizada_responsavel.eh_imr === true;
};

export const montarParametrosDetalhamentoLancamento = (
  location,
  recreioNasFeriasUuid,
) => {
  let mes = new Date(location.state.mesAnoSelecionado).getMonth() + 1;
  const ano = new Date(location.state.mesAnoSelecionado).getFullYear();
  const searchParams = new URLSearchParams();
  mes = String(mes).length === 1 ? "0" + String(mes) : String(mes);

  searchParams.set("mes", mes);
  searchParams.set("ano", String(ano));

  if (recreioNasFeriasUuid) {
    searchParams.set("recreio_nas_ferias", recreioNasFeriasUuid);
  }

  if (ehMedicaoDividida(location.state?.solicitacaoMedicaoInicial)) {
    searchParams.set(
      "solicitacao",
      location.state.solicitacaoMedicaoInicial.uuid,
    );
  }

  return searchParams;
};
