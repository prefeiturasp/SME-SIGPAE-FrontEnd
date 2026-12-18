import { format, isSameMonth } from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import HTTP_STATUS from "http-status-codes";
import { toastError } from "src/components/Shareable/Toast/dialogs";
import {
  deepCopy,
  ehDiaDezembroBloqueadoParaLancamento,
  ehEscolaTipoCEMEI,
  ehFimDeSemanaUTC,
  obterMesAnoReferenciaSolicitacao,
} from "src/helpers/utilities";
import { getListaDiasSobremesaDoce } from "src/services/medicaoInicial/diaSobremesaDoce.service";
import {
  getSolicitacoesAlteracoesAlimentacaoAutorizadasEscola,
  getSolicitacoesInclusoesAutorizadasEscola,
  getSolicitacoesInclusoesEtecAutorizadasEscola,
  getSolicitacoesKitLanchesAutorizadasEscola,
  getSolicitacoesSuspensoesAutorizadasEscola,
} from "src/services/medicaoInicial/periodoLancamentoMedicao.service";
import {
  inclusaoDeFimDeSemanaRestringeAlimentacoes,
  lancamentoEspecialCompativelComInclusao,
} from "src/components/screens/LancamentoInicial/PeriodoLancamentoMedicaoInicial/regrasInclusaoLancamentosEspeciais";

export const formatarPayloadPeriodoLancamentoCeiCemei = (
  values,
  tabelaAlimentacaoCEIRows,
  dadosIniciaisFiltered,
  diasDaSemanaSelecionada,
  ehEmeiDaCemeiLocation,
  ehSolicitacoesAlimentacaoLocation,
  ehProgramasEProjetosLocation,
  ehRecreioNasFerias,
  ehGrupoColaboradores,
  grupo,
) => {
  if (
    (ehEmeiDaCemeiLocation &&
      values["periodo_escolar"] &&
      values["periodo_escolar"].includes("Infantil")) ||
    (values["periodo_escolar"] &&
      values["periodo_escolar"].includes("Solicitações")) ||
    values["periodo_escolar"] === "ETEC" ||
    values["periodo_escolar"] === "Programas e Projetos" ||
    ehRecreioNasFerias
  ) {
    values["grupo"] = ehRecreioNasFerias ? grupo : values["periodo_escolar"];
    if (
      values["grupo"] &&
      values["grupo"].includes("Solicitações") &&
      values["grupo"] !== "Solicitações de Alimentação Extraordinárias"
    ) {
      values["grupo"] = "Solicitações de Alimentação";
    }
    delete values["periodo_escolar"];
  }
  const valuesAsArray = Object.entries(values);
  const arrayCategoriesValues = valuesAsArray.filter(([key]) =>
    key.includes("categoria"),
  );
  let valoresMedicao = [];

  dadosIniciaisFiltered.forEach(([keyDado]) => {
    if (
      arrayCategoriesValues.filter(([key]) => key.includes(keyDado)).length ===
      0
    ) {
      arrayCategoriesValues.push([keyDado, -1]);
    }
  });

  arrayCategoriesValues
    .filter(([key]) => !key.includes("observacoes"))
    .forEach((arr) => {
      const extrairNumeros = (texto) => texto?.match(/\d/g)?.join("");
      const keySplitted = arr[0].split("__");
      const categoria = keySplitted.pop();
      const idCategoria = extrairNumeros(categoria);
      if (!idCategoria) {
        return;
      }
      let dia = null;
      const nome_campo = keySplitted[0];

      if (
        ehEmeiDaCemeiLocation ||
        ehSolicitacoesAlimentacaoLocation ||
        ehProgramasEProjetosLocation ||
        ehGrupoColaboradores
      ) {
        const diaParte = keySplitted.find((parte) => parte.includes("dia_"));
        dia = extrairNumeros(diaParte);
        if (!dia) {
          return;
        }
        return valoresMedicao.push({
          dia: dia,
          valor: ["<p></p>\n", ""].includes(arr[1]) ? 0 : arr[1],
          nome_campo: nome_campo,
          categoria_medicao: idCategoria,
        });
      } else {
        const diaParte = keySplitted.find((parte) => parte.includes("dia_"));
        dia = extrairNumeros(diaParte);
        const faixaParte = keySplitted.find((parte) =>
          parte.includes("faixa_"),
        );
        const uuid_faixa_etaria = faixaParte?.replace("faixa_", "") || null;
        if (!dia) {
          return;
        }
        return valoresMedicao.push({
          dia: dia,
          valor: ["<p></p>\n", ""].includes(arr[1]) ? 0 : arr[1],
          nome_campo: nome_campo,
          categoria_medicao: idCategoria,
          faixa_etaria: uuid_faixa_etaria,
        });
      }
    });

  valoresMedicao = valoresMedicao.filter((valorMed) => {
    const diaExiste = diasDaSemanaSelecionada.some(
      (diaObj) => diaObj.dia === valorMed.dia,
    );
    return (
      !(valorMed.nome_campo === "observacoes" && valorMed.valor === 0) &&
      diaExiste
    );
  });

  Object.entries(values).forEach(([key]) => {
    return key.includes("categoria") && delete values[key];
  });

  if (ehRecreioNasFerias) {
    valoresMedicao = valoresMedicao
      .filter((item) => {
        return !(
          ["frequencia", "dietas_autorizadas"].includes(item.nome_campo) &&
          (item.faixa_etaria === null || item.faixa_etaria === "null")
        );
      })
      .map((item) => {
        if (item.nome_campo === "participantes") {
          // eslint-disable-next-line no-unused-vars
          const { faixa_etaria, ...resto } = item;
          return resto;
        }
        return item;
      });
  }

  return { ...values, valores_medicao: valoresMedicao };
};

export const formatarPayloadParaCorrecao = (payload) => {
  let payloadParaCorrecao = payload.valores_medicao.filter(
    (valor) =>
      ![
        "matriculados",
        "dietas_autorizadas",
        "numero_de_alunos",
        "participantes",
      ].includes(valor.nome_campo),
  );
  return payloadParaCorrecao;
};

export const deveExistirObservacao = (
  categoria,
  values,
  calendarioMesConsiderado,
) => {
  let diasNaoLetivos = [];
  const objDiasNaoLetivos = calendarioMesConsiderado.filter(
    (obj) => !obj.dia_letivo,
  );
  objDiasNaoLetivos.map((obj) => diasNaoLetivos.push(obj.dia));

  const valuesAsArray = Object.entries(values);
  const arrayCategoriesValuesDiasNaoletivos = valuesAsArray.filter(
    ([key, value]) =>
      key.includes("categoria") &&
      !key.includes("matriculados") &&
      !key.includes("dietas_autorizadas") &&
      !key.includes("frequencia") &&
      !key.includes("observacoes") &&
      !key.includes("participantes") &&
      !["Mês anterior", "Mês posterior", null].includes(value) &&
      diasNaoLetivos.some((dia) => key.includes(dia)),
  );
  let dias = [];
  arrayCategoriesValuesDiasNaoletivos.forEach((arr) => {
    const keySplitted = arr[0].split("__");
    const dia = keySplitted[1].match(/\d/g).join("");
    dias.push(dia);
  });

  return !dias.every(
    (dia) =>
      values[`observacoes__dia_${dia}__categoria_${categoria}`] !== undefined,
  );
};

export const ehUltimoDiaLetivoDoAno = (
  dia,
  calendarioMesConsiderado,
  mesConsiderado,
) => {
  if (mesConsiderado !== "dezembro") return false;
  const ultimoDia = calendarioMesConsiderado
    .filter((d_) => d_.dia_letivo)
    .sort((a, b) => a.dia - b.dia)[
    calendarioMesConsiderado.filter((d_) => d_.dia_letivo).length - 1
  ].dia;
  return Number(ultimoDia) === Number(dia);
};

const statusDeBloqueio = (location) => {
  return (
    location.state &&
    (location.state.status_periodo === "MEDICAO_APROVADA_PELA_DRE" ||
      location.state.status_periodo === "MEDICAO_APROVADA_PELA_CODAE" ||
      location.state.status_periodo === "MEDICAO_ENVIADA_PELA_UE")
  );
};

const statusDeCorrecao = (location) => {
  return (
    location.state &&
    [
      "MEDICAO_CORRECAO_SOLICITADA",
      "MEDICAO_CORRECAO_SOLICITADA_CODAE",
      "MEDICAO_CORRIGIDA_PELA_UE",
      "MEDICAO_CORRIGIDA_PARA_CODAE",
    ].includes(location.state.status_periodo)
  );
};

const definirPrefixoAlunosCei = (
  ehRecreioNasFerias,
  ehProgramasEProjetosLocation,
) => {
  if (ehRecreioNasFerias) {
    return "participantes";
  }
  if (ehProgramasEProjetosLocation) {
    return "numero_de_alunos";
  }
  return "matriculados";
};

const valorLogPresente = (valor) =>
  valor !== undefined && valor !== null && valor !== "";

const possuiLogAlimentacaoNoDia = (
  ehEmeiDaCemeiLocation,
  ehProgramasEProjetosLocation,
  prefixo,
  dia,
  categoriaAlimentacao,
  values,
) => {
  if (ehEmeiDaCemeiLocation || ehProgramasEProjetosLocation) {
    const chave = `${prefixo}__dia_${dia}__categoria_${categoriaAlimentacao?.id}`;
    return chave in values && valorLogPresente(values[chave]);
  }
  return Object.keys(values).some(
    (key) =>
      key.startsWith(`${prefixo}__faixa_`) &&
      key.includes(`__dia_${dia}__categoria_${categoriaAlimentacao?.id}`) &&
      valorLogPresente(values[key]),
  );
};

const desabilitarRecreioNoMesAtual = (
  ehRecreioNasFerias,
  mesAnoConsiderado,
  mesAnoDefault,
  dia,
  ehUltimoDiaLetivoDoAno,
  calendarioMesConsiderado,
  mesConsiderado,
) => {
  if (!ehRecreioNasFerias) {
    return null;
  }
  const mesmoMesEAno =
    mesAnoConsiderado.getFullYear() === mesAnoDefault.getFullYear() &&
    mesAnoConsiderado.getMonth() === mesAnoDefault.getMonth();

  if (
    mesmoMesEAno &&
    Number(dia) >= Number(format(mesAnoDefault, "dd")) &&
    !ehUltimoDiaLetivoDoAno(dia, calendarioMesConsiderado, mesConsiderado)
  ) {
    return true;
  }
  return null;
};

const desabilitarDietaSemLogAlimentacao = (
  nomeCategoria,
  rowName,
  dia,
  categoria,
  values,
  categoriasDeMedicao,
  ehRecreioNasFerias,
  ehProgramasEProjetosLocation,
  ehEmeiDaCemeiLocation,
  kitLanchesAutorizadas,
) => {
  if (!(nomeCategoria.includes("DIETA") && rowName !== "dietas_autorizadas")) {
    return null;
  }
  if (
    kitLanchesAutorizadas?.some(
      (kitLanche) => Number(kitLanche.dia) === Number(dia),
    )
  ) {
    return null;
  }
  const categoriaAlimentacao = categoriasDeMedicao.find(
    (cat) => cat.nome === "ALIMENTAÇÃO",
  );
  const prefixo = definirPrefixoAlunosCei(
    ehRecreioNasFerias,
    ehProgramasEProjetosLocation,
  );

  // Bloquear DIETA apenas se NÃO existe nenhum log de ALIMENTAÇÃO para esse dia
  // (independente da faixa etária). Logs de dieta chegam antes de alimentação.
  const temLogAlimentacaoNoDia = possuiLogAlimentacaoNoDia(
    ehEmeiDaCemeiLocation,
    ehProgramasEProjetosLocation,
    prefixo,
    dia,
    categoriaAlimentacao,
    values,
  );
  if (!temLogAlimentacaoNoDia) {
    return true;
  }
  return null;
};

const montarAlimentacoesDoDia = (permissoesLancamentosEspeciaisPorDia, dia) => {
  if (permissoesLancamentosEspeciaisPorDia) {
    return [
      ...new Set(
        permissoesLancamentosEspeciaisPorDia
          .filter((permissao) => permissao.dia === dia)
          .flatMap((permissao) => permissao.alimentacoes),
      ),
    ];
  }
  return [];
};

const desabilitarAlimentacaoRecreio = (
  dia,
  mesAnoConsiderado,
  inclusoesAutorizadas,
  feriadosNoMes,
  uuidFaixaEtaria,
  categoria,
  values,
  rowName,
  location,
  diasParaCorrecao,
  calendarioMesConsiderado,
) => {
  const dataAtual = new Date(
    mesAnoConsiderado.getFullYear(),
    mesAnoConsiderado.getMonth(),
    dia,
  );

  const temInclusaoAutorizada = inclusoesAutorizadas.some(
    (inclusao) => Number(inclusao.dia) === Number(dia),
  );

  const ehFeriado = feriadosNoMes.some(
    (feriado) => Number(feriado) === Number(dia),
  );

  const ehFinalDeSemanaOuFeriado = ehFimDeSemanaUTC(dataAtual) || ehFeriado;

  if (ehFinalDeSemanaOuFeriado) {
    return !temInclusaoAutorizada;
  }

  if (
    ["Mês anterior", "Mês posterior"].includes(
      values[
        `${rowName}__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
      ] || values[`${rowName}__dia_${dia}__categoria_${categoria}`],
    ) ||
    ["matriculados", "participantes"].includes(rowName)
  ) {
    return true;
  }

  const diaEncontrado = calendarioMesConsiderado.find(
    (item) => item.dia === dia,
  );
  if (!diaEncontrado) {
    return true;
  }

  if (statusDeCorrecao(location)) {
    return !ehDiaParaCorrigir(dia, categoria, diasParaCorrecao);
  }

  return false;
};

const desabilitarAlimentacaoComInclusao = (
  rowName,
  values,
  uuidFaixaEtaria,
  dia,
  categoria,
  inclusoesAutorizadas,
  location,
  diasParaCorrecao,
  ehRecreioNasFerias,
  mesAnoConsiderado,
  feriadosNoMes,
  calendarioMesConsiderado,
) => {
  const resultado = inclusoesAutorizadas.some(
    (inclusao) =>
      parseInt(dia) === parseInt(inclusao.dia) &&
      rowName === "frequencia" &&
      !["Mês anterior", "Mês posterior"].includes(
        values[
          `${rowName}__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
        ],
      ) &&
      parseInt(
        values[
          `matriculados__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
        ],
      ) > 0,
  );
  if (
    resultado &&
    values[
      `matriculados__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
    ]
  ) {
    if (statusDeCorrecao(location)) {
      return !ehDiaParaCorrigir(dia, categoria, diasParaCorrecao);
    }
    return false;
  }

  if (ehRecreioNasFerias) {
    return desabilitarAlimentacaoRecreio(
      dia,
      mesAnoConsiderado,
      inclusoesAutorizadas,
      feriadosNoMes,
      uuidFaixaEtaria,
      categoria,
      values,
      rowName,
      location,
      diasParaCorrecao,
      calendarioMesConsiderado,
    );
  }
  return null;
};

const desabilitarDietaComInclusao = (
  validacaoDiaLetivo,
  dia,
  inclusoesAutorizadas,
  rowName,
  values,
  uuidFaixaEtaria,
  categoria,
) => {
  const resultado =
    !validacaoDiaLetivo(dia) &&
    inclusoesAutorizadas.some(
      (inclusao) =>
        parseInt(dia) === parseInt(inclusao.dia) &&
        rowName === "frequencia" &&
        !["Mês anterior", "Mês posterior"].includes(
          values[
            `${rowName}__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
          ],
        ),
    );
  if (resultado) {
    return (
      !values[
        `dietas_autorizadas__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
      ] ||
      Number(
        values[
          `dietas_autorizadas__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
        ],
      ) === 0
    );
  }
  return null;
};

const desabilitarComInclusao = (
  ehEmeiDaCemeiLocation,
  ehProgramasEProjetosLocation,
  nomeCategoria,
  rowName,
  values,
  uuidFaixaEtaria,
  dia,
  categoria,
  inclusoesAutorizadas,
  location,
  diasParaCorrecao,
  ehRecreioNasFerias,
  mesAnoConsiderado,
  feriadosNoMes,
  calendarioMesConsiderado,
  validacaoDiaLetivo,
) => {
  if (ehEmeiDaCemeiLocation || ehProgramasEProjetosLocation) {
    return null;
  }
  if (nomeCategoria === "ALIMENTAÇÃO") {
    return desabilitarAlimentacaoComInclusao(
      rowName,
      values,
      uuidFaixaEtaria,
      dia,
      categoria,
      inclusoesAutorizadas,
      location,
      diasParaCorrecao,
      ehRecreioNasFerias,
      mesAnoConsiderado,
      feriadosNoMes,
      calendarioMesConsiderado,
    );
  }
  return desabilitarDietaComInclusao(
    validacaoDiaLetivo,
    dia,
    inclusoesAutorizadas,
    rowName,
    values,
    uuidFaixaEtaria,
    categoria,
  );
};

const valorDietasAutorizadasEhZero = (values, dia, categoria) => {
  return (
    Number(values[`dietas_autorizadas__dia_${dia}__categoria_${categoria}`]) ===
    0
  );
};

const desabilitarEspecialDietas = (
  resultado,
  location,
  dia,
  categoria,
  diasParaCorrecao,
  values,
) => {
  if (resultado) {
    if (statusDeCorrecao(location)) {
      return !ehDiaParaCorrigir(dia, categoria, diasParaCorrecao);
    }
    return valorDietasAutorizadasEhZero(values, dia, categoria);
  }
  return null;
};

const desabilitarEspecialAlimentacao = (
  resultado,
  location,
  dia,
  categoria,
  diasParaCorrecao,
  rowName,
  inclusoesAutorizadas,
  mesAnoConsiderado,
  feriadosNoMes,
  alimentacoesLancamentosEspeciais,
) => {
  if (resultado) {
    if (statusDeCorrecao(location)) {
      return !ehDiaParaCorrigir(dia, categoria, diasParaCorrecao);
    }
    return false;
  }
  if (
    inclusaoDeFimDeSemanaRestringeAlimentacoes(
      dia,
      mesAnoConsiderado,
      feriadosNoMes,
      inclusoesAutorizadas,
    ) &&
    !alimentacoesLancamentosEspeciais?.includes(rowName)
  ) {
    return true;
  }
  return null;
};

const desabilitarEspecialEhProgramas = (
  values,
  rowName,
  dia,
  categoria,
  inclusoesAutorizadas,
  ehProgramasEProjetosLocation,
  nomeCategoria,
  location,
  diasParaCorrecao,
  mesAnoConsiderado,
  feriadosNoMes,
  alimentacoesLancamentosEspeciais,
) => {
  if (
    ["Mês anterior", "Mês posterior"].includes(
      values[`${rowName}__dia_${dia}__categoria_${categoria}`],
    )
  )
    return true;
  const resultado = inclusoesAutorizadas.some(
    (inclusao) =>
      dia === String(inclusao.dia) &&
      (inclusao.alimentacoes
        .split(", ")
        .includes(
          rowName.includes("repeticao") ? rowName.split("_")[1] : rowName,
        ) ||
        rowName === "frequencia"),
  );

  if (!resultado && ehProgramasEProjetosLocation) return true;
  if (nomeCategoria !== "ALIMENTAÇÃO") {
    return desabilitarEspecialDietas(
      resultado,
      location,
      dia,
      categoria,
      diasParaCorrecao,
      values,
    );
  }
  return desabilitarEspecialAlimentacao(
    resultado,
    location,
    dia,
    categoria,
    diasParaCorrecao,
    rowName,
    inclusoesAutorizadas,
    mesAnoConsiderado,
    feriadosNoMes,
    alimentacoesLancamentosEspeciais,
  );
};

const ehCampoDeCorrecao = (
  dia,
  categoria,
  diasParaCorrecao,
  values,
  rowName,
  location,
) =>
  ehDiaParaCorrigir(dia, categoria, diasParaCorrecao) &&
  !["Mês anterior", "Mês posterior"].includes(
    values[`${rowName}__dia_${dia}__categoria_${categoria}`],
  ) &&
  location.state &&
  [
    "MEDICAO_CORRECAO_SOLICITADA",
    "MEDICAO_CORRECAO_SOLICITADA_CODAE",
    "MEDICAO_CORRIGIDA_PELA_UE",
    "MEDICAO_CORRIGIDA_PARA_CODAE",
  ].includes(location.state.status_periodo) &&
  ![
    "matriculados",
    "numero_de_alunos",
    "dietas_autorizadas",
    "participantes",
  ].includes(rowName);

const desabilitarCorrecaoCemei = (
  location,
  nomeCategoria,
  rowName,
  uuidFaixaEtaria,
  values,
  dia,
  categoria,
) => {
  if (location.state && ehEscolaTipoCEMEI({ nome: location.state.escola })) {
    if (
      ["INTEGRAL", "PARCIAL"].includes(location.state.periodo) &&
      rowName === "frequencia" &&
      ((nomeCategoria === "ALIMENTAÇÃO" &&
        !values[
          `matriculados__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
        ]) ||
        (nomeCategoria.includes("DIETA") &&
          !values[
            `dietas_autorizadas__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
          ]))
    ) {
      return true;
    }
  }
  return null;
};

const desabilitarCampoDeCorrecao = (
  dia,
  categoria,
  diasParaCorrecao,
  values,
  rowName,
  location,
  nomeCategoria,
  uuidFaixaEtaria,
  alimentacoesLancamentosEspeciais,
  alimentacoesLancamentosEspeciaisDia,
) => {
  if (
    !ehCampoDeCorrecao(
      dia,
      categoria,
      diasParaCorrecao,
      values,
      rowName,
      location,
    )
  ) {
    return null;
  }
  const desabilitadoCemei = desabilitarCorrecaoCemei(
    location,
    nomeCategoria,
    rowName,
    uuidFaixaEtaria,
    values,
    dia,
    categoria,
  );
  if (desabilitadoCemei !== null) {
    return desabilitadoCemei;
  }
  if (
    alimentacoesLancamentosEspeciais?.includes(rowName) &&
    !alimentacoesLancamentosEspeciaisDia?.includes(rowName)
  ) {
    return true;
  }
  return false;
};

const desabilitarPorStatus = (
  location,
  dia,
  categoria,
  diasParaCorrecao,
  rowName,
) => {
  if (
    statusDeBloqueio(location) ||
    ([
      "MEDICAO_CORRECAO_SOLICITADA",
      "MEDICAO_CORRECAO_SOLICITADA_CODAE",
      "MEDICAO_CORRIGIDA_PELA_UE",
      "MEDICAO_CORRIGIDA_PARA_CODAE",
    ].includes(location.state.status_periodo) &&
      !ehDiaParaCorrigir(dia, categoria, diasParaCorrecao)) ||
    [
      "matriculados",
      "numero_de_alunos",
      "dietas_autorizadas",
      "participantes",
    ].includes(rowName)
  ) {
    return true;
  }
  return null;
};

const desabilitarLancamentoEspecialCei = (
  nomeCategoria,
  permissoesLancamentosEspeciaisPorDia,
  alimentacoesLancamentosEspeciais,
  rowName,
  inclusoesAutorizadas,
  dia,
  mesAnoConsiderado,
  feriadosNoMes,
  validacaoDiaLetivo,
  alimentacoesLancamentosEspeciaisDia,
  values,
  categoria,
) => {
  if (
    !(
      nomeCategoria === "ALIMENTAÇÃO" &&
      permissoesLancamentosEspeciaisPorDia &&
      alimentacoesLancamentosEspeciais.includes(rowName)
    )
  ) {
    return null;
  }
  const temInclusaoNoDia = (inclusoesAutorizadas || []).some(
    (inc) => Number(inc.dia) === Number(dia),
  );
  const restringePorInclusaoDeFimDeSemana =
    inclusaoDeFimDeSemanaRestringeAlimentacoes(
      dia,
      mesAnoConsiderado,
      feriadosNoMes,
      inclusoesAutorizadas,
    );
  const especialCompativelComInclusao = lancamentoEspecialCompativelComInclusao(
    rowName,
    inclusoesAutorizadas,
    dia,
  );
  const diaLetivoLiberaEspecial =
    validacaoDiaLetivo(dia) &&
    (!restringePorInclusaoDeFimDeSemana || especialCompativelComInclusao);
  const inclusaoLiberaEspecial =
    !validacaoDiaLetivo(dia) &&
    temInclusaoNoDia &&
    especialCompativelComInclusao;

  if (
    alimentacoesLancamentosEspeciaisDia.includes(rowName) &&
    (diaLetivoLiberaEspecial || inclusaoLiberaEspecial) &&
    !["Mês anterior", "Mês posterior"].includes(
      values[`${rowName}__dia_${dia}__categoria_${categoria}`],
    )
  ) {
    return false;
  }
  return true;
};

const desabilitarSolicitacoesCei = (
  nomeCategoria,
  kitLanchesAutorizadas,
  dia,
  rowName,
  alteracoesAlimentacaoAutorizadas,
  mesConsiderado,
  ehMesAtual,
  mesAnoDefault,
  values,
  categoria,
) => {
  if (!nomeCategoria.includes("SOLICITAÇÕES")) {
    return null;
  }
  if (
    (!kitLanchesAutorizadas?.some((kitLanche) => kitLanche.dia === dia) &&
      rowName === "kit_lanche") ||
    (!alteracoesAlimentacaoAutorizadas?.some(
      (lancheEmergencial) => lancheEmergencial.dia === dia,
    ) &&
      rowName === "lanche_emergencial") ||
    (ehMesAtual && Number(dia) >= format(mesAnoDefault, "dd")) ||
    ["Mês anterior", "Mês posterior"].includes(
      values[`${rowName}__dia_${dia}__categoria_${categoria}`],
    )
  ) {
    return true;
  }
  return false;
};

const desabilitarEmeiOuSolicitacoes = (
  nomeCategoria,
  rowName,
  prefixo,
  values,
  dia,
  categoria,
  mesConsiderado,
  ehMesAtual,
  mesAnoDefault,
  ehUltimoDiaLetivoDoAno,
  calendarioMesConsiderado,
  validacaoDiaLetivo,
) => {
  if (
    ["Mês anterior", "Mês posterior"].includes(
      values[`${rowName}__dia_${dia}__categoria_${categoria}`],
    ) ||
    (ehMesAtual &&
      Number(dia) >= format(mesAnoDefault, "dd") &&
      !ehUltimoDiaLetivoDoAno(dia, calendarioMesConsiderado, mesConsiderado)) ||
    !validacaoDiaLetivo(dia)
  ) {
    return true;
  }
  if (
    (nomeCategoria === "ALIMENTAÇÃO" &&
      (rowName === prefixo ||
        !values[`${prefixo}__dia_${dia}__categoria_${categoria}`])) ||
    (nomeCategoria.includes("DIETA") &&
      (rowName === "dietas_autorizadas" ||
        !values[`dietas_autorizadas__dia_${dia}__categoria_${categoria}`])) ||
    Number(values[`dietas_autorizadas__dia_${dia}__categoria_${categoria}`]) ===
      0 ||
    // Bloquear se valor é nulo/vazio (sem alunos) ou zero em categoria não-DIETA
    // '0' (string) em DIETA significa que todos os alunos têm dieta especial → habilitar
    (Number(values[`${prefixo}__dia_${dia}__categoria_${categoria}`]) === 0 &&
      (values[`${prefixo}__dia_${dia}__categoria_${categoria}`] !== "0" ||
        !nomeCategoria.includes("DIETA")))
  ) {
    return true;
  }
  if (rowName === "frequencia") {
    return false;
  }
};

const desabilitarProgramasAlimentacaoCei = (
  rowName,
  validacaoSemana,
  dia,
  dadosValoresInclusoesAutorizadasState,
) => {
  if (rowName === "numero_de_alunos") {
    return true;
  }
  if (validacaoSemana(dia)) {
    return true;
  }
  if (
    !Object.keys(dadosValoresInclusoesAutorizadasState).some((key) =>
      key.includes(`__dia_${dia}`),
    )
  ) {
    return true;
  }
  return false;
};

const desabilitarProgramasDietasCei = (
  rowName,
  validacaoSemana,
  dia,
  dadosValoresInclusoesAutorizadasState,
  values,
  categoria,
) => {
  if (rowName === "dietas_autorizadas") {
    return true;
  }
  if (validacaoSemana(dia)) {
    return true;
  }
  if (
    !Object.keys(dadosValoresInclusoesAutorizadasState).some((key) =>
      key.includes(`__dia_${dia}`),
    )
  ) {
    return true;
  }
  if (
    values[`dietas_autorizadas__dia_${dia}__categoria_${categoria}`] === null ||
    !values[`dietas_autorizadas__dia_${dia}__categoria_${categoria}`]
  ) {
    return true;
  }
  return false;
};

const desabilitarProgramasPadrao = (
  nomeCategoria,
  rowName,
  validacaoSemana,
  dia,
  dadosValoresInclusoesAutorizadasState,
  values,
  categoria,
) => {
  if (nomeCategoria === "ALIMENTAÇÃO") {
    return desabilitarProgramasAlimentacaoCei(
      rowName,
      validacaoSemana,
      dia,
      dadosValoresInclusoesAutorizadasState,
    );
  }
  return desabilitarProgramasDietasCei(
    rowName,
    validacaoSemana,
    dia,
    dadosValoresInclusoesAutorizadasState,
    values,
    categoria,
  );
};

const ehCampoParaBloqueioPadrao = (
  nomeCategoria,
  rowName,
  values,
  uuidFaixaEtaria,
  dia,
  categoria,
  valorAlunosParaBloqueio,
) =>
  (nomeCategoria === "ALIMENTAÇÃO" &&
    (rowName === "matriculados" ||
      !values[
        `matriculados__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
      ])) ||
  (nomeCategoria.includes("DIETA") &&
    (rowName === "dietas_autorizadas" ||
      !values[
        `dietas_autorizadas__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
      ])) ||
  Number(
    values[
      `dietas_autorizadas__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
    ],
  ) === 0 ||
  // Bloquear se valor é nulo/vazio (sem alunos) ou zero em categoria não-DIETA
  // '0' (string) em DIETA significa que todos os alunos têm dieta especial → habilitar
  // No Recreio, o log de alunos fica em participantes__faixa_null da categoria ALIMENTAÇÃO
  (Number(valorAlunosParaBloqueio) === 0 &&
    (valorAlunosParaBloqueio !== "0" || !nomeCategoria.includes("DIETA")));

const desabilitarPadraoCei = (
  ehRecreioNasFerias,
  nomeCategoria,
  categoriasDeMedicao,
  values,
  uuidFaixaEtaria,
  dia,
  categoria,
  mesConsiderado,
  ehMesAtual,
  mesAnoDefault,
  ehUltimoDiaLetivoDoAno,
  calendarioMesConsiderado,
  validacaoDiaLetivo,
  rowName,
) => {
  const idCategoriaAlimentacao = categoriasDeMedicao?.find(
    (cat) => cat.nome === "ALIMENTAÇÃO",
  )?.id;
  const valorAlunosParaBloqueio =
    ehRecreioNasFerias && nomeCategoria.includes("DIETA")
      ? values[
          `participantes__faixa_null__dia_${dia}__categoria_${idCategoriaAlimentacao}`
        ]
      : values[
          `matriculados__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
        ];

  if (
    ["Mês anterior", "Mês posterior"].includes(
      values[
        `${rowName}__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
      ],
    ) ||
    (!ehRecreioNasFerias &&
      ehMesAtual &&
      Number(dia) >= format(mesAnoDefault, "dd") &&
      !ehUltimoDiaLetivoDoAno(dia, calendarioMesConsiderado, mesConsiderado)) ||
    !validacaoDiaLetivo(dia)
  ) {
    return true;
  }
  if (
    ehCampoParaBloqueioPadrao(
      nomeCategoria,
      rowName,
      values,
      uuidFaixaEtaria,
      dia,
      categoria,
      valorAlunosParaBloqueio,
    )
  ) {
    return true;
  }
  if (rowName === "frequencia") {
    return false;
  }
};

const desabilitarCampoPadrao = (
  ehRecreioNasFerias,
  location,
  ehSolicitacoesAlimentacaoLocation,
  values,
  rowName,
  dia,
  categoria,
  mesConsiderado,
  ehMesAtual,
  mesAnoDefault,
  ehUltimoDiaLetivoDoAno,
  calendarioMesConsiderado,
  validacaoDiaLetivo,
  nomeCategoria,
  ehProgramasEProjetosLocation,
  validacaoSemana,
  dadosValoresInclusoesAutorizadasState,
  categoriasDeMedicao,
  uuidFaixaEtaria,
) => {
  const prefixo = ehRecreioNasFerias ? "participantes" : "matriculados";
  if (
    (location && location.state && location.state.ehEmeiDaCemei) ||
    ehSolicitacoesAlimentacaoLocation
  ) {
    return desabilitarEmeiOuSolicitacoes(
      nomeCategoria,
      rowName,
      prefixo,
      values,
      dia,
      categoria,
      mesConsiderado,
      ehMesAtual,
      mesAnoDefault,
      ehUltimoDiaLetivoDoAno,
      calendarioMesConsiderado,
      validacaoDiaLetivo,
    );
  }
  if (ehProgramasEProjetosLocation) {
    return desabilitarProgramasPadrao(
      nomeCategoria,
      rowName,
      validacaoSemana,
      dia,
      dadosValoresInclusoesAutorizadasState,
      values,
      categoria,
    );
  }
  return desabilitarPadraoCei(
    ehRecreioNasFerias,
    nomeCategoria,
    categoriasDeMedicao,
    values,
    uuidFaixaEtaria,
    dia,
    categoria,
    mesConsiderado,
    ehMesAtual,
    mesAnoDefault,
    ehUltimoDiaLetivoDoAno,
    calendarioMesConsiderado,
    validacaoDiaLetivo,
    rowName,
  );
};

export const existeKitLanchePasseioNoDia = (kitLanchesAutorizadas, dia) =>
  Boolean(
    kitLanchesAutorizadas?.some(
      (kitLanche) => Number(kitLanche.dia) === Number(dia),
    ),
  );

const ehLiberadoPorKitLanchePasseio = ({
  rowName,
  nomeCategoria,
  values,
  uuidFaixaEtaria,
  dia,
  categoria,
  kitLanchesAutorizadas,
  inclusoesAutorizadas,
  ehEmeiDaCemeiLocation,
  ehSolicitacoesAlimentacaoLocation,
  ehProgramasEProjetosLocation,
}) => {
  const temKitLanchePasseioNoDia = existeKitLanchePasseioNoDia(
    kitLanchesAutorizadas,
    dia,
  );
  const temInclusaoAlimentacaoNoDia = inclusoesAutorizadas?.some(
    (inclusao) => Number(inclusao.dia) === Number(dia),
  );
  const dietaAutorizadaParaFaixa =
    nomeCategoria.includes("DIETA") &&
    Number(
      values[
        `dietas_autorizadas__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
      ],
    ) > 0;

  return (
    rowName === "frequencia" &&
    (nomeCategoria === "ALIMENTAÇÃO" || dietaAutorizadaParaFaixa) &&
    temKitLanchePasseioNoDia &&
    !temInclusaoAlimentacaoNoDia &&
    !ehEmeiDaCemeiLocation &&
    !ehSolicitacoesAlimentacaoLocation &&
    !ehProgramasEProjetosLocation
  );
};

export const desabilitarField = (
  dia,
  rowName,
  categoria,
  nomeCategoria,
  values,
  mesAnoConsiderado,
  mesAnoDefault,
  inclusoesAutorizadas,
  validacaoDiaLetivo,
  validacaoSemana,
  location,
  valoresPeriodosLancamentos,
  feriadosNoMes,
  uuidFaixaEtaria,
  diasParaCorrecao,
  ehEmeiDaCemeiLocation,
  ehSolicitacoesAlimentacaoLocation,
  permissoesLancamentosEspeciaisPorDia,
  alimentacoesLancamentosEspeciais,
  ehProgramasEProjetosLocation,
  dadosValoresInclusoesAutorizadasState,
  kitLanchesAutorizadas,
  alteracoesAlimentacaoAutorizadas,
  ehUltimoDiaLetivoDoAno,
  calendarioMesConsiderado,
  ehRecreioNasFerias,
  categoriasDeMedicao,
  ehFaixaMenorDeUmAno = false,
) => {
  const mesAnoReferencia = obterMesAnoReferenciaSolicitacao(
    location?.state?.solicitacaoMedicaoInicial,
    mesAnoConsiderado,
  );

  if (
    !ehRecreioNasFerias &&
    ehDiaDezembroBloqueadoParaLancamento(mesAnoReferencia, mesAnoDefault, dia)
  ) {
    return true;
  }

  const mesConsiderado = format(mesAnoConsiderado, "LLLL", {
    locale: ptBR,
  }).toString();
  const ehMesAtual = isSameMonth(mesAnoConsiderado, mesAnoDefault);
  const valorAtual =
    values[`${rowName}__dia_${dia}__categoria_${categoria}`] ??
    values[
      `${rowName}__faixa_${uuidFaixaEtaria}__dia_${dia}__categoria_${categoria}`
    ];

  if (["Mês anterior", "Mês posterior"].includes(valorAtual)) {
    return true;
  }

  const desabilitadoRecreioMes = desabilitarRecreioNoMesAtual(
    ehRecreioNasFerias,
    mesAnoConsiderado,
    mesAnoDefault,
    dia,
    ehUltimoDiaLetivoDoAno,
    calendarioMesConsiderado,
    mesConsiderado,
  );
  if (desabilitadoRecreioMes !== null) {
    return desabilitadoRecreioMes;
  }

  const desabilitadoDietaSemLog = desabilitarDietaSemLogAlimentacao(
    nomeCategoria,
    rowName,
    dia,
    categoria,
    values,
    categoriasDeMedicao,
    ehRecreioNasFerias,
    ehProgramasEProjetosLocation,
    ehEmeiDaCemeiLocation,
    kitLanchesAutorizadas,
  );
  if (desabilitadoDietaSemLog !== null) {
    return desabilitadoDietaSemLog;
  }

  if (statusDeBloqueio(location)) {
    return true;
  }

  let alimentacoesLancamentosEspeciaisDia = [];
  let desabilitadoInclusao = null;
  if (!ehEmeiDaCemeiLocation && !ehProgramasEProjetosLocation) {
    desabilitadoInclusao = desabilitarComInclusao(
      ehEmeiDaCemeiLocation,
      ehProgramasEProjetosLocation,
      nomeCategoria,
      rowName,
      values,
      uuidFaixaEtaria,
      dia,
      categoria,
      inclusoesAutorizadas,
      location,
      diasParaCorrecao,
      ehRecreioNasFerias,
      mesAnoConsiderado,
      feriadosNoMes,
      calendarioMesConsiderado,
      validacaoDiaLetivo,
    );
  } else {
    alimentacoesLancamentosEspeciaisDia = montarAlimentacoesDoDia(
      permissoesLancamentosEspeciaisPorDia,
      dia,
    );
    desabilitadoInclusao = desabilitarEspecialEhProgramas(
      values,
      rowName,
      dia,
      categoria,
      inclusoesAutorizadas,
      ehProgramasEProjetosLocation,
      nomeCategoria,
      location,
      diasParaCorrecao,
      mesAnoConsiderado,
      feriadosNoMes,
      alimentacoesLancamentosEspeciais,
    );
  }
  if (desabilitadoInclusao !== null) {
    return desabilitadoInclusao;
  }

  const desabilitadoCorrecao = desabilitarCampoDeCorrecao(
    dia,
    categoria,
    diasParaCorrecao,
    values,
    rowName,
    location,
    nomeCategoria,
    uuidFaixaEtaria,
    alimentacoesLancamentosEspeciais,
    alimentacoesLancamentosEspeciaisDia,
  );
  if (desabilitadoCorrecao !== null) {
    return desabilitadoCorrecao;
  }

  const desabilitadoStatus = desabilitarPorStatus(
    location,
    dia,
    categoria,
    diasParaCorrecao,
    rowName,
  );
  if (desabilitadoStatus !== null) {
    return desabilitadoStatus;
  }

  if (
    ehLiberadoPorKitLanchePasseio({
      rowName,
      nomeCategoria,
      values,
      uuidFaixaEtaria,
      dia,
      categoria,
      kitLanchesAutorizadas,
      inclusoesAutorizadas,
      ehEmeiDaCemeiLocation,
      ehSolicitacoesAlimentacaoLocation,
      ehProgramasEProjetosLocation,
    })
  ) {
    return ehFaixaMenorDeUmAno;
  }

  const desabilitadoEspecial = desabilitarLancamentoEspecialCei(
    nomeCategoria,
    permissoesLancamentosEspeciaisPorDia,
    alimentacoesLancamentosEspeciais,
    rowName,
    inclusoesAutorizadas,
    dia,
    mesAnoConsiderado,
    feriadosNoMes,
    validacaoDiaLetivo,
    alimentacoesLancamentosEspeciaisDia,
    values,
    categoria,
  );
  if (desabilitadoEspecial !== null) {
    return desabilitadoEspecial;
  }

  const desabilitadoSolicitacoes = desabilitarSolicitacoesCei(
    nomeCategoria,
    kitLanchesAutorizadas,
    dia,
    rowName,
    alteracoesAlimentacaoAutorizadas,
    mesConsiderado,
    ehMesAtual,
    mesAnoDefault,
    values,
    categoria,
  );
  if (desabilitadoSolicitacoes !== null) {
    return desabilitadoSolicitacoes;
  }

  return desabilitarCampoPadrao(
    ehRecreioNasFerias,
    location,
    ehSolicitacoesAlimentacaoLocation,
    values,
    rowName,
    dia,
    categoria,
    mesConsiderado,
    ehMesAtual,
    mesAnoDefault,
    ehUltimoDiaLetivoDoAno,
    calendarioMesConsiderado,
    validacaoDiaLetivo,
    nomeCategoria,
    ehProgramasEProjetosLocation,
    validacaoSemana,
    dadosValoresInclusoesAutorizadasState,
    categoriasDeMedicao,
    uuidFaixaEtaria,
  );
};

export const getSolicitacoesInclusaoAutorizadasAsync = async (
  escolaUuuid,
  mes,
  ano,
  periodos_escolares,
  location = null,
) => {
  const params = {};
  params["escola_uuid"] = escolaUuuid;
  params["tipo_solicitacao"] = "Inclusão de";
  params["mes"] = mes;
  params["ano"] = ano;
  params["periodos_escolares"] = periodos_escolares;
  if (
    location &&
    location.state.grupo &&
    location.state.grupo.includes("Programas e Projetos")
  ) {
    params["tipo_doc"] = "INC_ALIMENTA_CONTINUA";
  } else {
    params["excluir_inclusoes_continuas"] = true;
  }
  const responseInclusoesAutorizadas =
    await getSolicitacoesInclusoesAutorizadasEscola(params);
  if (responseInclusoesAutorizadas.status === HTTP_STATUS.OK) {
    return responseInclusoesAutorizadas.data.results;
  } else {
    toastError("Erro ao carregar Inclusões Autorizadas");
    return [];
  }
};

export const getSolicitacoesInclusoesEtecAutorizadasAsync = async (
  escolaUuuid,
  mes,
  ano,
) => {
  const params = {};
  params["escola_uuid"] = escolaUuuid;
  params["tipo_solicitacao"] = "Inclusão de";
  params["mes"] = mes;
  params["ano"] = ano;
  const responseInclusoesAutorizadas =
    await getSolicitacoesInclusoesEtecAutorizadasEscola(params);
  if (responseInclusoesAutorizadas.status === HTTP_STATUS.OK) {
    return responseInclusoesAutorizadas.data.results;
  } else {
    toastError("Erro ao carregar Inclusões ETEC Autorizadas");
    return [];
  }
};

export const getSolicitacoesSuspensoesAutorizadasAsync = async (
  escolaUuuid,
  mes,
  ano,
  nome_periodo_escolar,
) => {
  const params = {};
  params["escola_uuid"] = escolaUuuid;
  params["tipo_solicitacao"] = "Suspensão";
  params["mes"] = mes;
  params["ano"] = ano;
  params["nome_periodo_escolar"] = nome_periodo_escolar;
  const responseSuspensoesAutorizadas =
    await getSolicitacoesSuspensoesAutorizadasEscola(params);
  if (responseSuspensoesAutorizadas.status === HTTP_STATUS.OK) {
    return responseSuspensoesAutorizadas.data.results;
  } else {
    toastError("Erro ao carregar Suspensões Autorizadas");
    return [];
  }
};

export const getSolicitacoesAlteracoesAlimentacaoAutorizadasAsync = async (
  escolaUuuid,
  mes,
  ano,
  nomePeriodoEscolar,
  ehLancheEmergencial = false,
  recreioNasFerias = undefined,
) => {
  const params = {};
  params["escola_uuid"] = escolaUuuid;
  params["tipo_solicitacao"] = "Alteração";
  params["mes"] = mes;
  params["ano"] = ano;
  params["eh_lanche_emergencial"] = ehLancheEmergencial;
  params["recreio_nas_ferias"] = recreioNasFerias;
  if (nomePeriodoEscolar) {
    params["nome_periodo_escolar"] = nomePeriodoEscolar;
  }
  const responseAlteracoesAlimentacaoAutorizadas =
    await getSolicitacoesAlteracoesAlimentacaoAutorizadasEscola(params);
  if (responseAlteracoesAlimentacaoAutorizadas.status === HTTP_STATUS.OK) {
    return responseAlteracoesAlimentacaoAutorizadas.data.results;
  } else {
    toastError("Erro ao carregar Alterações de Alimentação Autorizadas");
    return [];
  }
};

export const getSolicitacoesKitLanchesAutorizadasAsync = async (
  escolaUuuid,
  mes,
  ano,
  recreioNasFerias = undefined,
  ehCei = false,
) => {
  const params = {};
  params["escola_uuid"] = escolaUuuid;
  params["tipo_solicitacao"] = "Kit Lanche";
  params["mes"] = mes;
  params["ano"] = ano;
  params["recreio_nas_ferias"] = recreioNasFerias;
  if (ehCei) {
    params["eh_cei"] = true;
  }
  const responseKitLanchesAutorizadas =
    await getSolicitacoesKitLanchesAutorizadasEscola(params);
  if (!responseKitLanchesAutorizadas) {
    return [];
  }
  if (responseKitLanchesAutorizadas.status === HTTP_STATUS.OK) {
    return responseKitLanchesAutorizadas.data.results;
  } else {
    toastError("Erro ao carregar Kit Lanches CEMEI Autorizadas");
    return [];
  }
};

export const formatarLinhasTabelaAlimentacaoCEI = (
  response_log_matriculados_por_faixa_etaria_dia,
  periodoGrupo,
  faixasEtarias = null,
  inclusoesAutorizadas = null,
  valores_medicao = null,
  ehRecreioNasFerias = false,
  somenteFaixasComLogParcial = false,
) => {
  let faixas_etarias_alimentacao = [];
  let faixas_etarias_objs_alimentacao = [];
  let linhasTabelaAlimentacaoCEI = [];

  const formataFaixasPeriodoManhaTarde = () => {
    if (["MANHA", "TARDE"].includes(periodoGrupo)) {
      faixas_etarias_alimentacao = faixas_etarias_alimentacao.filter(
        (faixa) => faixa === "04 anos a 06 anos",
      );
    }
  };

  const getFaixasEtarias = () => {
    if (!inclusoesAutorizadas || inclusoesAutorizadas.length === 0) return [];
    const faixasEtariasSet = new Set();

    for (const inclusao of inclusoesAutorizadas) {
      for (const faixa of inclusao.faixas_etarias) {
        faixasEtariasSet.add(faixa);
      }
    }

    return Array.from(faixasEtariasSet);
  };

  if (valores_medicao) {
    valores_medicao.forEach((valor) => {
      valor.faixa_etaria_str &&
        !faixas_etarias_alimentacao.find(
          (faixa) => faixa === valor.faixa_etaria_str,
        ) &&
        faixas_etarias_alimentacao.push(valor.faixa_etaria_str);
    });

    formataFaixasPeriodoManhaTarde();

    faixas_etarias_alimentacao.forEach((faixa) => {
      const valorMedicao = valores_medicao.find(
        (valor) => valor.faixa_etaria_str === faixa,
      );
      valorMedicao &&
        faixas_etarias_objs_alimentacao.push({
          inicio: valorMedicao.faixa_etaria_inicio,
          __str__: valorMedicao.faixa_etaria_str,
          uuid: valorMedicao.faixa_etaria,
        });
    });
  } else if (!ehRecreioNasFerias) {
    const faixasEtariasInclusoes = getFaixasEtarias();

    const faixasEtariasSet = new Set(
      faixas_etarias_alimentacao.map((faixa) => faixa),
    );

    response_log_matriculados_por_faixa_etaria_dia.data.forEach((log) => {
      if (!faixasEtariasSet.has(log.faixa_etaria.__str__)) {
        faixasEtariasSet.add(log.faixa_etaria.__str__);
      }
    });

    faixasEtarias.forEach((faixaEtaria) => {
      if (
        !somenteFaixasComLogParcial &&
        !faixasEtariasSet.has(faixaEtaria.__str__) &&
        faixasEtariasInclusoes.includes(faixaEtaria.uuid)
      ) {
        faixasEtariasSet.add(faixaEtaria.__str__);
      }
    });

    formataFaixasPeriodoManhaTarde();

    const faixaStrToObj = new Map(
      response_log_matriculados_por_faixa_etaria_dia.data.map((log) => [
        log.faixa_etaria.__str__,
        {
          inicio: log.faixa_etaria.inicio,
          __str__: log.faixa_etaria.__str__,
          uuid: log.faixa_etaria.uuid,
        },
      ]),
    );

    faixasEtariasSet.forEach((faixa) => {
      const log = faixaStrToObj.get(faixa);
      if (log) {
        faixas_etarias_objs_alimentacao.push(log);
      } else {
        const faixaEtaria = faixasEtarias.find((f) => f.__str__ === faixa);
        if (faixaEtaria && faixasEtariasInclusoes.includes(faixaEtaria.uuid)) {
          faixas_etarias_objs_alimentacao.push({
            inicio: faixaEtaria.inicio,
            __str__: faixaEtaria.__str__,
            uuid: faixaEtaria.uuid,
          });
        }
      }
    });
  }

  if (ehRecreioNasFerias) {
    const faixasEtariasRecreio =
      faixasEtarias?.length > 0
        ? faixasEtarias
        : faixas_etarias_objs_alimentacao;

    linhasTabelaAlimentacaoCEI.push({
      nome: "Participantes",
      name: "participantes",
      uuid: null,
      faixa_etaria: null,
    });

    faixasEtariasRecreio
      .sort((a, b) => a.inicio - b.inicio)
      .forEach((faixa_obj) => {
        linhasTabelaAlimentacaoCEI.push({
          nome: "Frequência",
          name: "frequencia",
          uuid: faixa_obj.uuid,
          faixa_etaria: faixa_obj.__str__,
        });
      });
  } else {
    faixas_etarias_objs_alimentacao.sort((a, b) => a.inicio - b.inicio);
    faixas_etarias_objs_alimentacao.forEach((faixa_obj) => {
      linhasTabelaAlimentacaoCEI.push(
        {
          nome: "Matriculados",
          name: "matriculados",
          uuid: faixa_obj.uuid,
          faixa_etaria: faixa_obj.__str__,
        },
        {
          nome: "Frequência",
          name: "frequencia",
          uuid: faixa_obj.uuid,
          faixa_etaria: faixa_obj.__str__,
        },
      );
    });
  }

  linhasTabelaAlimentacaoCEI.push({
    nome: "Observações",
    name: "observacoes",
    uuid: null,
    faixa_etaria: null,
  });

  return linhasTabelaAlimentacaoCEI;
};

export const formatarLinhasTabelaAlimentacaoEmeiDaCemei = (
  tiposAlimentacao,
  ehSolicitacoesAlimentacaoLocation,
  alimentacoesLancamentosEspeciais,
  ehProgramasEProjetosLocation,
  ehRecreioNasFerias,
  ehSolicitacoesAlimentacaoExtraordinarias = false,
) => {
  const tiposAlimentacaoFormatadas = tiposAlimentacao.map((alimentacao) => {
    return {
      ...alimentacao,
      name: alimentacao.nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replaceAll(/ /g, "_"),
    };
  });

  if (ehSolicitacoesAlimentacaoLocation) {
    const rowsSolicitacoesAlimentacao = [
      {
        nome: "Lanche Emergencial",
        name: "lanche_emergencial",
        uuid: null,
      },
    ];
    if (!ehSolicitacoesAlimentacaoExtraordinarias) {
      rowsSolicitacoesAlimentacao.push({
        nome: "Kit Lanche",
        name: "kit_lanche",
        uuid: null,
      });
    }
    rowsSolicitacoesAlimentacao.push({
      nome: "Observações",
      name: "observacoes",
      uuid: null,
    });

    return rowsSolicitacoesAlimentacao;
  }

  const indexRefeicao = tiposAlimentacaoFormatadas.findIndex(
    (ali) => ali.nome === "Refeição",
  );
  if (indexRefeicao !== -1) {
    tiposAlimentacaoFormatadas[indexRefeicao].nome = "Refeição 1ª Oferta";
    tiposAlimentacaoFormatadas.splice(indexRefeicao + 1, 0, {
      nome: "Repetição Refeição",
      name: "repeticao_refeicao",
      uuid: null,
    });
  }

  const indexSobremesa = tiposAlimentacaoFormatadas.findIndex(
    (ali) => ali.nome === "Sobremesa",
  );
  if (indexSobremesa !== -1) {
    tiposAlimentacaoFormatadas[indexSobremesa].nome = "Sobremesa 1º Oferta";
    tiposAlimentacaoFormatadas.splice(indexSobremesa + 1, 0, {
      nome: "Repetição Sobremesa",
      name: "repeticao_sobremesa",
      uuid: null,
    });
  }

  const matriculadosOuNumeroDeAlunos = () => {
    const name = ehRecreioNasFerias ? "participantes" : "matriculados";
    const nome = ehRecreioNasFerias ? "Participantes" : "Matriculados";
    return ehProgramasEProjetosLocation
      ? {
          nome: "Número de Alunos",
          name: "numero_de_alunos",
          uuid: null,
        }
      : {
          nome: nome,
          name: name,
          uuid: null,
        };
  };

  tiposAlimentacaoFormatadas.unshift(matriculadosOuNumeroDeAlunos(), {
    nome: "Frequência",
    name: "frequencia",
    uuid: null,
  });

  tiposAlimentacaoFormatadas.push({
    nome: "Observações",
    name: "observacoes",
    uuid: null,
  });

  const indexLanche = tiposAlimentacaoFormatadas.findIndex(
    (ali) => ali.nome === "Lanche",
  );
  const indexLanche4h = tiposAlimentacaoFormatadas.findIndex(
    (ali) => ali.nome === "Lanche 4h",
  );
  const cloneAlimentacoesLancamentosEspeciais = deepCopy(
    alimentacoesLancamentosEspeciais,
  );
  const lanchesLancamentosEspeciais =
    cloneAlimentacoesLancamentosEspeciais.filter((alimentacao) =>
      alimentacao.name.includes("lanche"),
    );
  const lancamentosEspeciaisSemLanches =
    cloneAlimentacoesLancamentosEspeciais.filter(
      (alimentacao) => !alimentacao.name.includes("lanche"),
    );
  for (
    let index = 0;
    index <= lanchesLancamentosEspeciais.length - 1;
    index++
  ) {
    tiposAlimentacaoFormatadas.splice(
      Math.max(indexLanche, indexLanche4h) + 1 + index,
      0,
      lanchesLancamentosEspeciais[index],
    );
  }
  const indexObservacoes = tiposAlimentacaoFormatadas.findIndex(
    (ali) => ali.nome === "Observações",
  );
  for (
    let index = 0;
    index <= lancamentosEspeciaisSemLanches.length - 1;
    index++
  ) {
    tiposAlimentacaoFormatadas.splice(
      indexObservacoes + index,
      0,
      lancamentosEspeciaisSemLanches[index],
    );
  }

  return tiposAlimentacaoFormatadas;
};

export const formatarLinhasTabelasDietasCEI = (
  response_log_dietas_autorizadas_cei,
  periodoGrupo,
  valores_medicao = null,
) => {
  let faixas_etarias_dieta = [];
  let faixas_etarias_objs_dieta = [];
  let linhasTabelasDietasCEI = [];

  const formataFaixasPeriodoManhaTarde = () => {
    if (["MANHA", "TARDE"].includes(periodoGrupo)) {
      faixas_etarias_dieta = faixas_etarias_dieta.filter(
        (faixa) => faixa === "04 anos a 06 anos",
      );
    }
  };

  if (valores_medicao) {
    valores_medicao.forEach((valor) => {
      valor.faixa_etaria_str &&
        !faixas_etarias_dieta.find(
          (faixa) => faixa === valor.faixa_etaria_str,
        ) &&
        faixas_etarias_dieta.push(valor.faixa_etaria_str);
    });

    formataFaixasPeriodoManhaTarde();

    faixas_etarias_dieta.forEach((faixa) => {
      const valorMedicao = valores_medicao.find(
        (valor) => valor.faixa_etaria_str === faixa,
      );
      valorMedicao &&
        faixas_etarias_objs_dieta.push({
          inicio: valorMedicao.faixa_etaria_inicio,
          __str__: valorMedicao.faixa_etaria_str,
          uuid: valorMedicao.faixa_etaria,
        });
    });
  } else {
    response_log_dietas_autorizadas_cei?.data?.forEach((log) => {
      !faixas_etarias_dieta.find(
        (faixa) => faixa === log.faixa_etaria.__str__,
      ) && faixas_etarias_dieta.push(log.faixa_etaria.__str__);
    });

    formataFaixasPeriodoManhaTarde();

    faixas_etarias_dieta.forEach((faixa) => {
      const log = response_log_dietas_autorizadas_cei.data.find(
        (log) => log.faixa_etaria.__str__ === faixa,
      );
      log &&
        faixas_etarias_objs_dieta.push({
          inicio: log.faixa_etaria.inicio,
          __str__: log.faixa_etaria.__str__,
          uuid: log.faixa_etaria.uuid,
        });
    });
  }

  faixas_etarias_objs_dieta.sort((a, b) => a.inicio - b.inicio);
  faixas_etarias_objs_dieta.forEach((faixa_obj) => {
    linhasTabelasDietasCEI.push(
      {
        nome: "Dietas Autorizadas",
        name: "dietas_autorizadas",
        uuid: faixa_obj.uuid,
        faixa_etaria: faixa_obj.__str__,
      },
      {
        nome: "Frequência",
        name: "frequencia",
        uuid: faixa_obj.uuid,
        faixa_etaria: faixa_obj.__str__,
      },
    );
  });
  linhasTabelasDietasCEI.push({
    nome: "Observações",
    name: "observacoes",
    uuid: null,
    faixa_etaria: null,
  });

  return linhasTabelasDietasCEI;
};

export const formatarLinhasTabelasDietasEmeiDaCemei = (tiposAlimentacao) => {
  const linhasTabelasDietas = [];
  linhasTabelasDietas.push(
    {
      nome: "Dietas Autorizadas",
      name: "dietas_autorizadas",
      uuid: null,
    },
    {
      nome: "Frequência",
      name: "frequencia",
      uuid: null,
    },
  );

  const indexLanche = tiposAlimentacao.findIndex(
    (ali) => ali.nome === "Lanche",
  );
  if (indexLanche !== -1) {
    linhasTabelasDietas.push({
      nome: "Lanche",
      name: "Lanche"
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replaceAll(/ /g, "_"),
      uuid: tiposAlimentacao[indexLanche].uuid,
    });
  }

  const indexLanche4h = tiposAlimentacao.findIndex((ali) =>
    ali.nome.includes("4h"),
  );
  if (indexLanche4h !== -1) {
    linhasTabelasDietas.push({
      nome: tiposAlimentacao[indexLanche4h].nome,
      name: tiposAlimentacao[indexLanche4h].nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replaceAll(/ /g, "_"),
      uuid: tiposAlimentacao[indexLanche4h].uuid,
    });
  }

  linhasTabelasDietas.push({
    nome: "Observações",
    name: "observacoes",
    uuid: null,
  });

  return linhasTabelasDietas;
};

/**
 * Formata as linhas da tabela de dieta enteral adicionando a linha "Refeição"
 * antes da última posição da lista quando o tipo de alimentação existir.
 *
 * A função mantém a imutabilidade do array original realizando uma cópia
 * profunda de `linhasTabelasDietas`.
 *
 * @param {Array<{ uuid: string, nome: string }>} tipos_alimentacao
 * Lista de tipos de alimentação disponíveis.
 *
 * @param {Array<{ nome: string, name: string, uuid: string | null }>} linhasTabelasDietas
 * Lista base das linhas da tabela de dietas.
 *
 * @returns {Array<{ nome: string, name: string, uuid: string | null }>}
 * Retorna uma nova lista contendo a linha "Refeição" inserida antes do último
 * elemento quando o tipo existir; caso contrário, retorna a lista original copiada.
 */
export const formatarLinhasTabelaDietaEnteral = (
  tipos_alimentacao,
  linhasTabelasDietas,
) => {
  const linhasTabelaDietaEnteral = deepCopy(linhasTabelasDietas);
  const indexRefeicaoDieta = tipos_alimentacao.findIndex(
    (ali) => ali.nome === "Refeição",
  );
  if (indexRefeicaoDieta !== -1) {
    linhasTabelaDietaEnteral.splice(linhasTabelaDietaEnteral.length - 1, 0, {
      nome: "Refeição",
      name: "refeicao",
      uuid: tipos_alimentacao[indexRefeicaoDieta].uuid,
    });
  }

  return linhasTabelaDietaEnteral;
};

export const validacaoSemana = (dia, semanaSelecionada) => {
  return (
    (Number(semanaSelecionada) === 1 && Number(dia) > 20) ||
    ([4, 5, 6].includes(Number(semanaSelecionada)) && Number(dia) < 10)
  );
};

export const defaultValue = (
  column,
  row,
  semanaSelecionada,
  valoresLancamentos,
  categoria,
) => {
  let result = null;

  const valorLancamento = valoresLancamentos.find(
    (valor) =>
      Number(valor.categoria_medicao) === Number(categoria.id) &&
      Number(valor.dia) === Number(column.dia) &&
      valor.nome_campo === row.name,
  );

  if (valorLancamento) {
    result = valorLancamento.valor;
  }
  if (Number(semanaSelecionada) === 1 && Number(column.dia) > 20) {
    result = "Mês anterior";
  }
  if (
    [4, 5, 6].includes(Number(semanaSelecionada)) &&
    Number(column.dia) < 10
  ) {
    result = "Mês posterior";
  }

  return result;
};

export const ehDiaParaCorrigir = (dia, categoria, diasParaCorrecao) => {
  return (
    diasParaCorrecao &&
    diasParaCorrecao.find(
      (diaParaCorrecao) =>
        String(diaParaCorrecao.dia) === String(dia) &&
        String(diaParaCorrecao.categoria_medicao) === String(categoria) &&
        diaParaCorrecao.habilitado_correcao === true,
    )
  );
};

export const textoBotaoObservacao = (
  value,
  valoresObservacoes,
  dia,
  categoria,
) => {
  let text = "Adicionar";
  if (value && !["<p></p>", "<p></p>\n", null, "", undefined].includes(value)) {
    text = "Visualizar";
  } else if (
    valoresObservacoes &&
    valoresObservacoes.find(
      (valor) =>
        String(valor.dia) === String(dia) &&
        String(valor.categoria_medicao) === String(categoria),
    )
  ) {
    text = "Visualizar";
  }
  return text;
};

export const desabilitarBotaoColunaObservacoes = (
  location,
  valoresPeriodosLancamentos,
  column,
  categoria,
  formValuesAtualizados,
  row,
  valoresObservacoes,
  dia,
  diasParaCorrecao,
) => {
  const botaoEhAdicionar =
    textoBotaoObservacao(
      formValuesAtualizados[
        `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
      ],
      valoresObservacoes,
      dia,
      categoria.id,
    ) === "Adicionar";

  return (
    location.state &&
    (((location.state.status_periodo === "MEDICAO_APROVADA_PELA_DRE" ||
      location.state.status_periodo === "MEDICAO_APROVADA_PELA_CODAE" ||
      location.state.status_periodo === "MEDICAO_ENVIADA_PELA_UE" ||
      ([
        "MEDICAO_CORRECAO_SOLICITADA",
        "MEDICAO_CORRECAO_SOLICITADA_CODAE",
        "MEDICAO_CORRIGIDA_PELA_UE",
        "MEDICAO_CORRIGIDA_PARA_CODAE",
      ].includes(location.state.status_periodo) &&
        !valoresPeriodosLancamentos
          .filter((valor) => valor.nome_campo === "observacoes")
          .filter((valor) => String(valor.dia) === String(column.dia))
          .filter(
            (valor) => String(valor.categoria_medicao) === String(categoria.id),
          )[0])) &&
      botaoEhAdicionar &&
      !ehDiaParaCorrigir(column.dia, categoria.id, diasParaCorrecao)) ||
      (["MEDICAO_APROVADA_PELA_DRE", "MEDICAO_APROVADA_PELA_CODAE"].includes(
        location.state.status_periodo,
      ) &&
        botaoEhAdicionar) ||
      ([
        "MEDICAO_CORRECAO_SOLICITADA",
        "MEDICAO_CORRECAO_SOLICITADA_CODAE",
        "MEDICAO_CORRIGIDA_PELA_UE",
        "MEDICAO_CORRIGIDA_PARA_CODAE",
      ].includes(location.state.status_periodo) &&
        !ehDiaParaCorrigir(column.dia, categoria.id, diasParaCorrecao)))
  );
};

const existeDietaTipoA = (logQtdDietasAutorizadasEmeiDaCemei) => {
  return !!logQtdDietasAutorizadasEmeiDaCemei.find(
    (log) => log.classificacao === "Tipo A" && log.quantidade > 0,
  );
};

const existeDietaTipoB = (logQtdDietasAutorizadasEmeiDaCemei) => {
  return !!logQtdDietasAutorizadasEmeiDaCemei.find(
    (log) => log.classificacao === "Tipo B" && log.quantidade > 0,
  );
};

const existeDietaTipoAEnteralOuAminoacidos = (
  logQtdDietasAutorizadasEmeiDaCemei,
) => {
  return !!logQtdDietasAutorizadasEmeiDaCemei.find(
    (log) =>
      (log.classificacao.includes("ENTERAL") ||
        log.classificacao.includes("AMINOÁCIDOS")) &&
      log.quantidade > 0,
  );
};

const filtrarCategoriasEmeiOuProgramas = (
  response_categorias_medicao,
  logQtdDietasAutorizadasEmeiDaCemei,
  tiposAlimentacaoInclusaoContinua,
) => {
  response_categorias_medicao = response_categorias_medicao.data.filter(
    (categoria) => {
      return !categoria.nome.includes("SOLICITAÇÕES");
    },
  );

  const temInclusaoLanche =
    !!tiposAlimentacaoInclusaoContinua &&
    (tiposAlimentacaoInclusaoContinua.includes("lanche") ||
      tiposAlimentacaoInclusaoContinua.includes("lanche_4h"));
  const temInclusaoLancheOuRefeicao =
    temInclusaoLanche ||
    (!!tiposAlimentacaoInclusaoContinua &&
      tiposAlimentacaoInclusaoContinua.includes("refeicao"));

  if (
    !existeDietaTipoA(logQtdDietasAutorizadasEmeiDaCemei) ||
    (tiposAlimentacaoInclusaoContinua && !temInclusaoLanche)
  ) {
    response_categorias_medicao = response_categorias_medicao.filter(
      (categoria) => {
        return categoria.nome !== "DIETA ESPECIAL - TIPO A";
      },
    );
  }

  if (
    !existeDietaTipoB(logQtdDietasAutorizadasEmeiDaCemei) ||
    (tiposAlimentacaoInclusaoContinua && !temInclusaoLanche)
  ) {
    response_categorias_medicao = response_categorias_medicao.filter(
      (categoria) => {
        return categoria.nome !== "DIETA ESPECIAL - TIPO B";
      },
    );
  }

  if (
    !existeDietaTipoAEnteralOuAminoacidos(logQtdDietasAutorizadasEmeiDaCemei) ||
    (tiposAlimentacaoInclusaoContinua && !temInclusaoLancheOuRefeicao)
  ) {
    response_categorias_medicao = response_categorias_medicao.filter(
      (categoria) => {
        return !categoria.nome.includes("ENTERAL");
      },
    );
  }
  return response_categorias_medicao;
};

const filtrarCategoriasCei = (
  response_categorias_medicao,
  response_log_dietas_autorizadas_cei,
) => {
  response_categorias_medicao = response_categorias_medicao.data.filter(
    (categoria) => {
      return (
        !categoria.nome.includes("SOLICITAÇÕES") &&
        !categoria.nome.includes("ENTERAL")
      );
    },
  );
  let categoriasDietasParaDeletar = [];
  if (!response_log_dietas_autorizadas_cei.data?.length) {
    categoriasDietasParaDeletar.push("DIETA ESPECIAL - TIPO A");
    categoriasDietasParaDeletar.push("DIETA ESPECIAL - TIPO B");
  } else if (response_log_dietas_autorizadas_cei.data?.length) {
    for (const categoria of response_categorias_medicao) {
      if (
        categoria.nome === "DIETA ESPECIAL - TIPO A" &&
        (!response_log_dietas_autorizadas_cei.data.filter((dieta) =>
          dieta.classificacao.toUpperCase().includes("TIPO A"),
        ).length ||
          !response_log_dietas_autorizadas_cei.data.filter(
            (dieta) =>
              dieta.classificacao.toUpperCase().includes("TIPO A") &&
              Number(dieta.quantidade) !== 0,
          ).length)
      ) {
        categoriasDietasParaDeletar.push("DIETA ESPECIAL - TIPO A");
      } else if (
        categoria.nome === "DIETA ESPECIAL - TIPO B" &&
        (!response_log_dietas_autorizadas_cei.data.filter((dieta) =>
          dieta.classificacao.toUpperCase().includes("TIPO B"),
        ).length ||
          !response_log_dietas_autorizadas_cei.data.filter(
            (dieta) =>
              dieta.classificacao.toUpperCase().includes("TIPO B") &&
              Number(dieta.quantidade) !== 0,
          ).length)
      ) {
        categoriasDietasParaDeletar.push("DIETA ESPECIAL - TIPO B");
      }
    }
  }
  return response_categorias_medicao.filter((categoria) => {
    return !categoriasDietasParaDeletar.includes(categoria.nome);
  });
};

export const categoriasParaExibir = (
  ehEmeiDaCemeiLocation,
  ehProgramasEProjetosLocation,
  response_categorias_medicao,
  response_log_dietas_autorizadas_cei,
  ehSolicitacoesAlimentacaoLocation,
  logQtdDietasAutorizadasEmeiDaCemei,
  tiposAlimentacaoInclusaoContinua,
) => {
  if (ehEmeiDaCemeiLocation || ehProgramasEProjetosLocation) {
    return filtrarCategoriasEmeiOuProgramas(
      response_categorias_medicao,
      logQtdDietasAutorizadasEmeiDaCemei,
      ehProgramasEProjetosLocation
        ? tiposAlimentacaoInclusaoContinua
        : undefined,
    );
  }
  if (ehSolicitacoesAlimentacaoLocation) {
    return response_categorias_medicao.data.filter((categoria) => {
      return categoria.nome.includes("SOLICITAÇÕES");
    });
  }
  return filtrarCategoriasCei(
    response_categorias_medicao,
    response_log_dietas_autorizadas_cei,
  );
};

export const formataNomeCategoriaSolAlimentacoesInfantil = (nomeCategoria) => {
  if (nomeCategoria.includes("SOLICITAÇÕES")) {
    return "SOLICITAÇÕES DE ALIMENTAÇÃO - INFANTIL";
  } else {
    return nomeCategoria;
  }
};

export const valorZeroFrequenciaCEI = (
  value,
  rowName,
  categoria,
  dia,
  form,
  tabelaAlimentacaoCEIRows,
  tabelaDietaCEIRows,
  tabelaDietaEnteralRows,
  formValuesAtualizados,
) => {
  if (rowName === "frequencia" && value && Number(value) === 0) {
    let linhasDaTabela = null;
    if (categoria.nome.includes("ENTERAL")) {
      linhasDaTabela = tabelaDietaEnteralRows;
    } else if (categoria.nome.includes("DIETA")) {
      linhasDaTabela = tabelaDietaCEIRows;
    } else {
      linhasDaTabela = tabelaAlimentacaoCEIRows;
    }

    linhasDaTabela.forEach((linha) => {
      ![
        "matriculados",
        "frequencia",
        "observacoes",
        "dietas_autorizadas",
        "numero_de_alunos",
        "participantes",
      ].includes(linha.name) &&
        form.change(
          `${linha.name}__dia_${dia}__categoria_${categoria.id}`,
          "0",
        );
    });
  }

  const frequenciaValue =
    formValuesAtualizados[`frequencia__dia_${dia}__categoria_${categoria.id}`];
  return frequenciaValue && Number(frequenciaValue) === 0;
};

export const getListaDiasSobremesaDoceAsync = async (escola_uuid, mes, ano) => {
  const params = {
    mes,
    ano,
    escola_uuid,
  };
  const response = await getListaDiasSobremesaDoce(params);
  if (response.status === HTTP_STATUS.OK) {
    return response.data;
  } else {
    toastError("Erro ao carregar dias de sobremesa doce");
    return [];
  }
};

export function verificaDietasPorFaixa(data) {
  const tipoAClassificacoes = new Set([
    "Tipo A RESTRIÇÃO DE AMINOÁCIDOS",
    "Tipo A",
    "Tipo A ENTERAL",
  ]);

  const acumulador = {};

  for (const item of data) {
    const uuid = item?.faixa_etaria?.uuid;
    const classificacao = item?.classificacao;
    const quantidade = Number(item?.quantidade) || 0;

    if (!uuid) continue;

    if (!acumulador[uuid]) {
      acumulador[uuid] = {
        tipoA: 0,
        tipoB: 0,
      };
    }

    if (tipoAClassificacoes.has(classificacao)) {
      acumulador[uuid].tipoA += quantidade;
    }

    if (classificacao === "Tipo B") {
      acumulador[uuid].tipoB += quantidade;
    }
  }

  const resultado = {
    "DIETA ESPECIAL - TIPO A": [],
    "DIETA ESPECIAL - TIPO B": [],
  };

  for (const [uuid, valores] of Object.entries(acumulador)) {
    if (valores.tipoA > 0) {
      resultado["DIETA ESPECIAL - TIPO A"].push(uuid);
    }

    if (valores.tipoB > 0) {
      resultado["DIETA ESPECIAL - TIPO B"].push(uuid);
    }
  }

  return resultado;
}
