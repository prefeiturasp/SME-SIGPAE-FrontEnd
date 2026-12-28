import {
  deepCopy,
  escolaNaoPossuiAlunosRegulares,
} from "src/helpers/utilities";
import { ALUNOS_EMEBS } from "../constants";

const observacaoVazia = (observacoesValue) => {
  if (!observacoesValue) return true;
  const texto = observacoesValue
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, "")
    .trim();
  return texto === "";
};

import { getDiasCalendario } from "src/services/medicaoInicial/periodoLancamentoMedicao.service";
import {
  ehGrupoRecreioNasFerias,
  existeAlteracaoRPL,
  existeAlteracaoLPR,
} from "src/components/screens/LancamentoInicial/PeriodoLancamentoMedicaoInicial/helper";
import { format } from "date-fns";
import { usuarioEhEscolaCIEJA } from "src/helpers/utilities.jsx";

export const alimentacoesFrequenciaZeroESemObservacao = (
  values,
  dia,
  categoria,
  categorias,
) => {
  const categoriaAlimentacao = categorias.find(
    (cat) => cat.nome === "ALIMENTAÇÃO",
  );
  const frequenciaAlimentacao =
    values[`frequencia__dia_${dia}__categoria_${categoriaAlimentacao.id}`];

  const alimentacoes = ["frequencia", "lanche_4h", "lanche", "refeicao"];
  let erro = false;
  alimentacoes.forEach((alimentacao) => {
    if (
      categoria.nome.includes("DIETA") &&
      Number(values[`${alimentacao}__dia_${dia}__categoria_${categoria.id}`]) >
        0 &&
      Number(frequenciaAlimentacao) === 0 &&
      !values[`observacoes__dia_${dia}__categoria_${categoria.id}`]
    ) {
      erro = true;
    }
  });
  return erro;
};

export const repeticaoSobremesaDoceComValorESemObservacao = (
  values,
  dia,
  categoria,
  diasSobremesaDoce,
  location,
) => {
  const value =
    values[`repeticao_sobremesa__dia_${dia}__categoria_${categoria.id}`];
  const value2 =
    values[`repeticao_2_sobremesa__dia_${dia}__categoria_${categoria.id}`];
  const observacoesValue =
    values[`observacoes__dia_${dia}__categoria_${categoria.id}`];

  return (
    ((value && value !== "0" && Number(value) !== 0) ||
      (value2 && value2 !== "0" && Number(value2) !== 0)) &&
    diasSobremesaDoce.includes(
      `${new Date(location.state.mesAnoSelecionado).getFullYear()}-${(
        new Date(location.state.mesAnoSelecionado).getMonth() + 1
      )
        .toString()
        .padStart(2, "0")}-${dia.toString().padStart(2, "0")}`,
    ) &&
    !observacoesValue
  );
};

export const botaoAddObrigatorioDiaNaoLetivoComInclusaoAutorizada = (
  values,
  dia,
  categoria,
  dadosValoresInclusoesAutorizadasState,
  validacaoDiaLetivo,
) => {
  if (
    Object.keys(dadosValoresInclusoesAutorizadasState).some((key) =>
      String(key).includes(`__dia_${dia}__categoria_${categoria.id}`),
    )
  ) {
    if (
      Number(values[`frequencia__dia_${dia}__categoria_${categoria.id}`]) ===
        0 ||
      !validacaoDiaLetivo(dia)
    ) {
      return true;
    }
  }
};

export const campoComInclusaoContinuaValor0ESemObservacao = (
  dia,
  categoria,
  dadosValoresInclusoesAutorizadasState,
  values,
) => {
  const alimentacoes = ["lanche_4h", "lanche", "refeicao", "sobremesa"];
  let erro = false;
  alimentacoes.forEach((alimentacao) => {
    if (
      `${alimentacao}__dia_${dia}__categoria_${categoria.id}` in
        dadosValoresInclusoesAutorizadasState &&
      Number(
        values[`${alimentacao}__dia_${dia}__categoria_${categoria.id}`],
      ) === 0 &&
      !values[`observacoes__dia_${dia}__categoria_${categoria.id}`]
    ) {
      erro = true;
    }
  });
  return erro;
};

export const campoLancheEmergencialComZeroOuSemObservacao = (
  values,
  column,
  categoria,
  alteracoesAlimentacaoAutorizadas,
) => {
  const value =
    values[`lanche_emergencial__dia_${column.dia}__categoria_${categoria.id}`];

  return (
    (!value || Number(value) === 0) &&
    !values[`observacoes__dia_${column.dia}__categoria_${categoria.id}`] &&
    categoria.nome.includes("SOLICITAÇÕES") &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    alteracoesAlimentacaoAutorizadas.filter(
      (alteracao) => alteracao.dia === column.dia,
    ).length > 0
  );
};

export const campoLancheEmergencialSemAutorizacaoSemObservacao = (
  values,
  column,
  categoria,
  alteracoesAlimentacaoAutorizadas,
) => {
  const value =
    values[`lanche_emergencial__dia_${column.dia}__categoria_${categoria.id}`];

  return (
    value &&
    !values[`observacoes__dia_${column.dia}__categoria_${categoria.id}`] &&
    categoria.nome.includes("SOLICITAÇÕES") &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    alteracoesAlimentacaoAutorizadas.filter(
      (alteracao) => alteracao.dia === column.dia,
    ).length === 0
  );
};

const obterDiasIncluso = (
  categoria,
  diasFrequenciaZerada,
  escolaEmebs,
  alunosTabSelecionada,
) => {
  const ehDietaEspecial = categoria.nome.includes("DIETA");

  if (escolaEmebs === true) {
    const tabSelecionada = Object.entries(ALUNOS_EMEBS).filter(
      ([, v]) => v.key === alunosTabSelecionada,
    )[0][0];
    return ehDietaEspecial
      ? diasFrequenciaZerada?.dietas?.[categoria.nome]?.[tabSelecionada]
      : diasFrequenciaZerada?.alimentacoes[tabSelecionada];
  }

  return ehDietaEspecial
    ? diasFrequenciaZerada?.dietas?.[categoria.nome]
    : diasFrequenciaZerada?.alimentacoes;
};

export const campoFrequenciaValor0ESemObservacao = (
  dia,
  categoria,
  values,
  diasFrequenciaZerada,
  grupo,
  escolaEmebs = false,
  alunosTabSelecionada = null,
  feriadosNoMes,
) => {
  const frequencia =
    values[`frequencia__dia_${dia}__categoria_${categoria.id}`];
  const frequenciaZero = frequencia && Number(frequencia) === 0;

  if (
    grupo === "Programas e Projetos" &&
    !categoria.nome.includes("SOLICITAÇÕES")
  ) {
    const diaIncluso = obterDiasIncluso(
      categoria,
      diasFrequenciaZerada,
      escolaEmebs,
      alunosTabSelecionada,
    );
    if (diaIncluso?.includes(dia) && frequenciaZero) {
      return false;
    }
  }

  return (
    categoria.nome === "ALIMENTAÇÃO" &&
    frequenciaZero &&
    !values[`observacoes__dia_${dia}__categoria_${categoria.id}`] &&
    !feriadosNoMes?.includes(dia)
  );
};

export const campoComSuspensaoAutorizadaESemObservacao = (
  formValuesAtualizados,
  column,
  categoria,
  suspensoesAutorizadas,
) => {
  let erro = false;
  let alimentacoes = [];
  suspensoesAutorizadas &&
    suspensoesAutorizadas
      .filter((suspensao) => suspensao.dia === column.dia)
      .forEach((suspensao) => {
        alimentacoes = alimentacoes.concat(suspensao.alimentacoes);
      });
  alimentacoes.forEach((alimentacao) => {
    if (
      categoria.nome === "ALIMENTAÇÃO" &&
      formValuesAtualizados[
        `${alimentacao}__dia_${column.dia}__categoria_${categoria.id}`
      ] &&
      Number(
        formValuesAtualizados[
          `${alimentacao}__dia_${column.dia}__categoria_${categoria.id}`
        ],
      ) > 0 &&
      !formValuesAtualizados[
        `observacoes__dia_${column.dia}__categoria_${categoria.id}`
      ]
    ) {
      erro = true;
    }
  });
  return erro;
};

export const campoRefeicaoComRPLAutorizadaESemObservacao = (
  formValuesAtualizados,
  column,
  categoria,
  alteracoesAlimentacaoAutorizadas,
) => {
  let erro = false;
  if (
    alteracoesAlimentacaoAutorizadas &&
    alteracoesAlimentacaoAutorizadas.filter(
      (alteracao) =>
        alteracao.dia === column.dia && alteracao.motivo.includes("RPL"),
    ).length > 0 &&
    formValuesAtualizados[
      `refeicao__dia_${column.dia}__categoria_${categoria.id}`
    ] &&
    Number(
      formValuesAtualizados[
        `refeicao__dia_${column.dia}__categoria_${categoria.id}`
      ],
    ) !== 0 &&
    !formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ]
  ) {
    erro = true;
  }
  return erro;
};

export const campoLancheComLPRAutorizadaESemObservacao = (
  formValuesAtualizados,
  column,
  categoria,
  alteracoesAlimentacaoAutorizadas,
) => {
  let erro = false;
  if (
    categoria.nome === "ALIMENTAÇÃO" &&
    alteracoesAlimentacaoAutorizadas &&
    alteracoesAlimentacaoAutorizadas.filter(
      (alteracao) =>
        alteracao.dia === column.dia && alteracao.motivo.includes("LPR"),
    ).length > 0 &&
    (formValuesAtualizados[
      `lanche__dia_${column.dia}__categoria_${categoria.id}`
    ] ||
      formValuesAtualizados[
        `lanche_4h__dia_${column.dia}__categoria_${categoria.id}`
      ])
  ) {
    erro = true;
  }
  return erro;
};

export const camposKitLancheSolicitacoesAlimentacaoESemObservacao = (
  formValuesAtualizados,
  column,
  categoria,
  kitLanchesAutorizadas,
) => {
  let erro = false;
  const kitLancheValue =
    formValuesAtualizados[
      `kit_lanche__dia_${column.dia}__categoria_${categoria.id}`
    ];
  if (
    kitLanchesAutorizadas &&
    !formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ] &&
    categoria.nome.includes("SOLICITAÇÕES") &&
    !kitLancheValue &&
    kitLanchesAutorizadas
      .filter((kit) => kit.dia === column.dia)
      .reduce(function (total, kitLanche) {
        return total + parseInt(kitLanche.numero_alunos);
      }, 0) > 0
  ) {
    erro = true;
  }
  if (
    kitLanchesAutorizadas &&
    !formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ] &&
    categoria.nome.includes("SOLICITAÇÕES") &&
    kitLancheValue &&
    (kitLanchesAutorizadas
      .filter((kit) => kit.dia === column.dia)
      .reduce(function (total, kitLanche) {
        return total + parseInt(kitLanche.numero_alunos);
      }, 0) !== Number(kitLancheValue) ||
      kitLanchesAutorizadas.filter((kit) => kit.dia === column.dia).length ===
        0)
  ) {
    erro = true;
  }
  return erro;
};

export const camposLancheEmergTabelaEtec = (
  formValuesAtualizados,
  column,
  categoria,
  inclusoesEtecAutorizadas,
  ehGrupoETECUrlParam,
) => {
  let erro = false;
  const inclusaoEtec = ehGrupoETECUrlParam
    ? inclusoesEtecAutorizadas.filter((inc) => inc.dia === column.dia)
    : [];
  const refeicaoValue =
    formValuesAtualizados[
      `refeicao__dia_${column.dia}__categoria_${categoria.id}`
    ];
  const repeticaoRefeicaoValue =
    formValuesAtualizados[
      `repeticao_refeicao__dia_${column.dia}__categoria_${categoria.id}`
    ];
  const sobremesaValue =
    formValuesAtualizados[
      `sobremesa__dia_${column.dia}__categoria_${categoria.id}`
    ];
  const repeticaoSobremesaValue =
    formValuesAtualizados[
      `repeticao_sobremesa__dia_${column.dia}__categoria_${categoria.id}`
    ];
  const repeticao2SobremesaValue =
    formValuesAtualizados[
      `repeticao_sobremesa__dia_${column.dia}__categoria_${categoria.id}`
    ];

  const existeRefeicaoOuSobremesaValue =
    (refeicaoValue && refeicaoValue > 0) ||
    (repeticaoRefeicaoValue && repeticaoRefeicaoValue > 0) ||
    (sobremesaValue && sobremesaValue > 0) ||
    (repeticaoSobremesaValue && repeticaoSobremesaValue > 0) ||
    (repeticao2SobremesaValue && repeticao2SobremesaValue > 0);
  if (
    ehGrupoETECUrlParam &&
    categoria.nome === "ALIMENTAÇÃO" &&
    inclusaoEtec.length &&
    inclusaoEtec[0].alimentacoes.includes("lanche_emergencial") &&
    existeRefeicaoOuSobremesaValue
  ) {
    erro = true;
  }
  return erro;
};

export const WARNING_LANCHE_EMERGENCIAL_AUTORIZADO =
  "Há lanche emergencial autorizado. Justifique o apontamento da alimentação";

const campoTemValorPreenchido = (value) => {
  return (
    ![undefined, null, ""].includes(value) &&
    !["Mês anterior", "Mês posterior"].includes(value)
  );
};

const normalizarTipoAlimentacaoLancheEmergencial = (tipoAlimentacao) => {
  return tipoAlimentacao
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll(/ /g, "_");
};

const TIPOS_ALIMENTACAO_ESPECIAIS_LANCHE_EMERGENCIAL = {
  refeicao: ["2_refeicao_1_oferta"],
  sobremesa: ["2_sobremesa_1_oferta"],
  lanche: ["2_lanche_5h", "lanche_extra"],
  lanche_4h: ["2_lanche_4h"],
};

const garantirArray = (value) => {
  return Array.isArray(value) ? value : [];
};

const getAlimentacoesLancamentosEspeciaisPorDia = (
  dia,
  permissoesLancamentosEspeciaisPorDia = [],
) => {
  const permissoes = garantirArray(permissoesLancamentosEspeciaisPorDia);

  return [
    ...new Set(
      permissoes
        .filter((permissao) => Number(permissao.dia) === Number(dia))
        .flatMap((permissao) => permissao.alimentacoes || []),
    ),
  ];
};

const getTiposAlimentacaoLancheEmergencialAutorizadosNoDia = (
  dia,
  alteracoesLancheEmergencialAutorizadas = [],
) => {
  const alteracoes = garantirArray(alteracoesLancheEmergencialAutorizadas);

  return [
    ...new Set(
      alteracoes
        .filter((alteracao) => Number(alteracao.dia) === Number(dia))
        .flatMap((alteracao) => alteracao.tipos_alimentacao_de || [])
        .map(normalizarTipoAlimentacaoLancheEmergencial),
    ),
  ];
};

const getRowsLancheEmergencialAutorizadosNoDia = (
  dia,
  alteracoesLancheEmergencialAutorizadas = [],
  permissoesLancamentosEspeciaisPorDia = [],
) => {
  const alimentacoesLancamentosEspeciaisPorDia =
    getAlimentacoesLancamentosEspeciaisPorDia(
      dia,
      permissoesLancamentosEspeciaisPorDia,
    );

  return [
    ...new Set(
      getTiposAlimentacaoLancheEmergencialAutorizadosNoDia(
        dia,
        alteracoesLancheEmergencialAutorizadas,
      ).flatMap((tipoAlimentacao) => [
        tipoAlimentacao,
        ...(
          TIPOS_ALIMENTACAO_ESPECIAIS_LANCHE_EMERGENCIAL[tipoAlimentacao] || []
        ).filter((alimentacao) =>
          alimentacoesLancamentosEspeciaisPorDia.includes(alimentacao),
        ),
      ]),
    ),
  ];
};

const ehValorZeroDigitado = (value) => value === "0" || value === 0;

const slotEhLancheEmergencialAutorizadoTipoAlimentacao = (
  rowName,
  dia,
  alteracoesLancheEmergencialAutorizadas = [],
  permissoesLancamentosEspeciaisPorDia = [],
) => {
  return getRowsLancheEmergencialAutorizadosNoDia(
    dia,
    alteracoesLancheEmergencialAutorizadas,
    permissoesLancamentosEspeciaisPorDia,
  ).includes(rowName);
};

export const campoLancheEmergencialAutorizadoTipoAlimentacaoComApontamentoSemObservacao =
  (
    rowName,
    dia,
    categoriaId,
    values,
    alteracoesLancheEmergencialAutorizadas = [],
    permissoesLancamentosEspeciaisPorDia = [],
  ) => {
    const value = values[`${rowName}__dia_${dia}__categoria_${categoriaId}`];

    return (
      campoTemValorPreenchido(value) &&
      Number(value) > 0 &&
      !values[`observacoes__dia_${dia}__categoria_${categoriaId}`] &&
      slotEhLancheEmergencialAutorizadoTipoAlimentacao(
        rowName,
        dia,
        alteracoesLancheEmergencialAutorizadas,
        permissoesLancamentosEspeciaisPorDia,
      )
    );
  };

export const existeAlgumLancheEmergencialAutorizadoTipoAlimentacaoNoDiaSemObservacao =
  (
    dia,
    categoria,
    values,
    alteracoesLancheEmergencialAutorizadas = [],
    permissoesLancamentosEspeciaisPorDia = [],
  ) => {
    if (
      categoria.nome !== "ALIMENTAÇÃO" ||
      !alteracoesLancheEmergencialAutorizadas
    )
      return false;

    const tiposAutorizadosNoDia = getRowsLancheEmergencialAutorizadosNoDia(
      dia,
      alteracoesLancheEmergencialAutorizadas,
      permissoesLancamentosEspeciaisPorDia,
    );

    return tiposAutorizadosNoDia.some((rowName) =>
      campoLancheEmergencialAutorizadoTipoAlimentacaoComApontamentoSemObservacao(
        rowName,
        dia,
        categoria.id,
        values,
        alteracoesLancheEmergencialAutorizadas,
        permissoesLancamentosEspeciaisPorDia,
      ),
    );
  };

export const existeAlgumLancheEmergencialAutorizadoTipoAlimentacaoNaSemanaSemObservacao =
  (
    values,
    categoriasDeMedicao,
    weekColumns,
    alteracoesLancheEmergencialAutorizadas = [],
    permissoesLancamentosEspeciaisPorDia = [],
  ) => {
    const categoriaAlimentacao = categoriasDeMedicao.find(
      (categoria) => categoria.nome === "ALIMENTAÇÃO",
    );

    if (
      !values ||
      !categoriaAlimentacao ||
      !weekColumns?.length ||
      !alteracoesLancheEmergencialAutorizadas?.length
    ) {
      return false;
    }

    return weekColumns.some(({ dia }) =>
      existeAlgumLancheEmergencialAutorizadoTipoAlimentacaoNoDiaSemObservacao(
        dia,
        categoriaAlimentacao,
        values,
        alteracoesLancheEmergencialAutorizadas,
        permissoesLancamentosEspeciaisPorDia,
      ),
    );
  };

export const botaoAdicionarObrigatorioTabelaAlimentacao = (
  formValuesAtualizados,
  dia,
  categoria,
  diasSobremesaDoce,
  location,
  row,
  dadosValoresInclusoesAutorizadasState,
  validacaoDiaLetivo,
  column,
  suspensoesAutorizadas,
  alteracoesAlimentacaoAutorizadas,
  alteracoesLancheEmergencialAutorizadas,
  permissoesLancamentosEspeciaisPorDia,
  kitLanchesAutorizadas,
  inclusoesEtecAutorizadas,
  ehGrupoETECUrlParam = false,
  feriadosNoMes,
  diasFrequenciaZerada,
  escolaEmebs,
  alunosTabSelecionada,
  diasSobremesaAF,
) => {
  return (
    repeticaoSobremesaDoceComValorESemObservacao(
      formValuesAtualizados,
      dia,
      categoria,
      diasSobremesaDoce,
      location,
    ) ||
    sobremesaAFComValorMaiorQueZeroESemObservacao(
      formValuesAtualizados,
      dia,
      categoria,
      diasSobremesaAF,
      location,
    ) ||
    campoFrequenciaValor0ESemObservacao(
      dia,
      categoria,
      formValuesAtualizados,
      diasFrequenciaZerada,
      location.state.grupo,
      escolaEmebs,
      alunosTabSelecionada,
      feriadosNoMes,
    ) ||
    campoComSuspensaoAutorizadaESemObservacao(
      formValuesAtualizados,
      column,
      categoria,
      suspensoesAutorizadas,
    ) ||
    campoRefeicaoComRPLAutorizadaESemObservacao(
      formValuesAtualizados,
      column,
      categoria,
      alteracoesAlimentacaoAutorizadas,
    ) ||
    campoLancheComLPRAutorizadaESemObservacao(
      formValuesAtualizados,
      column,
      categoria,
      alteracoesAlimentacaoAutorizadas,
    ) ||
    camposKitLancheSolicitacoesAlimentacaoESemObservacao(
      formValuesAtualizados,
      column,
      categoria,
      kitLanchesAutorizadas,
    ) ||
    camposLancheEmergTabelaEtec(
      formValuesAtualizados,
      column,
      categoria,
      inclusoesEtecAutorizadas,
      ehGrupoETECUrlParam,
    ) ||
    campoLancheEmergencialComZeroOuSemObservacao(
      formValuesAtualizados,
      column,
      categoria,
      alteracoesAlimentacaoAutorizadas,
    ) ||
    existeAlgumLancheEmergencialAutorizadoTipoAlimentacaoNoDiaSemObservacao(
      dia,
      categoria,
      formValuesAtualizados,
      alteracoesLancheEmergencialAutorizadas,
      permissoesLancamentosEspeciaisPorDia,
    ) ||
    habitarBotaoAdicionar(
      "frequencia",
      column.dia,
      categoria,
      formValuesAtualizados,
      diasFrequenciaZerada,
      location.state.grupo,
      escolaEmebs,
      alunosTabSelecionada,
    ) ||
    refeicaoSimultaneaESemObservacao(
      formValuesAtualizados,
      row,
      column,
      categoria,
      usuarioEhEscolaCIEJA(),
      location.state.periodo,
    ) ||
    (location.state.grupo === "Programas e Projetos" &&
      obrigarAdiocionarFeriadoProgramasProjetos(
        feriadosNoMes,
        column,
        categoria,
        formValuesAtualizados,
      ))
  );
};

export const botaoAdicionarObrigatorio = (
  formValuesAtualizados,
  column,
  categoria,
  diasSobremesaDoce,
  location,
  row,
  alteracoesAlimentacaoAutorizadas,
  categorias,
  diasFrequenciaZerada,
  escolaEmebs,
  alunosTabSelecionada,
) => {
  return (
    repeticaoSobremesaDoceComValorESemObservacao(
      formValuesAtualizados,
      column.dia,
      categoria,
      diasSobremesaDoce,
      location,
    ) ||
    campoFrequenciaValor0ESemObservacao(
      column.dia,
      categoria,
      formValuesAtualizados,
      diasFrequenciaZerada,
      location.state.grupo,
      escolaEmebs,
      alunosTabSelecionada,
    ) ||
    campoRefeicaoComRPLAutorizadaESemObservacao(
      formValuesAtualizados,
      column,
      categoria,
      alteracoesAlimentacaoAutorizadas,
    ) ||
    alimentacoesFrequenciaZeroESemObservacao(
      formValuesAtualizados,
      column.dia,
      categoria,
      categorias,
    ) ||
    habitarBotaoAdicionar(
      "frequencia",
      column.dia,
      categoria,
      formValuesAtualizados,
      diasFrequenciaZerada,
      location.state.grupo,
      escolaEmebs,
      alunosTabSelecionada,
    ) ||
    refeicaoSimultaneaESemObservacao(
      formValuesAtualizados,
      row,
      column,
      categoria,
      usuarioEhEscolaCIEJA(),
      location.state.periodo,
    )
  );
};

export const validarFormulario = (
  values,
  diasSobremesaDoce,
  location,
  categoriasDeMedicao,
  dadosValoresInclusoesAutorizadasState,
  weekColumns,
  diasSobremesaAF,
) => {
  let erro = false;

  const values_ = deepCopy(values);
  Object.keys(values_).forEach((value) => {
    if (
      !weekColumns
        .map((wc) => wc.dia)
        .includes(
          value.includes("__dia_") &&
            value.split("__dia_")[1].split("__categoria")[0],
        )
    ) {
      delete values_[value];
    }
  });

  let dias = [];
  weekColumns.forEach((c) => dias.push(c.dia));

  categoriasDeMedicao.forEach((categoria) => {
    diasSobremesaDoce.forEach((dia) => {
      if (
        repeticaoSobremesaDoceComValorESemObservacao(
          values_,
          dia.split("-")[2],
          categoria,
          diasSobremesaDoce,
          location,
        )
      ) {
        erro = `Dia ${
          dia.split("-")[2]
        } é de sobremesa doce. Justifique o lançamento de repetição nas observações`;
      }
    });
    if (diasSobremesaAF) {
      diasSobremesaAF.forEach((dia) => {
        if (
          sobremesaAFComValorMaiorQueZeroESemObservacao(
            values_,
            dia.split("-")[2],
            categoria,
            diasSobremesaAF,
            location,
          )
        ) {
          erro = `Dia ${
            dia.split("-")[2]
          } é de sobremesa AF. Justifique o lançamento diferente de 0 (zero) nas observações`;
        }
      });
    }
  });

  let arrayDiasInclusoesAutorizadasEmValues = [];
  let keysFromValues = Object.keys(values_);

  for (const key in Object.fromEntries(
    Object.entries(dadosValoresInclusoesAutorizadasState),
  )) {
    if (keysFromValues.includes(key)) {
      const keySplitted = key.split("__");
      const dia = keySplitted[1].match(/\d/g).join("");
      arrayDiasInclusoesAutorizadasEmValues.push(dia);
    }
  }

  arrayDiasInclusoesAutorizadasEmValues = [
    ...new Set(arrayDiasInclusoesAutorizadasEmValues),
  ];

  return erro;
};

const CAMPOS_DEPENDENTES_DA_FREQUENCIA = [
  "refeicao",
  "sobremesa",
  "lanche",
  "repeticao",
];

const ehCampoDependenteDaFrequencia = (inputName) =>
  CAMPOS_DEPENDENTES_DA_FREQUENCIA.some((campo) => inputName.includes(campo));

const ehGrupoComNumeroDeAlunos = (location) =>
  location.state &&
  (location.state.grupo === "Programas e Projetos" ||
    escolaNaoPossuiAlunosRegulares(location.state.solicitacaoMedicaoInicial) ||
    location.state.periodoEspecifico);

const validarLancamentoAcimaDoDobroDaFrequencia = ({
  value,
  maxFrequencia,
}) => {
  if (Number(value) > 2 * maxFrequencia) {
    return "Lançamento maior que 2x a frequência de alunos no dia.";
  }
  return undefined;
};

const REGRAS_TABELA_ALIMENTACAO = [
  {
    condicao: ({
      location,
      rowName,
      dia,
      categoria,
      allValues,
      dadosValoresInclusoesAutorizadasState,
      existeAlteracaoAlimentacaoRPL,
      existeAlteracaoAlimentacaoLPR,
    }) =>
      location.state.grupo === "Programas e Projetos" &&
      `${rowName}__dia_${dia}__categoria_${categoria}` in
        dadosValoresInclusoesAutorizadasState &&
      Number(allValues[`${rowName}__dia_${dia}__categoria_${categoria}`]) >
        Number(
          dadosValoresInclusoesAutorizadasState[
            `${rowName}__dia_${dia}__categoria_${categoria}`
          ],
        ) &&
      !existeAlteracaoAlimentacaoLPR &&
      !existeAlteracaoAlimentacaoRPL &&
      !allValues[`observacoes__dia_${dia}__categoria_${categoria}`],
    resultado: ({
      rowName,
      dia,
      categoria,
      dadosValoresInclusoesAutorizadasState,
    }) =>
      `Número de alimentações é maior que a quantidade autorizada (${Number(
        dadosValoresInclusoesAutorizadasState[
          `${rowName}__dia_${dia}__categoria_${categoria}`
        ],
      )}). Corrija o apontamento.`,
  },
  {
    condicao: ({
      rowName,
      dia,
      categoria,
      value,
      location,
      dadosValoresInclusoesAutorizadasState,
    }) =>
      `${rowName}__dia_${dia}__categoria_${categoria}` ===
        `frequencia__dia_${dia}__categoria_${categoria}` &&
      Object.keys(dadosValoresInclusoesAutorizadasState).some((key) =>
        String(key).includes(`__dia_${dia}__categoria_${categoria}`),
      ) &&
      !(
        ["Mês anterior", "Mês posterior"].includes(value) || Number(value) > 0
      ) &&
      location.state.grupo !== "Programas e Projetos",
    resultado: ({ dia, value, location, validacaoDiaLetivo }) => {
      if (
        validacaoDiaLetivo(dia) &&
        (!value || (value && Number(value) !== 0))
      ) {
        return `Foi autorizada inclusão de alimentação ${
          location.state && location.state.grupo ? "contínua" : ""
        } nesta data. Informe a frequência de alunos.`;
      }
      return undefined;
    },
  },
  {
    condicao: ({
      value,
      maxFrequencia,
      inputName,
      dadosValoresInclusoesAutorizadasState,
    }) =>
      value &&
      !["Mês anterior", "Mês posterior"].includes(value) &&
      [NaN].includes(maxFrequencia) &&
      ehCampoDependenteDaFrequencia(inputName) &&
      !inputName.includes("emergencial") &&
      !(inputName in dadosValoresInclusoesAutorizadasState),
    resultado: () => "Frequência acima inválida ou não preenchida.",
  },
  {
    condicao: ({
      inputName,
      location,
      dadosValoresInclusoesAutorizadasState,
      existeAlteracaoAlimentacaoRPL,
      existeAlteracaoAlimentacaoLPR,
    }) =>
      inputName in dadosValoresInclusoesAutorizadasState &&
      !escolaNaoPossuiAlunosRegulares(
        location.state.solicitacaoMedicaoInicial,
      ) &&
      !location.state.periodoEspecifico &&
      !existeAlteracaoAlimentacaoRPL &&
      !existeAlteracaoAlimentacaoLPR,
    resultado: ({
      rowName,
      dia,
      categoria,
      allValues,
      inputName,
      maxFrequencia,
      validacaoDiaLetivo,
      dadosValoresInclusoesAutorizadasState,
    }) => {
      if (
        validacaoDiaLetivo(dia) &&
        allValues[inputName] >
          maxFrequencia +
            Number(dadosValoresInclusoesAutorizadasState[inputName])
      ) {
        let msg = `Número máximo de alimentações foi excedido. Foi autorizada a inclusão de `;
        msg += `${dadosValoresInclusoesAutorizadasState[inputName]} alimentações neste dia. `;
        msg += `O lançamento deve considerar as alimentações do dia (até o limite dos frequentes) + as alimentações autorizadas.`;
        return msg;
      }
      if (!validacaoDiaLetivo(dia) && allValues[inputName] > maxFrequencia) {
        return `Número apontado de alimentação é maior que número de alunos frequentes. Ajuste o apontamento. `;
      } else if (
        validacaoDiaLetivo(dia) &&
        !(
          `${rowName}__dia_${dia}__categoria_${categoria}` in
          dadosValoresInclusoesAutorizadasState
        ) &&
        allValues[inputName] > maxFrequencia
      ) {
        return `Lançamento maior que a frequência de alunos no dia.`;
      }
      return undefined;
    },
  },
  {
    condicao: ({
      value,
      dia,
      categoria,
      allValues,
      inputName,
      existeAlteracaoAlimentacaoRPL,
    }) =>
      value &&
      existeAlteracaoAlimentacaoRPL &&
      inputName.includes("lanche") &&
      !inputName.includes("emergencial") &&
      (!allValues[`refeicao__dia_${dia}__categoria_${categoria}`] ||
        Number(allValues[`refeicao__dia_${dia}__categoria_${categoria}`]) ===
          0),
    resultado: validarLancamentoAcimaDoDobroDaFrequencia,
  },
  {
    condicao: ({
      value,
      dia,
      categoria,
      allValues,
      inputName,
      existeAlteracaoAlimentacaoLPR,
    }) =>
      value &&
      existeAlteracaoAlimentacaoLPR &&
      inputName.includes("refeicao") &&
      !inputName.includes("repeticao") &&
      (!allValues[`lanche__dia_${dia}__categoria_${categoria}`] ||
        Number(allValues[`lanche__dia_${dia}__categoria_${categoria}`]) ===
          0) &&
      (!allValues[`lanche_4h__dia_${dia}__categoria_${categoria}`] ||
        Number(allValues[`lanche_4h__dia_${dia}__categoria_${categoria}`]) ===
          0),
    resultado: validarLancamentoAcimaDoDobroDaFrequencia,
  },
  {
    condicao: ({ value, maxFrequencia, inputName }) =>
      value &&
      Number(value) > maxFrequencia &&
      (inputName.includes("refeicao") ||
        inputName.includes("sobremesa") ||
        inputName.includes("lanche")) &&
      !inputName.includes("repeticao") &&
      !inputName.includes("emergencial"),
    resultado: () => "Lançamento maior que a frequência de alunos no dia.",
  },
  {
    condicao: ({ value, maxFrequencia, inputName }) =>
      inputName.includes("repeticao") &&
      maxFrequencia === 0 &&
      Number(value) > 0,
    resultado: () => "Lançamento maior que a frequência de alunos no dia.",
  },
  {
    condicao: ({
      value,
      location,
      inputName,
      maxNumeroDeAlunos,
      maxMatriculados,
    }) =>
      value &&
      Number(value) >
        (ehGrupoComNumeroDeAlunos(location)
          ? maxNumeroDeAlunos
          : maxMatriculados) &&
      inputName.includes("frequencia"),
    resultado: ({ location }) => {
      if (location.state && ehGrupoRecreioNasFerias(location.state.grupo)) {
        return `A frequência não pode ser maior que o número de participantes.`;
      }
      const complemento = ehGrupoComNumeroDeAlunos(location)
        ? "em Número de Alunos"
        : "de alunos matriculados";
      return `A quantidade de alunos frequentes não pode ser maior do que a quantidade ${complemento}.`;
    },
  },
  {
    condicao: ({ escolaEhEMEBS, maxNumeroDeAlunos, value, inputName }) =>
      escolaEhEMEBS &&
      maxNumeroDeAlunos &&
      value &&
      inputName.includes("frequencia") &&
      !["Mês anterior", "Mês posterior"].includes(value),
    resultado: ({
      dia,
      categoria,
      value,
      alunosTabSelecionada,
      valoresPeriodosLancamentos,
      maxNumeroDeAlunos,
    }) => {
      const tabSelecionada = Object.entries(ALUNOS_EMEBS).filter(
        ([, v]) => v.key === alunosTabSelecionada,
      )[0][0];
      const infantilOuFundamentalParaFiltrar =
        tabSelecionada === "INFANTIL" ? "FUNDAMENTAL" : "INFANTIL";
      const objValorFrequenciaDaOutraTab = valoresPeriodosLancamentos.filter(
        (valor) =>
          valor.nome_campo === "frequencia" &&
          String(valor.dia) === String(dia) &&
          String(valor.categoria_medicao) === String(categoria) &&
          valor.infantil_ou_fundamental === infantilOuFundamentalParaFiltrar,
      )[0];
      if (
        objValorFrequenciaDaOutraTab &&
        Number(objValorFrequenciaDaOutraTab.valor) + Number(value) >
          maxNumeroDeAlunos
      ) {
        return "A quantidade somada de alunos frequentes no infantil e fundamental é maior que a quantidade de Número de Alunos.";
      }
      return undefined;
    },
  },
  {
    condicao: ({ value, location, inputName, maxMatriculados }) =>
      value &&
      location.state &&
      ehGrupoRecreioNasFerias(location.state.grupo) &&
      inputName.includes("frequencia") &&
      Number(value) > maxMatriculados,
    resultado: () =>
      `A frequência não pode ser maior que o número de participantes.`,
  },
  {
    condicao: ({
      nomeCategoria,
      rowName,
      dia,
      categoria,
      allValues,
      alteracoesLancheEmergencialAutorizadas,
      permissoesLancamentosEspeciaisPorDia,
    }) =>
      nomeCategoria === "ALIMENTAÇÃO" &&
      campoLancheEmergencialAutorizadoTipoAlimentacaoComApontamentoSemObservacao(
        rowName,
        dia,
        categoria,
        allValues,
        alteracoesLancheEmergencialAutorizadas,
        permissoesLancamentosEspeciaisPorDia,
      ),
    resultado: () => WARNING_LANCHE_EMERGENCIAL_AUTORIZADO,
  },
];

export const validacoesTabelaAlimentacao = (
  rowName,
  dia,
  categoria,
  value,
  allValues,
  dadosValoresInclusoesAutorizadasState,
  suspensoesAutorizadas,
  alteracoesAlimentacaoAutorizadas,
  alteracoesLancheEmergencialAutorizadas,
  permissoesLancamentosEspeciaisPorDia,
  validacaoDiaLetivo,
  location,
  feriadosNoMes,
  valoresPeriodosLancamentos,
  escolaEhEMEBS,
  alunosTabSelecionada,
  nomeCategoria,
) => {
  const maxFrequencia = Number(
    allValues[`frequencia__dia_${dia}__categoria_${categoria}`],
  );
  const inputName = `${rowName}__dia_${dia}__categoria_${categoria}`;

  if (
    location.state &&
    location.state.grupo === "Programas e Projetos" &&
    value &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    [NaN].includes(maxFrequencia) &&
    ehCampoDependenteDaFrequencia(inputName)
  ) {
    return "Frequência acima inválida ou não preenchida.";
  }

  const existeAlteracaoAlimentacaoRPL = existeAlteracaoRPL(
    alteracoesAlimentacaoAutorizadas,
    dia,
  );
  const existeAlteracaoAlimentacaoLPR = existeAlteracaoLPR(
    alteracoesAlimentacaoAutorizadas,
    dia,
  );

  const prefixo = location.state.recreioNasFerias
    ? "participantes"
    : "matriculados";

  const maxMatriculados = Number(
    allValues[`${prefixo}__dia_${dia}__categoria_${categoria}`],
  );

  const maxNumeroDeAlunos = Number(
    allValues[`numero_de_alunos__dia_${dia}__categoria_${categoria}`],
  );

  const contexto = {
    rowName,
    dia,
    categoria,
    value,
    allValues,
    dadosValoresInclusoesAutorizadasState,
    alteracoesLancheEmergencialAutorizadas,
    permissoesLancamentosEspeciaisPorDia,
    validacaoDiaLetivo,
    location,
    valoresPeriodosLancamentos,
    escolaEhEMEBS,
    alunosTabSelecionada,
    nomeCategoria,
    maxFrequencia,
    inputName,
    existeAlteracaoAlimentacaoRPL,
    existeAlteracaoAlimentacaoLPR,
    maxMatriculados,
    maxNumeroDeAlunos,
  };

  const regraAplicavel = REGRAS_TABELA_ALIMENTACAO.find((regra) =>
    regra.condicao(contexto),
  );
  return regraAplicavel ? regraAplicavel.resultado(contexto) : undefined;
};

const validaFrequenciaDietasEscolaSemAlunosRegulares = (
  location,
  categoria,
  dia,
  value,
  rowName,
  medicaoUuid,
  maxDietasAutorizadas,
) => {
  if (rowName !== "frequencia") return false;
  if (ehGrupoRecreioNasFerias(location.state.grupo)) {
    return false;
  }

  const totalFrequencia = location.state.frequenciasDietasEscolaSemAlunoRegular
    .filter(
      (campoFrequencia) =>
        campoFrequencia.categoria_medicao === categoria &&
        Number(campoFrequencia.dia) === Number(dia) &&
        campoFrequencia.medicao_uuid !== medicaoUuid,
    )
    .reduce(function (total, cf) {
      return total + Number(cf.valor);
    }, 0);
  if (
    maxDietasAutorizadas !== 0 &&
    Number(value) + totalFrequencia > maxDietasAutorizadas
  ) {
    return "Quantidade de dietas especiais autorizadas foi excedida";
  }
  return false;
};

const somarAlunosPorAlimentacao = (inclusoes, dia, alimentacao) => {
  return inclusoes
    .filter(
      (i) =>
        i.dia === dia &&
        i.alimentacoes
          .split(",")
          .map((s) => s.trim())
          .includes(alimentacao),
    )
    .reduce((acc, item) => acc + (item.numero_alunos || 0), 0);
};

const MENSAGEM_ALIMENTACOES_LANCHE_EXCEDIDAS =
  "O número máximo de alimentações foi excedido. É preciso subtrair o aluno com Dieta Especial Autorizada do apontamento de Lanche na planilha de Alimentação.";

const semAlteracaoRPLNoDia = (alteracoesAlimentacaoAutorizadas, dia) =>
  !alteracoesAlimentacaoAutorizadas ||
  alteracoesAlimentacaoAutorizadas.length === 0 ||
  alteracoesAlimentacaoAutorizadas.filter(
    (alteracao) => alteracao.dia === dia && alteracao.motivo.includes("RPL"),
  ).length === 0;

const exigeFrequenciaPorInclusaoNaDieta = ({
  rowName,
  dia,
  categoria,
  value,
  allValues,
  validacaoDiaLetivo,
  dadosValoresInclusoesAutorizadasState,
  inclusoesAutorizadas,
  maxDietasAutorizadas,
  alimentacoesDoDia,
  EH_INCLUSAO_SOMENTE_SOBREMESA,
  ehProgramasEProjetos,
}) =>
  rowName === "frequencia" &&
  Object.keys(dadosValoresInclusoesAutorizadasState).some((key) =>
    String(key).includes(`__dia_${dia}__categoria_${categoria}`),
  ) &&
  !(["Mês anterior", "Mês posterior"].includes(value) || Number(value) > 0) &&
  alimentacoesDoDia.some((ali) => allValues[ali]) &&
  !EH_INCLUSAO_SOMENTE_SOBREMESA &&
  !ehProgramasEProjetos &&
  validacaoDiaLetivo(dia) &&
  ((maxDietasAutorizadas !== 0 && !value) || (value && Number(value) !== 0)) &&
  alimentacoesDoDia
    .map((ali_dia) => ali_dia.split("__dia")[0])
    .some((item) =>
      item.includes(
        inclusoesAutorizadas
          .find((inc) => inc.dia === dia)
          .alimentacoes.split(", "),
      ),
    );

const REGRAS_TABELAS_DIETAS = [
  {
    condicao: ({
      value,
      maxFrequencia,
      inputName,
      existeAlteracaoAlimentacaoRPL,
    }) =>
      value &&
      Number(value) > maxFrequencia &&
      (((inputName.includes("lanche_4h") || inputName.includes("lanche")) &&
        !existeAlteracaoAlimentacaoRPL) ||
        inputName.includes("refeicao")),
    resultado: () =>
      "A quantidade não pode ser maior do que a quantidade inserida em Frequência.",
  },
  {
    condicao: ({
      value,
      inputName,
      maxFrequenciaAlimentacao,
      somaDosValoresPorCampo,
    }) =>
      value &&
      Number(value) > 0 &&
      somaDosValoresPorCampo("refeicao") > maxFrequenciaAlimentacao &&
      inputName.includes("refeicao"),
    resultado: () =>
      "O número máximo de alimentações foi excedido. É preciso subtrair o aluno com Dieta Especial Autorizada do apontamento de Refeição na planilha de Alimentação.",
  },
  {
    condicao: ({
      value,
      dia,
      inputName,
      alteracoesAlimentacaoAutorizadas,
      maxFrequenciaAlimentacao,
      quantidadeLancheInclusaoAutorizadoNoDia,
      ehProgramasEProjetos,
      somaDosValoresPorCampo,
    }) =>
      value &&
      Number(value) !== 0 &&
      somaDosValoresPorCampo("lanche") >
        maxFrequenciaAlimentacao +
          (ehProgramasEProjetos
            ? 0
            : quantidadeLancheInclusaoAutorizadoNoDia) &&
      inputName.includes("lanche") &&
      !inputName.includes("_4h") &&
      semAlteracaoRPLNoDia(alteracoesAlimentacaoAutorizadas, dia),
    resultado: () => MENSAGEM_ALIMENTACOES_LANCHE_EXCEDIDAS,
  },
  {
    condicao: ({
      value,
      dia,
      inputName,
      alteracoesAlimentacaoAutorizadas,
      maxFrequenciaAlimentacao,
      quantidadeLanche4hInclusaoAutorizadoNoDia,
      ehProgramasEProjetos,
      somaDosValoresPorCampo,
    }) =>
      value &&
      Number(value) !== 0 &&
      somaDosValoresPorCampo("lanche_4h") >
        maxFrequenciaAlimentacao +
          (ehProgramasEProjetos
            ? 0
            : quantidadeLanche4hInclusaoAutorizadoNoDia) &&
      inputName.includes("lanche_4h") &&
      semAlteracaoRPLNoDia(alteracoesAlimentacaoAutorizadas, dia),
    resultado: () => MENSAGEM_ALIMENTACOES_LANCHE_EXCEDIDAS,
  },
  {
    condicao: ({ value, maxFrequencia, inputName }) =>
      value &&
      !["Mês anterior", "Mês posterior"].includes(value) &&
      [NaN].includes(maxFrequencia) &&
      (inputName.includes("lanche_4h") ||
        inputName.includes("lanche") ||
        inputName.includes("refeicao")),
    resultado: () => "Frequência acima inválida ou não preenchida.",
  },
  {
    condicao: ({
      value,
      categoria,
      location,
      inputName,
      idCategoriaAlimentacao,
      totalLanchesDieta,
    }) =>
      inputName.includes("frequencia") &&
      !location.state.periodo?.includes("INTEGRAL") &&
      !location.state.recreioNasFerias &&
      categoria !== idCategoriaAlimentacao &&
      value &&
      totalLanchesDieta &&
      Number(value) < totalLanchesDieta,
    resultado: () => "Quantidade de dietas especiais autorizadas foi excedida.",
  },
  {
    condicao: ({
      value,
      rowName,
      existeAlteracaoAlimentacaoRPL,
      maxFrequenciaAlimentacao,
      quantidadeLancheInclusaoAutorizadoNoDia,
      quantidadeLanche4hInclusaoAutorizadoNoDia,
      somaDosValoresPorCampo,
    }) =>
      value &&
      Number(value) !== 0 &&
      ((somaDosValoresPorCampo("lanche") >
        (existeAlteracaoAlimentacaoRPL
          ? maxFrequenciaAlimentacao * 2
          : maxFrequenciaAlimentacao +
            quantidadeLancheInclusaoAutorizadoNoDia) &&
        rowName === "lanche") ||
        (somaDosValoresPorCampo("lanche_4h") >
          (existeAlteracaoAlimentacaoRPL
            ? maxFrequenciaAlimentacao * 2
            : maxFrequenciaAlimentacao +
              quantidadeLanche4hInclusaoAutorizadoNoDia) &&
          rowName === "lanche_4h")),
    resultado: () => MENSAGEM_ALIMENTACOES_LANCHE_EXCEDIDAS,
  },
  {
    condicao: ({
      value,
      dia,
      categoria,
      allValues,
      inputName,
      existeAlteracaoAlimentacaoRPL,
    }) =>
      value &&
      existeAlteracaoAlimentacaoRPL &&
      inputName.includes("lanche") &&
      !inputName.includes("emergencial") &&
      (!allValues[`refeicao__dia_${dia}__categoria_${categoria}`] ||
        Number(allValues[`refeicao__dia_${dia}__categoria_${categoria}`]) ===
          0),
    resultado: ({ value, maxFrequencia }) => {
      if (Number(value) > 2 * maxFrequencia) {
        return "Lançamento maior que 2x a frequência de alunos desta dieta no dia.";
      }
      return undefined;
    },
  },
  {
    condicao: ({ value, maxFrequencia, inputName }) =>
      value &&
      Number(value) > maxFrequencia &&
      (inputName.includes("refeicao") ||
        inputName.includes("sobremesa") ||
        inputName.includes("lanche")) &&
      !inputName.includes("repeticao") &&
      !inputName.includes("emergencial"),
    resultado: () => "Lançamento maior que a frequência de alunos no dia.",
  },
];

export const validacoesTabelasDietas = ({
  categoriasDeMedicao,
  rowName,
  dia,
  categoria,
  value,
  allValues,
  location,
  medicaoUuid,
  validacaoDiaLetivo,
  dadosValoresInclusoesAutorizadasState,
  inclusoesAutorizadas,
  alteracoesAlimentacaoAutorizadas,
}) => {
  const idCategoriaAlimentacao = categoriasDeMedicao.find((categoria) =>
    categoria.nome.includes("ALIMENTAÇÃO"),
  ).id;

  const maxDietasAutorizadas = Number(
    allValues[`dietas_autorizadas__dia_${dia}__categoria_${categoria}`],
  );
  const maxFrequencia = Number(
    allValues[`frequencia__dia_${dia}__categoria_${categoria}`],
  );
  const maxFrequenciaAlimentacao = Number(
    allValues[`frequencia__dia_${dia}__categoria_${idCategoriaAlimentacao}`],
  );
  const quantidadeLancheInclusaoAutorizadoNoDia = somarAlunosPorAlimentacao(
    inclusoesAutorizadas,
    dia,
    "lanche",
  );
  const quantidadeLanche4hInclusaoAutorizadoNoDia = somarAlunosPorAlimentacao(
    inclusoesAutorizadas,
    dia,
    "lanche_4h",
  );

  const lanche_4h_value = Number(
    allValues[`lanche_4h__dia_${dia}__categoria_${categoria}`],
  );
  const lanche_value = Number(
    allValues[`lanche__dia_${dia}__categoria_${categoria}`],
  );
  const existeAlteracaoAlimentacaoRPL = existeAlteracaoRPL(
    alteracoesAlimentacaoAutorizadas,
    dia,
  );

  const totalLanchesDieta = lanche_4h_value + lanche_value;
  const inputName = `${rowName}__dia_${dia}__categoria_${categoria}`;

  const alimentacoesDoDia = Object.keys(allValues).filter(
    (key) =>
      String(key).includes(`dia_${dia}__categoria_${categoria}`) &&
      !String(key).includes("numero_de_alunos") &&
      !String(key).includes("frequencia"),
  );

  const EH_INCLUSAO_SOMENTE_SOBREMESA =
    inclusoesAutorizadas.length &&
    inclusoesAutorizadas.every((i) => i.alimentacoes === "sobremesa");

  const somaDosValoresPorCampo = (campo) =>
    categoriasDeMedicao.reduce((total, categoria) => {
      const valor = Number(
        allValues[`${campo}__dia_${dia}__categoria_${categoria.id}`],
      );
      return total + (isNaN(valor) ? 0 : valor);
    }, 0);

  const ehProgramasEProjetos = location.state.grupo === "Programas e Projetos";

  const contexto = {
    rowName,
    dia,
    categoria,
    value,
    allValues,
    location,
    validacaoDiaLetivo,
    dadosValoresInclusoesAutorizadasState,
    inclusoesAutorizadas,
    alteracoesAlimentacaoAutorizadas,
    idCategoriaAlimentacao,
    maxDietasAutorizadas,
    maxFrequencia,
    maxFrequenciaAlimentacao,
    quantidadeLancheInclusaoAutorizadoNoDia,
    quantidadeLanche4hInclusaoAutorizadoNoDia,
    existeAlteracaoAlimentacaoRPL,
    totalLanchesDieta,
    inputName,
    alimentacoesDoDia,
    EH_INCLUSAO_SOMENTE_SOBREMESA,
    somaDosValoresPorCampo,
    ehProgramasEProjetos,
  };

  if (exigeFrequenciaPorInclusaoNaDieta(contexto)) {
    return `Foi autorizada inclusão de alimentação ${
      location.state && location.state.grupo ? "contínua" : ""
    } nesta data. Informe a frequência de alunos.`;
  }
  if (
    value &&
    Number(value) > maxDietasAutorizadas &&
    inputName.includes("frequencia")
  ) {
    return "A quantidade de alunos frequentes não pode ser maior do que a quantidade de alunos com dietas autorizadas.";
  }
  const regraAplicavel = REGRAS_TABELAS_DIETAS.find((regra) =>
    regra.condicao(contexto),
  );
  if (regraAplicavel) {
    return regraAplicavel.resultado(contexto);
  }
  if (
    escolaNaoPossuiAlunosRegulares(location.state.solicitacaoMedicaoInicial) ||
    location.state.periodoEspecifico
  ) {
    return validaFrequenciaDietasEscolaSemAlunosRegulares(
      location,
      categoria,
      dia,
      value,
      rowName,
      medicaoUuid,
      maxDietasAutorizadas,
    );
  }
  return undefined;
};

export const validacoesTabelaEtecAlimentacao = (
  rowName,
  dia,
  categoria,
  value,
  allValues,
  validacaoDiaLancamentoETEC,
  validacaoSemana,
) => {
  const maxNumeroAlunos = Number(
    allValues[`numero_de_alunos__dia_${dia}__categoria_${categoria}`],
  );
  const maxFrequencia = Number(
    allValues[`frequencia__dia_${dia}__categoria_${categoria}`],
  );
  const inputName = `${rowName}__dia_${dia}__categoria_${categoria}`;
  if (
    rowName === "frequencia" &&
    !allValues[`frequencia__dia_${dia}__categoria_${categoria}`] &&
    allValues[`numero_de_alunos__dia_${dia}__categoria_${categoria}`] &&
    validacaoDiaLancamentoETEC(dia, categoria) &&
    !validacaoSemana(dia)
  ) {
    return "Há solicitação de alimentação autorizada para esta data. Insira o número de frequentes.";
  }
  if (
    value &&
    Number(value) > maxNumeroAlunos &&
    inputName.includes("frequencia")
  ) {
    return "O número de frequentes não pode ser maior que o número de autorizados.";
  } else if (
    value &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    ((maxFrequencia !== 0 && !maxFrequencia) ||
      [NaN].includes(maxFrequencia)) &&
    !inputName.includes("numero_de_alunos") &&
    !inputName.includes("frequencia")
  ) {
    return "Frequência acima inválida ou não preenchida.";
  } else if (
    value &&
    Number(value) > maxFrequencia &&
    !inputName.includes("numero_de_alunos") &&
    !inputName.includes("repeticao")
  ) {
    return "A quantidade não pode ser maior do que a quantidade inserida em Frequência.";
  }
  return undefined;
};

export const exibeTooltipInclusoesAutorizadasComZero = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  inclusoesAutorizadas,
  ehProgramasEProjetosLocation = false,
  alteracoesAlimentacaoAutorizadas = null,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];

  const existeAlteracaoAlimentacaoRPL = existeAlteracaoRPL(
    alteracoesAlimentacaoAutorizadas,
    column.dia,
  );
  const existeAlteracaoAlimentacaoLPR = existeAlteracaoLPR(
    alteracoesAlimentacaoAutorizadas,
    column.dia,
  );

  return (
    !ehProgramasEProjetosLocation &&
    !existeAlteracaoAlimentacaoRPL &&
    !existeAlteracaoAlimentacaoLPR &&
    inclusoesAutorizadas.some(
      (inclusao) => column.dia === String(inclusao.dia),
    ) &&
    categoria.nome === "ALIMENTAÇÃO" &&
    !row.name.includes("repeticao") &&
    value &&
    Number(value) === 0 &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    !formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ]
  );
};

export const exibirTooltipSuspensoesAutorizadas = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  suspensoesAutorizadas,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    categoria.nome === "ALIMENTAÇÃO" &&
    value &&
    Number(value) > 0 &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    suspensoesAutorizadas &&
    suspensoesAutorizadas.filter(
      (suspensao) =>
        suspensao.dia === column.dia &&
        suspensao.alimentacoes.includes(row.name),
    ).length > 0 &&
    !formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ]
  );
};

export const exibirTooltipRPLAutorizadas = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  alteracoesAlimentacaoAutorizadas,
  value_,
) => {
  const value =
    value_ ??
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];
  return (
    value &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    Number(value) > 0 &&
    alteracoesAlimentacaoAutorizadas &&
    alteracoesAlimentacaoAutorizadas.filter(
      (alteracao) =>
        alteracao.dia === column.dia && alteracao.motivo.includes("RPL"),
    ).length > 0 &&
    row.name.includes("refeicao") &&
    !row.name.includes("repeticao") &&
    !formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ]
  );
};

export const exibirTooltipFrequenciaAlimentacaoZeroESemObservacao = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  categoriasDeMedicao,
  value_,
) => {
  const categoriaAlimentacao = categoriasDeMedicao.find((c) =>
    c.nome.includes("ALIMENTAÇÃO"),
  );
  const frequenciaAlimentacao =
    formValuesAtualizados[
      `frequencia__dia_${column.dia}__categoria_${categoriaAlimentacao.id}`
    ];
  const value =
    value_ ??
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    value &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    Number(value) !== 0 &&
    categoria.nome.includes("DIETA") &&
    frequenciaAlimentacao &&
    Number(frequenciaAlimentacao) === 0 &&
    row.name !== "dietas_autorizadas" &&
    !formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ]
  );
};

const MESES_ADJACENTES = ["Mês anterior", "Mês posterior"];

const valorDietaPositivo = (value) =>
  Boolean(value && !MESES_ADJACENTES.includes(value) && Number(value) > 0);

const ehCampoEmEdicao = (
  { currentRow, currentColumn, currentCategoria },
  campoDieta,
  dia,
  categoriaDieta,
) =>
  currentRow &&
  currentColumn &&
  currentCategoria &&
  currentRow.name === campoDieta.name &&
  currentColumn.dia === dia &&
  currentCategoria.id === categoriaDieta.id;

const obterValorCampoDieta = (
  formValuesAtualizados,
  value_,
  edicaoAtual,
  campoDieta,
  dia,
  categoriaDieta,
) =>
  ehCampoEmEdicao(edicaoAtual, campoDieta, dia, categoriaDieta)
    ? value_
    : formValuesAtualizados[
        `${campoDieta.name}__dia_${dia}__categoria_${categoriaDieta.id}`
      ];

const existeDietaPositivaNoDia = (
  dia,
  formValuesAtualizados,
  categoriasDieta,
  camposDieta,
  value_,
  edicaoAtual,
) => {
  for (const categoriaDieta of categoriasDieta) {
    const temObservacao =
      formValuesAtualizados[
        `observacoes__dia_${dia}__categoria_${categoriaDieta.id}`
      ];

    if (temObservacao) {
      continue;
    }

    for (const campoDieta of camposDieta) {
      const value = obterValorCampoDieta(
        formValuesAtualizados,
        value_,
        edicaoAtual,
        campoDieta,
        dia,
        categoriaDieta,
      );

      if (valorDietaPositivo(value)) {
        return true;
      }
    }
  }

  return false;
};

/**
 * Verifica se existe algum campo de dieta com valor maior que zero em dias onde
 * a frequência de alimentação é zero e sem observação registrada.
 *
 * Esta função percorre todos os dias da semana e todas as categorias de dieta,
 * validando se há inconsistências entre os lançamentos de dieta e a frequência
 * de alimentação. Utiliza o valor em tempo real (value_) para o campo sendo editado
 * e os valores salvos (formValuesAtualizados) para os demais campos.
 *
 * @param {Object} formValuesAtualizados - Objeto com todos os valores do formulário
 * @param {Array} categoriasDeMedicao - Lista de categorias de medição disponíveis
 * @param {Array} weekColumns - Colunas representando os dias da semana atual
 * @param {Array} tabelaDietaRows - Linhas da tabela de dieta comum
 * @param {Array} tabelaDietaEnteralRows - Linhas da tabela de dieta enteral
 * @param {string|number} value_ - Valor em tempo real do campo sendo editado
 * @param {Object} currentRow - Row do campo sendo editado (opcional)
 * @param {Object} currentColumn - Column do campo sendo editado (opcional)
 * @param {Object} currentCategoria - Categoria do campo sendo editado (opcional)
 * @returns {boolean} true se encontrar algum campo com valor > 0, frequência = 0 e sem observação
 */
export const existeAlgumCampoComFrequenciaAlimentacaoZeroESemObservacao = (
  formValuesAtualizados,
  categoriasDeMedicao,
  weekColumns,
  tabelaDietaRows,
  tabelaDietaEnteralRows,
  value_,
  currentRow = null,
  currentColumn = null,
  currentCategoria = null,
) => {
  if (!formValuesAtualizados || !categoriasDeMedicao || !weekColumns) {
    return false;
  }

  const categoriaAlimentacao = categoriasDeMedicao.find((c) =>
    c.nome.includes("ALIMENTAÇÃO"),
  );
  const categoriasDieta = categoriasDeMedicao.filter((c) =>
    c.nome.includes("DIETA"),
  );

  if (!categoriaAlimentacao || !categoriasDieta.length) {
    return false;
  }

  const camposDieta = [
    ...(tabelaDietaRows || []).filter(
      (row) => row.name !== "dietas_autorizadas",
    ),
    ...(tabelaDietaEnteralRows || []).filter(
      (row) => row.name !== "dietas_autorizadas",
    ),
  ];

  const edicaoAtual = { currentRow, currentColumn, currentCategoria };

  for (const column of weekColumns) {
    const dia = column.dia;

    const frequenciaAlimentacao =
      formValuesAtualizados[
        `frequencia__dia_${dia}__categoria_${categoriaAlimentacao.id}`
      ];

    if (!frequenciaAlimentacao || Number(frequenciaAlimentacao) !== 0) {
      continue;
    }

    if (
      existeDietaPositivaNoDia(
        dia,
        formValuesAtualizados,
        categoriasDieta,
        camposDieta,
        value_,
        edicaoAtual,
      )
    ) {
      return true;
    }
  }

  return false;
};

export const exibirTooltipLPRAutorizadas = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  alteracoesAlimentacaoAutorizadas,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    categoria.nome === "ALIMENTAÇÃO" &&
    value &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    Number(value) > 0 &&
    alteracoesAlimentacaoAutorizadas &&
    alteracoesAlimentacaoAutorizadas.filter(
      (alteracao) =>
        alteracao.dia === column.dia && alteracao.motivo.includes("LPR"),
    ).length > 0 &&
    row.name.includes("lanche") &&
    !row.name.includes("emergencial")
  );
};

export const calcularSomaKitLanches = (kitLanchesAutorizadas, dia) => {
  if (!kitLanchesAutorizadas) return 0;
  return kitLanchesAutorizadas
    .filter((kit) => kit.dia === dia)
    .reduce((total, kitLanche) => total + parseInt(kitLanche.numero_alunos), 0);
};

const validarCondicoesBase = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  value,
  ignorarObservacoes = false,
) => {
  const temObservacoes =
    formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    value &&
    categoria.nome.includes("SOLICITAÇÕES") &&
    (ignorarObservacoes || !temObservacoes) &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    row.name.includes("kit_lanche")
  );
};

const exibirTooltipQtdKitLancheComOperador = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  kitLanchesAutorizadas,
  value_ = undefined,
  ehChangeInput = false,
  operador,
  ignorarObservacoes = false,
) => {
  const value = ehChangeInput
    ? value_
    : formValuesAtualizados[
        `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
      ];

  const soma = calcularSomaKitLanches(kitLanchesAutorizadas, column.dia);

  const primeiraCondicao =
    validarCondicoesBase(
      formValuesAtualizados,
      row,
      column,
      categoria,
      value,
      ignorarObservacoes,
    ) && operador(soma, Number(value));

  const segundaCondicao = !value && row.name.includes("kit_lanche") && soma > 0;
  const menor = (a, b) => a < b;

  if (operador.toString() === menor.toString()) {
    return value && (primeiraCondicao || segundaCondicao);
  } else {
    return primeiraCondicao || segundaCondicao;
  }
};

export const exibirTooltipQtdKitLancheDiferenteSolAlimentacoesAutorizadas = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  kitLanchesAutorizadas,
  value_ = undefined,
  ehChangeInput = false,
) =>
  exibirTooltipQtdKitLancheComOperador(
    formValuesAtualizados,
    row,
    column,
    categoria,
    kitLanchesAutorizadas,
    value_,
    ehChangeInput,
    (a, b) => a !== b,
    false,
  );

export const exibirTooltipQtdKitLancheMenorSolAlimentacoesAutorizadas = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  kitLanchesAutorizadas,
  value_ = undefined,
  ehChangeInput = false,
) =>
  exibirTooltipQtdKitLancheComOperador(
    formValuesAtualizados,
    row,
    column,
    categoria,
    kitLanchesAutorizadas,
    value_,
    ehChangeInput,
    (a, b) => a > b,
    false,
  );

export const campoComKitLancheAutorizadoMenorQueSolicitadoESemObservacaoOuMaiorQueOSolicitado =
  (
    formValuesAtualizados,
    kitLanchesAutorizadas,
    diasDaSemanaSelecionada,
    categoria,
    column,
    value,
    row,
  ) => {
    if (categoria.nome !== "SOLICITAÇÕES DE ALIMENTAÇÃO") return false;
    if (row.name !== "kit_lanche") return false;
    let erro = false;

    for (let diaDaSemana of diasDaSemanaSelecionada) {
      let dia = diaDaSemana.dia;
      const soma = calcularSomaKitLanches(kitLanchesAutorizadas, dia);
      if (soma) {
        let valorCampoKitLanche =
          column.dia === dia
            ? value
            : Number(
                formValuesAtualizados[
                  `kit_lanche__dia_${dia}__categoria_${categoria.id}`
                ],
              );
        if (
          (!formValuesAtualizados[
            `observacoes__dia_${dia}__categoria_${categoria.id}`
          ] &&
            valorCampoKitLanche < soma) ||
          valorCampoKitLanche > soma
        ) {
          erro = true;
        }
      }
    }

    return erro;
  };

export const exibirTooltipKitLancheSolAlimentacoes = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  kitLanchesAutorizadas,
  value_ = undefined,
  ehChangeInput = false,
) => {
  if (!value_ && ehChangeInput) return false;
  const value = ehChangeInput
    ? value_
    : formValuesAtualizados[
        `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
      ];

  const campoBloqueado =
    value &&
    categoria.nome.includes("SOLICITAÇÕES") &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    (kitLanchesAutorizadas || []).filter((kit) => kit.dia === column.dia)
      .length === 0 &&
    row.name.includes("kit_lanche");
  return campoBloqueado;
};

export const exibirTooltipQtdLancheEmergencialDiferenteSolAlimentacoesAutorizadas =
  (
    formValuesAtualizados,
    row,
    column,
    categoria,
    alteracoesAlimentacaoAutorizadas,
  ) => {
    const value =
      formValuesAtualizados[
        `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
      ];
    return (
      (value &&
        categoria.nome.includes("SOLICITAÇÕES") &&
        !formValuesAtualizados[
          `observacoes__dia_${column.dia}__categoria_${categoria.id}`
        ] &&
        !["Mês anterior", "Mês posterior"].includes(value) &&
        alteracoesAlimentacaoAutorizadas &&
        alteracoesAlimentacaoAutorizadas
          .filter((alteracao) => alteracao.dia === column.dia)
          .reduce(function (total, alteracaoAlimentacao) {
            return total + parseInt(alteracaoAlimentacao.numero_alunos);
          }, 0) !== Number(value) &&
        row.name.includes("lanche_emergencial")) ||
      (!value &&
        row.name.includes("lanche_emergencial") &&
        alteracoesAlimentacaoAutorizadas &&
        alteracoesAlimentacaoAutorizadas
          .filter((alteracao) => alteracao.dia === column.dia)
          .reduce(function (total, alteracaoAlimentacao) {
            return total + parseInt(alteracaoAlimentacao.numero_alunos);
          }, 0) > 0)
    );
  };

export const exibirTooltipLancheEmergencialNaoAutorizado = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  alteracoesAlimentacaoAutorizadas,
  diasLancheEmergencialDiarioAtivo = [],
  value_ = undefined,
  ehChangeInput = false,
) => {
  if (!value_ && ehChangeInput) return false;
  const value = ehChangeInput
    ? value_
    : formValuesAtualizados[
        `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
      ];
  const temLancheEmergencialDiarioAtivoNoDia =
    diasLancheEmergencialDiarioAtivo.includes(
      String(column.dia).padStart(2, "0"),
    );

  return (
    value &&
    !formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ] &&
    categoria.nome.includes("SOLICITAÇÕES") &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    !temLancheEmergencialDiarioAtivoNoDia &&
    alteracoesAlimentacaoAutorizadas.filter(
      (alteracao) => alteracao.dia === column.dia,
    ).length === 0 &&
    row.name.includes("lanche_emergencial")
  );
};

export const exibirTooltipLancheEmergencialAutorizado = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  alteracoesAlimentacaoAutorizadas,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    (!value || Number(value) === 0) &&
    !formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ] &&
    categoria.nome.includes("SOLICITAÇÕES") &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    row.name.includes("lanche_emergencial") &&
    alteracoesAlimentacaoAutorizadas.filter(
      (alteracao) => alteracao.dia === column.dia,
    ).length > 0
  );
};

export const exibirTooltipLancheEmergencialAutorizadoTipoAlimentacao = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  alteracoesLancheEmergencialAutorizadas,
  permissoesLancamentosEspeciaisPorDia,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];
  const temObservacao =
    formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    categoria.nome === "ALIMENTAÇÃO" &&
    !temObservacao &&
    !campoTemValorPreenchido(value) &&
    !ehValorZeroDigitado(value) &&
    slotEhLancheEmergencialAutorizadoTipoAlimentacao(
      row.name,
      column.dia,
      alteracoesLancheEmergencialAutorizadas,
      permissoesLancamentosEspeciaisPorDia,
    )
  );
};

export const exibirTooltipLancheEmergencialZeroAutorizado = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  alteracoesAlimentacaoAutorizadas,
  validacaoDiaLetivo,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    !formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ] &&
    categoria.nome.includes("SOLICITAÇÕES") &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    row.name.includes("lanche_emergencial") &&
    alteracoesAlimentacaoAutorizadas.filter(
      (alteracao) => alteracao.dia === column.dia,
    ).length > 0 &&
    validacaoDiaLetivo(column.dia) &&
    value &&
    Number(value) === 0
  );
};

export const exibirTooltipLancheEmergencialZeroAutorizadoJustificado = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  alteracoesAlimentacaoAutorizadas,
  validacaoDiaLetivo,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ] &&
    categoria.nome.includes("SOLICITAÇÕES") &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    row.name.includes("lanche_emergencial") &&
    alteracoesAlimentacaoAutorizadas.filter(
      (alteracao) => alteracao.dia === column.dia,
    ).length > 0 &&
    validacaoDiaLetivo(column.dia) &&
    value &&
    Number(value) === 0
  );
};

export const exibirTooltipFrequenciaZeroTabelaEtec = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  ehGrupoETECUrlParam,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    value &&
    ehGrupoETECUrlParam &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    Number(value) === 0 &&
    row.name === "frequencia"
  );
};

export const exibirTooltipLancheEmergTabelaEtec = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  ehGrupoETECUrlParam,
  inclusoesEtecAutorizadas,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    value &&
    Number(value) > 0 &&
    ehGrupoETECUrlParam &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    (row.name.includes("refeicao") ||
      row.name.includes("repeticao_refeicao") ||
      row.name.includes("sobremesa") ||
      row.name.includes("repeticao_sobremesa") ||
      row.name.includes("repeticao_2_sobremesa")) &&
    inclusoesEtecAutorizadas
      .filter((inc) => inc.dia === column.dia)[0]
      .alimentacoes.includes("lanche_emergencial")
  );
};

export const exibirTooltipRepeticao = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  diasSobremesaDoce,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];
  const maxRefeicao =
    formValuesAtualizados[
      `refeicao__dia_${column.dia}__categoria_${categoria.id}`
    ];
  const maxSobremesa =
    formValuesAtualizados[
      `sobremesa__dia_${column.dia}__categoria_${categoria.id}`
    ];
  const ehDiaSobremesaDoce = diasSobremesaDoce?.some(
    (data) => data.slice(-2) === column.dia,
  );

  return (
    !ehDiaSobremesaDoce &&
    value &&
    Number(value) > 0 &&
    !["Mês anterior", "Mês posterior"].includes(value) &&
    (!!(
      row.name.includes("repeticao_refeicao") &&
      (!maxRefeicao ||
        (Number(maxRefeicao) && Number(value) > Number(maxRefeicao)))
    ) ||
      !!(
        (row.name.includes("repeticao_sobremesa") ||
          row.name.includes("repeticao_2_sobremesa")) &&
        (!maxSobremesa ||
          (Number(maxSobremesa) && Number(value) > Number(maxSobremesa)))
      ))
  );
};

export const exibirTooltipPadraoRepeticaoDiasSobremesaDoce = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  diasSobremesaDoce,
  location,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    [null, undefined].includes(value) &&
    (row.name === "repeticao_sobremesa" ||
      row.name === "repeticao_2_sobremesa") &&
    diasSobremesaDoce.includes(
      `${new Date(location.state.mesAnoSelecionado).getFullYear()}-${(
        new Date(location.state.mesAnoSelecionado).getMonth() + 1
      )
        .toString()
        .padStart(2, "0")}-${column.dia}`,
    )
  );
};

export const exibirTooltipRepeticaoDiasSobremesaDoceDiferenteZero = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  diasSobremesaDoce,
  location,
) => {
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];
  const sobremesaValue =
    formValuesAtualizados[
      row.name === "repeticao_sobremesa"
        ? `sobremesa__dia_${column.dia}__categoria_${categoria.id}`
        : `2_sobremesa_1_oferta__dia_${column.dia}__categoria_${categoria.id}`
    ];
  const observacoesValue =
    formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    value &&
    value !== "0" &&
    Number(value) !== 0 &&
    (row.name === "repeticao_sobremesa" ||
      row.name === "repeticao_2_sobremesa") &&
    diasSobremesaDoce.includes(
      `${new Date(location.state.mesAnoSelecionado).getFullYear()}-${(
        new Date(location.state.mesAnoSelecionado).getMonth() + 1
      )
        .toString()
        .padStart(2, "0")}-${column.dia}`,
    ) &&
    Number(sobremesaValue) > 0 &&
    !observacoesValue
  );
};

export const ehDiaSobremesaAF = (diasSobremesaAF, column, location) => {
  if (!diasSobremesaAF) return false;
  return diasSobremesaAF.includes(
    `${new Date(location.state.mesAnoSelecionado).getFullYear()}-${(
      new Date(location.state.mesAnoSelecionado).getMonth() + 1
    )
      .toString()
      .padStart(2, "0")}-${column.dia}`,
  );
};

export const exibirTooltipSobremesaAFDeveSerZero = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  diasSobremesaAF,
  location,
) => {
  if (!diasSobremesaAF) return false;
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    [null, undefined, ""].includes(value) &&
    (row.name === "sobremesa" || row.name === "repeticao_sobremesa") &&
    ehDiaSobremesaAF(diasSobremesaAF, column, location)
  );
};

export const exibirTooltipSobremesaAFDiferenteZero = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  diasSobremesaAF,
  location,
) => {
  if (!diasSobremesaAF) return false;
  const value =
    formValuesAtualizados[
      `${row.name}__dia_${column.dia}__categoria_${categoria.id}`
    ];
  const observacoesValue =
    formValuesAtualizados[
      `observacoes__dia_${column.dia}__categoria_${categoria.id}`
    ];

  return (
    value &&
    Number(value) > 0 &&
    (row.name === "sobremesa" || row.name === "repeticao_sobremesa") &&
    ehDiaSobremesaAF(diasSobremesaAF, column, location) &&
    observacaoVazia(observacoesValue)
  );
};

export const sobremesaAFComValorMaiorQueZeroESemObservacao = (
  values,
  dia,
  categoria,
  diasSobremesaAF,
  location,
) => {
  if (!diasSobremesaAF) return false;
  const sobremesaValue =
    values[`sobremesa__dia_${dia}__categoria_${categoria.id}`];
  const repeticaoValue =
    values[`repeticao_sobremesa__dia_${dia}__categoria_${categoria.id}`];
  const observacoesValue =
    values[`observacoes__dia_${dia}__categoria_${categoria.id}`];

  const diaAF = diasSobremesaAF.includes(
    `${new Date(location.state.mesAnoSelecionado).getFullYear()}-${(
      new Date(location.state.mesAnoSelecionado).getMonth() + 1
    )
      .toString()
      .padStart(2, "0")}-${dia.toString().padStart(2, "0")}`,
  );

  return (
    diaAF &&
    ((sobremesaValue && Number(sobremesaValue) > 0) ||
      (repeticaoValue && Number(repeticaoValue) > 0)) &&
    observacaoVazia(observacoesValue)
  );
};

export const existeSobremesaAFSemObservacaoNaSemana = (
  values,
  categoriasDeMedicao,
  weekColumns,
  diasSobremesaAF,
  location,
) => {
  if (!diasSobremesaAF || !values || !weekColumns?.length) return false;

  const categoriaAlimentacao = categoriasDeMedicao.find(
    (categoria) => categoria.nome === "ALIMENTAÇÃO",
  );
  if (!categoriaAlimentacao) return false;

  return weekColumns.some((column) => {
    return (
      exibirTooltipSobremesaAFDiferenteZero(
        values,
        { name: "sobremesa" },
        column,
        categoriaAlimentacao,
        diasSobremesaAF,
        location,
      ) ||
      exibirTooltipSobremesaAFDiferenteZero(
        values,
        { name: "repeticao_sobremesa" },
        column,
        categoriaAlimentacao,
        diasSobremesaAF,
        location,
      )
    );
  });
};

export const exibirTooltipRepeticaoDiasSobremesaDoceDreCodae = (
  semanaSelecionada,
  mesSolicitacao,
  anoSolicitacao,
  diasSobremesaDoce,
  column,
  row,
  categoria,
) => {
  return (
    categoria.nome === "ALIMENTAÇÃO" &&
    !(Number(semanaSelecionada) === 1 && Number(column.dia) > 20) &&
    !(
      [4, 5, 6].includes(Number(semanaSelecionada)) && Number(column.dia) < 10
    ) &&
    (row.name === "repeticao_sobremesa" ||
      row.name === "repeticao_2_sobremesa") &&
    diasSobremesaDoce.includes(
      `${anoSolicitacao}-${mesSolicitacao}-${column.dia}`,
    )
  );
};

export const exibirTooltipInclusaoAlimentacaoAutorizadaDreCodae = (
  semanaSelecionada,
  inclusoesAutorizadas,
  column,
  row,
  categoria,
) => {
  return (
    categoria.nome === "ALIMENTAÇÃO" &&
    !(Number(semanaSelecionada) === 1 && Number(column.dia) > 20) &&
    !(
      [4, 5, 6].includes(Number(semanaSelecionada)) && Number(column.dia) < 10
    ) &&
    row.name === "frequencia" &&
    inclusoesAutorizadas.filter((inclusao) => inclusao.dia === column.dia)
      .length > 0
  );
};

export const exibirTooltipAlteracaoAlimentacaoAutorizadaDreCodae = (
  semanaSelecionada,
  alteracoesAlimentacaoAutorizadas,
  column,
  row,
  categoria,
) => {
  return (
    categoria.nome === "ALIMENTAÇÃO" &&
    !(Number(semanaSelecionada) === 1 && Number(column.dia) > 20) &&
    !(
      [4, 5, 6].includes(Number(semanaSelecionada)) && Number(column.dia) < 10
    ) &&
    ((row.name === "lanche" &&
      alteracoesAlimentacaoAutorizadas.filter(
        (alteracao) =>
          alteracao.dia === column.dia && alteracao.motivo.includes("LPR"),
      ).length > 0) ||
      (row.name === "refeicao" &&
        !row.name.includes("repeticao") &&
        alteracoesAlimentacaoAutorizadas.filter(
          (alteracao) =>
            alteracao.dia === column.dia && alteracao.motivo.includes("RPL"),
        ).length > 0))
  );
};

const todasAlimentacoesSuspensas = (periodo, suspensoesAutorizadas, column) => {
  const tiposAlimentacaoPeriodo = periodo.tipos_alimentacao
    .flatMap((tipo_ali) =>
      tipo_ali.nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replaceAll(/ /g, "_"),
    )
    .filter((tipo_ali) => tipo_ali !== "lanche_emergencial");
  const tiposAlimentacaoSuspensasDia = [
    ...new Set(
      suspensoesAutorizadas
        .filter((suspensao) => suspensao.dia === column.dia)
        .flatMap((suspensao) => suspensao.alimentacoes),
    ),
  ];

  return tiposAlimentacaoPeriodo.every((tipo_ali) =>
    tiposAlimentacaoSuspensasDia.includes(tipo_ali),
  );
};

export const exibirTooltipSuspensaoAutorizadaFrequenciaDreCodae = (
  semanaSelecionada,
  suspensoesAutorizadas,
  column,
  row,
  categoria,
  periodo,
) => {
  return (
    categoria.nome === "ALIMENTAÇÃO" &&
    !(Number(semanaSelecionada) === 1 && Number(column.dia) > 20) &&
    !(
      [4, 5, 6].includes(Number(semanaSelecionada)) && Number(column.dia) < 10
    ) &&
    row.name === "frequencia" &&
    suspensoesAutorizadas.filter((suspensao) => suspensao.dia === column.dia)
      .length > 0 &&
    todasAlimentacoesSuspensas(periodo, suspensoesAutorizadas, column)
  );
};

export const exibirTooltipSuspensaoAutorizadaAlimentacaoDreCodae = (
  semanaSelecionada,
  suspensoesAutorizadas,
  column,
  row,
  categoria,
  periodo,
) => {
  return (
    categoria.nome === "ALIMENTAÇÃO" &&
    !(Number(semanaSelecionada) === 1 && Number(column.dia) > 20) &&
    !(
      [4, 5, 6].includes(Number(semanaSelecionada)) && Number(column.dia) < 10
    ) &&
    [
      ...new Set(
        suspensoesAutorizadas
          .filter((suspensao) => suspensao.dia === column.dia)
          .flatMap((suspensao) => suspensao.alimentacoes),
      ),
    ].includes(row.name) &&
    !todasAlimentacoesSuspensas(periodo, suspensoesAutorizadas, column)
  );
};

export async function carregarDiasCalendario(
  escolaUuid,
  mes,
  ano,
  periodoUuid,
) {
  const paramsBase = {
    escola_uuid: escolaUuid,
    mes,
    ano,
    periodo_escolar_uuid: periodoUuid,
  };
  let response = await getDiasCalendario(paramsBase);
  if (response.data.length === 0 && periodoUuid) {
    const paramsAjustado = {
      ...paramsBase,
      periodo_escolar_uuid: null,
    };
    response = await getDiasCalendario(paramsAjustado);
  }

  return response.data;
}

export const verificarMesAnteriorOuPosterior = (column, mesAnoConsiderado) => {
  let result = null;
  const mesAtual = format(mesAnoConsiderado, "MM");
  const anoAtual = format(mesAnoConsiderado, "yyyy");
  if (column.mes !== mesAtual) {
    const dataColumn = new Date(`${column.ano}-${column.mes}-01`);
    const dataAtual = new Date(`${anoAtual}-${mesAtual}-01`);
    if (dataColumn < dataAtual) {
      result = "Mês anterior";
    } else if (dataColumn > dataAtual) {
      result = "Mês posterior";
    }
  }
  return result;
};

export const exibirTooltipPeriodosZeradosNoProgramasProjetos = (
  row,
  dia,
  categoria,
  formValuesAtualizados,
  diasFrequenciaZerada,
  grupo,
  escolaEmebs = false,
  alunosTabSelecionada = null,
) => {
  if (
    grupo !== "Programas e Projetos" ||
    row !== "frequencia" ||
    categoria.nome.includes("SOLICITAÇÕES") ||
    !diasFrequenciaZerada
  )
    return false;

  let diaIncluso = [];
  const ehDietaEspecial = categoria.nome.includes("DIETA");

  if (escolaEmebs === true) {
    const tabSelecionada = Object.entries(ALUNOS_EMEBS).filter(
      ([, v]) => v.key === alunosTabSelecionada,
    )[0][0];

    diaIncluso = ehDietaEspecial
      ? diasFrequenciaZerada?.dietas?.[categoria.nome]?.[tabSelecionada]
      : diasFrequenciaZerada?.alimentacoes[tabSelecionada];
  } else {
    diaIncluso = ehDietaEspecial
      ? diasFrequenciaZerada?.dietas?.[categoria.nome]
      : diasFrequenciaZerada?.alimentacoes;
  }

  if (!diaIncluso?.includes(dia)) return false;

  const inputName = `${row}__dia_${dia}__categoria_${categoria.id}`;
  const inputObservacao = `observacoes__dia_${dia}__categoria_${categoria.id}`;
  const temObservacao =
    formValuesAtualizados[inputObservacao] &&
    formValuesAtualizados[inputObservacao] !== "" &&
    formValuesAtualizados[inputObservacao] !== "<p></p>\n"
      ? true
      : false;

  const value = formValuesAtualizados[inputName];
  return value && Number(value) > 0 && !temObservacao;
};

const obterTabSelecionada = (escolaEmebs, alunosTabSelecionada) =>
  escolaEmebs === true
    ? Object.entries(ALUNOS_EMEBS).filter(
        ([, v]) => v.key === alunosTabSelecionada,
      )[0][0]
    : null;

const obterDiasInclusoAlimentacao = (
  diasFrequenciaZerada,
  escolaEmebs,
  tabSelecionada,
) =>
  escolaEmebs === true
    ? diasFrequenciaZerada.alimentacoes[tabSelecionada]
    : diasFrequenciaZerada.alimentacoes;

const obterDiasDieta = (
  diasInclusoDietas,
  categoriaDieta,
  escolaEmebs,
  tabSelecionada,
) =>
  escolaEmebs
    ? diasInclusoDietas?.[categoriaDieta.nome]?.[tabSelecionada]
    : diasInclusoDietas?.[categoriaDieta.nome];

const temObservacaoValida = (observacao) =>
  Boolean(observacao && observacao !== "" && observacao !== "<p></p>\n");

const existeDiaBloqueado = (dias, diasSemanaAtual, categoriaId, bloquear) => {
  for (const dia of dias) {
    if (diasSemanaAtual.includes(dia) && bloquear(dia, categoriaId)) {
      return true;
    }
  }
  return false;
};

export const boqueaSalvamentoPeriodosZeradosNoProgramasProjetos = (
  row,
  categoriasDeMedicao,
  formValuesAtualizados,
  diasFrequenciaZerada,
  grupo,
  escolaEmebs,
  alunosTabSelecionada,
  weekColumns,
) => {
  if (grupo !== "Programas e Projetos") return false;

  if (!weekColumns || weekColumns.length === 0) return false;

  const categoriaAlimentacao = categoriasDeMedicao.find(
    (categoria) => categoria.nome === "ALIMENTAÇÃO",
  );
  const categoriasDietas = categoriasDeMedicao.filter((c) =>
    c.nome.includes("DIETA"),
  );

  const diasInclusoDietas = diasFrequenciaZerada?.dietas;
  const tabSelecionada = obterTabSelecionada(escolaEmebs, alunosTabSelecionada);
  const diasInclusoAlimentacao = obterDiasInclusoAlimentacao(
    diasFrequenciaZerada,
    escolaEmebs,
    tabSelecionada,
  );

  const diasSemanaAtual = weekColumns.map((col) => col.dia);

  const bloquerSalvarLancamentos = (diaZerado, idCategoria) => {
    const inputName = `${row}__dia_${diaZerado}__categoria_${idCategoria}`;
    const inputObservacao = `observacoes__dia_${diaZerado}__categoria_${idCategoria}`;

    const value = formValuesAtualizados[inputName];
    const temObservacao = temObservacaoValida(
      formValuesAtualizados[inputObservacao],
    );

    return value && Number(value) > 0 && !temObservacao;
  };

  if (
    existeDiaBloqueado(
      diasInclusoAlimentacao,
      diasSemanaAtual,
      categoriaAlimentacao.id,
      bloquerSalvarLancamentos,
    )
  ) {
    return true;
  }

  for (const categoriaDieta of categoriasDietas) {
    const diasDieta = obterDiasDieta(
      diasInclusoDietas,
      categoriaDieta,
      escolaEmebs,
      tabSelecionada,
    );
    if (
      existeDiaBloqueado(
        diasDieta,
        diasSemanaAtual,
        categoriaDieta.id,
        bloquerSalvarLancamentos,
      )
    ) {
      return true;
    }
  }

  return false;
};

export const habitarBotaoAdicionar = (
  row,
  dia,
  categoria,
  formValuesAtualizados,
  diasFrequenciaZerada,
  grupo,
  escolaEmebs,
  alunosTabSelecionada,
) => {
  if (
    grupo !== "Programas e Projetos" ||
    !diasFrequenciaZerada ||
    categoria.nome.includes("SOLICITAÇÕES")
  )
    return false;

  let diaIncluso = [];
  const ehDietaEspecial = categoria.nome.includes("DIETA");

  if (escolaEmebs === true) {
    const tabSelecionada = Object.entries(ALUNOS_EMEBS).filter(
      ([, v]) => v.key === alunosTabSelecionada,
    )[0][0];

    diaIncluso = ehDietaEspecial
      ? diasFrequenciaZerada?.dietas?.[categoria.nome]?.[tabSelecionada]
      : diasFrequenciaZerada?.alimentacoes[tabSelecionada];
  } else {
    diaIncluso = ehDietaEspecial
      ? diasFrequenciaZerada?.dietas?.[categoria.nome]
      : diasFrequenciaZerada?.alimentacoes;
  }

  if (!diaIncluso?.includes(dia)) return false;

  const inputName = `${row}__dia_${dia}__categoria_${categoria.id}`;
  const inputObservacao = `observacoes__dia_${dia}__categoria_${categoria.id}`;
  const temObservacao =
    formValuesAtualizados[inputObservacao] &&
    formValuesAtualizados[inputObservacao] !== "" &&
    formValuesAtualizados[inputObservacao] !== "<p></p>\n"
      ? true
      : false;

  const value = formValuesAtualizados[inputName];
  return value && Number(value) > 0 && !temObservacao;
};

export const exibirTooltipRefeicaoSimultanea = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  ehEscolaCieja,
  periodoEscolar,
) => {
  if (!(periodoEscolar === "NOITE" || ehEscolaCieja)) return false;

  const base = `__dia_${column.dia}__categoria_${categoria.id}`;
  const lanche4h = Number(formValuesAtualizados[`lanche_4h${base}`]) || 0;
  const refeicao = Number(formValuesAtualizados[`refeicao${base}`]) || 0;
  const repeticaoRefeicao =
    Number(formValuesAtualizados[`repeticao_refeicao${base}`]) || 0;
  const sobremesa = Number(formValuesAtualizados[`sobremesa${base}`]) || 0;
  const repeticaoSobremesa =
    Number(formValuesAtualizados[`repeticao_sobremesa${base}`]) || 0;
  const temObservacao = formValuesAtualizados[`observacoes${base}`];

  const temRefeicao = refeicao > 0;
  const temRepeticaoRefeicao = repeticaoRefeicao > 0;
  const temSobremesa = sobremesa > 0;
  const temRepeticaoSobremesa = repeticaoSobremesa > 0;
  const temLanche4h = lanche4h > 0;

  const ativos = [
    temLanche4h,
    temRefeicao,
    temSobremesa,
    temRepeticaoRefeicao,
    temRepeticaoSobremesa,
  ].filter(Boolean).length;

  if (ativos <= 1 || temObservacao) return false;

  const rowValue = Number(formValuesAtualizados[`${row.name}${base}`]) || 0;

  return row.name === "lanche_4h" && rowValue > 0;
};

export const bloquearSalvamentoRefeicaoSimultanea = (
  formValuesAtualizados,
  weekColumns,
  categoriasDeMedicao,
  ehEscolaCieja,
  periodoEscolar,
) => {
  if (!(periodoEscolar === "NOITE" || ehEscolaCieja)) return false;

  for (const categoria of categoriasDeMedicao) {
    for (const column of weekColumns) {
      const base = `__dia_${column.dia}__categoria_${categoria.id}`;
      const lanche4h = Number(formValuesAtualizados[`lanche_4h${base}`]) || 0;
      const refeicao = Number(formValuesAtualizados[`refeicao${base}`]) || 0;
      const repeticaoRefeicao =
        Number(formValuesAtualizados[`repeticao_refeicao${base}`]) || 0;
      const sobremesa = Number(formValuesAtualizados[`sobremesa${base}`]) || 0;
      const repeticaoSobremesa =
        Number(formValuesAtualizados[`repeticao_sobremesa${base}`]) || 0;
      const temObservacao = formValuesAtualizados[`observacoes${base}`];

      const temRefeicao = refeicao > 0;
      const temRepeticaoRefeicao = repeticaoRefeicao > 0;
      const temSobremesa = sobremesa > 0;
      const temRepeticaoSobremesa = repeticaoSobremesa > 0;
      const temLanche4h = lanche4h > 0;

      const ativos = [
        temLanche4h,
        temRefeicao,
        temSobremesa,
        temRepeticaoRefeicao,
        temRepeticaoSobremesa,
      ].filter(Boolean).length;
      if (ativos <= 1 || temObservacao) continue;

      const lanche4hValue =
        Number(formValuesAtualizados[`lanche_4h${base}`]) || 0;
      if (lanche4hValue > 0) return true;
    }
  }
  return false;
};

export const refeicaoSimultaneaESemObservacao = (
  formValuesAtualizados,
  row,
  column,
  categoria,
  ehEscolaCieja,
  periodoEscolar,
) => {
  if (!(periodoEscolar === "NOITE" || ehEscolaCieja)) return false;

  const base = `__dia_${column.dia}__categoria_${categoria.id}`;
  const lanche4h = Number(formValuesAtualizados[`lanche_4h${base}`]) || 0;
  const refeicao = Number(formValuesAtualizados[`refeicao${base}`]) || 0;
  const repeticaoRefeicao =
    Number(formValuesAtualizados[`repeticao_refeicao${base}`]) || 0;
  const sobremesa = Number(formValuesAtualizados[`sobremesa${base}`]) || 0;
  const repeticaoSobremesa =
    Number(formValuesAtualizados[`repeticao_sobremesa${base}`]) || 0;
  const temObservacao = formValuesAtualizados[`observacoes${base}`];

  const temRefeicao = refeicao > 0;
  const temRepeticaoRefeicao = repeticaoRefeicao > 0;
  const temSobremesa = sobremesa > 0;
  const temRepeticaoSobremesa = repeticaoSobremesa > 0;
  const temLanche4h = lanche4h > 0;
  const temRefeicaoOuSobremesa =
    temRefeicao ||
    temSobremesa ||
    temRepeticaoRefeicao ||
    temRepeticaoSobremesa;

  if (!temRefeicaoOuSobremesa || !temLanche4h || temObservacao) return false;
  return true;
};

export const verificaFeriadoProgramasProjetos = (
  row,
  column,
  categoria,
  campoDesabilitado,
  ehProgramasEProjetos,
  validacaoDiaLetivo,
  formValuesAtualizados,
) => {
  if (row.name === "frequencia") return false;

  const campoApontamento = `${row.name}__dia_${column.dia}__categoria_${categoria.id}`;
  const campoObservacao = `observacoes__dia_${column.dia}__categoria_${categoria.id}`;

  const valor = formValuesAtualizados[campoApontamento];
  const observacao = formValuesAtualizados[campoObservacao];

  if (!valor || parseInt(valor) === 0 || observacao) return false;

  return (
    !campoDesabilitado &&
    ehProgramasEProjetos &&
    !validacaoDiaLetivo(column.dia) &&
    !observacao
  );
};

export const obrigarAdiocionarFeriadoProgramasProjetos = (
  feriadosNoMes,
  column,
  categoria,
  formValuesAtualizados,
) => {
  if (feriadosNoMes && !feriadosNoMes.includes(column.dia)) return false;

  const sufixoCampo = `__dia_${column.dia}__categoria_${categoria.id}`;

  return Object.entries(formValuesAtualizados).some(([key, value]) => {
    if (
      key.startsWith("observacoes__") ||
      key.startsWith("numero_de_alunos__") ||
      key.startsWith("matriculados__") ||
      key.startsWith("frequencia__")
    )
      return false;

    if (!key.includes(sufixoCampo)) return false;

    const numero = Number(value);
    if (Number.isNaN(numero) || numero === 0) return false;

    return !formValuesAtualizados[`observacoes${sufixoCampo}`];
  });
};
