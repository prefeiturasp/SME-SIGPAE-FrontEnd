import { Spin, Tabs } from "antd";
import {
  addDays,
  differenceInCalendarDays,
  format,
  getDay,
  getWeeksInMonth,
  isSunday,
  lastDayOfMonth,
  parse,
  startOfMonth,
  subDays,
} from "date-fns";
import HTTP_STATUS from "http-status-codes";
import { Fragment, useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { Field } from "react-final-form";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import CKEditorField from "src/components/Shareable/CKEditorField";
import InputText from "src/components/Shareable/Input/InputText";
import InputValueMedicao from "src/components/Shareable/Input/InputValueMedicao";
import {
  toastError,
  toastSuccess,
  toastWarn,
} from "src/components/Shareable/Toast/dialogs";
import { removeObjetosDuplicados } from "src/components/screens/LancamentoInicial/LancamentoMedicaoInicial/components/LancamentoPorPeriodo/helpers";
import { diaDentroDoPeriodoApontamento } from "src/components/screens/LancamentoInicial/LancamentoMedicaoInicial/helper";
import {
  defaultValue,
  desabilitarBotaoObservacoesConferenciaLancamentos,
  formatarLinhasTabelaAlimentacao,
  formatarLinhasTabelaDietaEnteral,
  formatarLinhasTabelaEtecAlimentacao,
  formatarLinhasTabelasDietas,
  formatarLinhasTabelaSolicitacoesAlimentacao,
  getPermissoesLancamentosEspeciaisMesAnoPorPeriodoAsync,
  getSolicitacoesAlteracoesAlimentacaoAutorizadasAsync,
  getSolicitacoesInclusaoAutorizadasAsync,
  getSolicitacoesSuspensoesAutorizadasAsync,
  tabAlunosEmebs,
  validacaoSemana,
  exibirCheckBox,
  trataCategoriasMedicaoRecreio,
  formatarParaSlug,
} from "src/components/screens/LancamentoInicial/PeriodoLancamentoMedicaoInicial/helper";
import {
  formatarLinhasTabelaAlimentacaoCEI,
  formatarLinhasTabelaAlimentacaoEmeiDaCemei,
  formatarLinhasTabelasDietasCEI,
} from "src/components/screens/LancamentoInicial/PeriodoLancamentoMedicaoInicialCEI/helper";
import {
  acionaComEnterOuEspaco,
  deepCopy,
  ehEscolaTipoCEI,
  ehEscolaTipoCEMEI,
  ehFimDeSemana,
  usuarioEhDRE,
  usuarioEhMedicao,
} from "src/helpers/utilities";
import { getTiposDeAlimentacao } from "src/services/cadastroTipoAlimentacao.service";
import {
  getCategoriasDeMedicao,
  getPeriodosInclusaoContinua,
  getSolicitacoesInclusoesAutorizadasEscola,
  getSolicitacoesKitLanchesAutorizadasEscola,
  getValoresPeriodosLancamentos,
} from "src/services/medicaoInicial/periodoLancamentoMedicao.service";
import {
  codaePedeCorrecaPeriodo,
  codaeSolicitaCorrecaoAlimentacaoExtraordinaria,
  drePedeCorrecaMedicao,
} from "src/services/medicaoInicial/solicitacaoMedicaoInicial.service";
import {
  exibirTooltipAlteracaoAlimentacaoAutorizadaDreCodae,
  exibirTooltipInclusaoAlimentacaoAutorizadaDreCodae,
  exibirTooltipRepeticaoDiasSobremesaDoceDreCodae,
  exibirTooltipSuspensaoAutorizadaAlimentacaoDreCodae,
  exibirTooltipSuspensaoAutorizadaFrequenciaDreCodae,
} from "../../../PeriodoLancamentoMedicaoInicial/validacoes";
import {
  ALUNOS_EMEBS,
  FUNDAMENTAL_EMEBS,
  INFANTIL_EMEBS,
} from "../../../constants";
import {
  diasSemana,
  initialStateWeekColumns,
  PERIODO_STATUS_DE_PROGRESSO,
} from "../../constants";
import {
  calcularDiasComApontamentoKitLanchePasseio,
  formatarNomePeriodo,
} from "../../helper";
import { LegendaDiasNaoLetivos } from "../LegendaDiasNaoLetivos";
import { ModalAprovarPeriodo } from "../ModalAprovarPeriodo";
import { PeriodoLancamentoEscolaAberta } from "../../../PeriodoLancamentoEscolaAberta";
import { ModalCancelarCorrecao } from "../ModalCancelarCorrecao";
import { ModalSalvarCorrecao } from "../ModalSalvarCorrecao";

const obterPeriodoDoGrupo = (periodosSimples, periodoGrupo) =>
  periodosSimples.find(
    (periodo) =>
      periodo.periodo_escolar.nome === periodoGrupo.nome_periodo_grupo,
  );

const montarSomaPorCategoria = (valoresDietasAutorizadas) => {
  const somaPorCategoria = {};

  valoresDietasAutorizadas.forEach((valor) => {
    const catId = valor.categoria_medicao;
    somaPorCategoria[catId] =
      (somaPorCategoria[catId] || 0) + parseInt(valor.valor || 0);
  });

  return somaPorCategoria;
};

const filtrarValoresDietasSemSoma = (valores, somaPorCategoria) =>
  valores.filter(
    (valor) =>
      valor.nome_campo !== "dietas_autorizadas" ||
      (somaPorCategoria[valor.categoria_medicao] || 0) > 0,
  );

export const TabelaLancamentosPeriodo = ({ ...props }) => {
  const {
    key,
    periodoGrupo,
    periodosSimples,
    mesSolicitacao,
    anoSolicitacao,
    form,
    aprovarPeriodo,
    values,
    getPeriodosGruposMedicaoAsync,
    setOcorrenciaExpandida,
    solicitacao,
    feriadosNoMes,
    diasCalendario,
    diasSobremesaDoce,
    diasSobremesaAF,
    periodosGruposMedicao,
    diasLetivosSIGPAE,
    diasSuspensaoAtividades,
    semMedicao = false,
  } = props;

  const [weekColumns, setWeekColumns] = useState(initialStateWeekColumns);
  const [showTabelaLancamentosPeriodo, setShowTabelaLancamentosPeriodo] =
    useState(false);
  const [semanaSelecionada, setSemanaSelecionada] = useState(1);
  const [data, setData] = useState(null);
  const [tabItemsSemanas, setTabItemsSemanas] = useState(null);
  const [categoriasDeMedicao, setCategoriasDeMedicao] = useState(null);
  const [periodoEscolar, setPeriodoEscolar] = useState(null);
  const [tabelaAlimentacaoRows, setTabelaAlimentacaoRows] = useState(null);
  const [tabelaDietaRows, setTabelaDietaRows] = useState(null);
  const [tabelaDietaEnteralRows, setTabelaDietaEnteralRows] = useState(null);
  const [periodoGrupoSelecionado, setPeriodoGrupoSelecionado] = useState(null);
  const [
    tabelaSolicitacoesAlimentacaoRows,
    setTabelaSolicitacoesAlimentacaoRows,
  ] = useState(null);
  const [tabelaEtecAlimentacaoRows, setTabelaEtecAlimentacaoRows] =
    useState(null);
  const [valoresLancamentos, setValoresLancamentos] = useState(null);
  const [
    diasComApontamentoKitLanchePasseio,
    setDiasComApontamentoKitLanchePasseio,
  ] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [exibirSpin, setExibirSpin] = useState(true);
  const [modoCorrecao, setModoCorrecao] = useState(false);
  const [valoresParaCorrecao, setValoresParaCorrecao] = useState({});
  const [diasParaCorrecao, setDiasParaCorrecao] = useState([]);
  const [diasParaCorrecaoInfantilEmebs, setDiasParaCorrecaoInfantilEmebs] =
    useState([]);
  const [
    diasParaCorrecaoFundamentalEmebs,
    setDiasParaCorrecaoFundamentalEmebs,
  ] = useState([]);
  const [diasParaCorrecaoEscolaAberta, setDiasParaCorrecaoEscolaAberta] =
    useState([]);

  const [showModalObservacaoDiaria, setShowModalObservacaoDiaria] =
    useState(false);
  const [showModalAprovarPeriodo, setShowModalAprovarPeriodo] = useState(false);
  const [showModalCancelarSolicitacao, setShowModalCancelarSolicitacao] =
    useState(false);
  const [showModalSalvarSolicitacao, setShowModalSalvarSolicitacao] =
    useState(false);
  const [inclusoesAutorizadas, setInclusoesAutorizadas] = useState(null);
  const [
    alteracoesAlimentacaoAutorizadas,
    setAlteracoesAlimentacaoAutorizadas,
  ] = useState(null);
  const [suspensoesAutorizadas, setSuspensoesAutorizadas] = useState(null);
  const [
    alimentacoesLancamentosEspeciais,
    setAlimentacoesLancamentosEspeciais,
  ] = useState(null);
  const [dataInicioPermissoes, setDataInicioPermissoes] = useState(null);
  const [erroAPI, setErroAPI] = useState("");
  const [tabItemsAlunosEmebs, setTabItemsAlunosEmebs] = useState(null);
  const [alunosTabSelecionada, setAlunosTabSelecionada] = useState(
    FUNDAMENTAL_EMEBS.key,
  );

  const exibirBotoesDRE =
    usuarioEhDRE() &&
    solicitacao &&
    ["MEDICAO_ENVIADA_PELA_UE", "MEDICAO_CORRIGIDA_PELA_UE"].includes(
      solicitacao.status,
    );

  const exibirBotoesCODAE =
    usuarioEhMedicao() &&
    solicitacao &&
    ["MEDICAO_APROVADA_PELA_DRE", "MEDICAO_CORRIGIDA_PARA_CODAE"].includes(
      solicitacao.status,
    );

  const statusPermitidosAprovacaoDRE =
    usuarioEhDRE() &&
    periodoGrupo &&
    ![
      "MEDICAO_ENVIADA_PELA_UE",
      "MEDICAO_CORRECAO_SOLICITADA",
      "MEDICAO_CORRIGIDA_PELA_UE",
    ].includes(periodoGrupo.status);

  const statusPermitidosAprovacaoCODAE =
    usuarioEhMedicao() &&
    periodoGrupo &&
    ![
      "MEDICAO_APROVADA_PELA_DRE",
      "MEDICAO_CORRECAO_SOLICITADA_CODAE",
      "MEDICAO_CORRIGIDA_PARA_CODAE",
    ].includes(periodoGrupo.status);

  const statusPermitidosCorrecaoDRE =
    usuarioEhDRE() &&
    periodoGrupo &&
    ![
      "MEDICAO_ENVIADA_PELA_UE",
      "MEDICAO_CORRECAO_SOLICITADA",
      "MEDICAO_CORRIGIDA_PELA_UE",
      "MEDICAO_APROVADA_PELA_DRE",
    ].includes(periodoGrupo.status);

  const statusPermitidosCorrecaoCODAE =
    usuarioEhMedicao() &&
    periodoGrupo &&
    ![
      "MEDICAO_APROVADA_PELA_DRE",
      "MEDICAO_CORRECAO_SOLICITADA_CODAE",
      "MEDICAO_CORRIGIDA_PARA_CODAE",
      "MEDICAO_APROVADA_PELA_CODAE",
    ].includes(periodoGrupo.status);

  const logPeriodoAprovado = periodoGrupo.logs.find(
    (log) => log.status_evento_explicacao === "Aprovado pela DRE",
  );

  const logPeriodoAprovadoCODAE = periodoGrupo.logs.find(
    (log) => log.status_evento_explicacao === "Aprovado pela CODAE",
  );

  const logPeriodoReprovado = periodoGrupo.logs.find(
    (log) => log.status_evento_explicacao === "Correção solicitada",
  );

  const logPeriodoReprovadoCODAE = periodoGrupo.logs.find(
    (log) => log.status_evento_explicacao === "Correção solicitada pela CODAE",
  );

  const ehRecreioNasFerias = () => Boolean(solicitacao?.recreio_nas_ferias);

  const ehGrupoColaboradores = () =>
    periodoGrupo?.nome_periodo_grupo === "Colaboradores";

  const ehGrupoSolicitacoesExtraordinarias = () =>
    periodoGrupo?.nome_periodo_grupo ===
    "Solicitações de Alimentação Extraordinárias";

  const ehGrupoEscolaAberta = () =>
    periodoGrupo?.nome_periodo_grupo === "Escola Aberta";

  const ehRecreioCemei = () => {
    return (
      ehRecreioNasFerias() && ehEscolaTipoCEMEI({ nome: solicitacao.escola })
    );
  };

  const ehRecreioCeiDaCemei = () => {
    return (
      ehRecreioCemei() &&
      periodoGrupo?.nome_periodo_grupo ===
        "Recreio nas Férias - de 0 a 3 anos e 11 meses"
    );
  };

  const ehRecreioEmeiDaCemei = () => {
    return (
      ehRecreioCemei() &&
      periodoGrupo?.nome_periodo_grupo === "Recreio nas Férias - 4 a 14 anos"
    );
  };

  const getTiposAlimentacaoColaboradoresRecreio = () =>
    solicitacao?.recreio_nas_ferias?.unidades_participantes?.[0]
      ?.tipos_alimentacao?.colaboradores || [];

  const getTipoAlimentacaoEmeiCemeiRecreio = () =>
    solicitacao?.recreio_nas_ferias?.unidades_participantes.find(
      (up) => up.cei_ou_emei === "EMEI",
    )?.tipos_alimentacao?.infantil || [];

  const getTiposAlimentacaoRecreio = () => {
    if (ehGrupoColaboradores())
      return getTiposAlimentacaoColaboradoresRecreio();
    if (ehRecreioEmeiDaCemei()) return getTipoAlimentacaoEmeiCemeiRecreio();
    return (
      solicitacao?.recreio_nas_ferias?.unidades_participantes?.[0]
        ?.tipos_alimentacao?.inscritos || []
    );
  };

  const usaEstruturaCeiComFaixaEtaria = () =>
    (ehEscolaTipoCEI({ nome: solicitacao.escola }) ||
      (ehEscolaTipoCEMEI({ nome: solicitacao.escola }) &&
        ["INTEGRAL", "PARCIAL"].includes(periodoGrupo.nome_periodo_grupo)) ||
      ehRecreioCeiDaCemei()) &&
    !(ehRecreioNasFerias() && ehGrupoColaboradores());

  const getFaixasEtariasRecreio = (valoresCategoria) => {
    const faixasPorUuid = new Map();

    valoresCategoria.forEach((valor) => {
      if (valor.faixa_etaria && valor.faixa_etaria_str) {
        faixasPorUuid.set(valor.faixa_etaria, {
          inicio: valor.faixa_etaria_inicio,
          __str__: valor.faixa_etaria_str,
          uuid: valor.faixa_etaria,
        });
      }
    });

    return Array.from(faixasPorUuid.values());
  };

  const getDataReferencia = () => {
    if (ehRecreioNasFerias()) {
      return parse(
        solicitacao.recreio_nas_ferias.data_inicio,
        "dd/MM/yyyy",
        new Date(),
      );
    }

    return new Date(`${mesSolicitacao}/01/${anoSolicitacao}`);
  };

  const getTabItemsSemanas = (dataReferencia) => {
    if (ehRecreioNasFerias()) {
      const dataInicioRecreio = parse(
        solicitacao.recreio_nas_ferias.data_inicio,
        "dd/MM/yyyy",
        new Date(),
      );
      const dataFimRecreio = parse(
        solicitacao.recreio_nas_ferias.data_fim,
        "dd/MM/yyyy",
        new Date(),
      );

      const diaSemanaInicio = getDay(dataInicioRecreio);
      const deslocamentoInicio =
        diaSemanaInicio === 0 ? 6 : diaSemanaInicio - 1;
      const inicioPrimeiraSemana = subDays(
        dataInicioRecreio,
        deslocamentoInicio,
      );

      const diaSemanaFim = getDay(dataFimRecreio);
      const deslocamentoFim = diaSemanaFim === 0 ? 0 : 7 - diaSemanaFim;
      const fimUltimaSemana = addDays(dataFimRecreio, deslocamentoFim);

      const totalSemanasRecreio =
        Math.floor(
          differenceInCalendarDays(fimUltimaSemana, inicioPrimeiraSemana) / 7,
        ) + 1;

      return Array.from({ length: totalSemanasRecreio }, (_, index) => ({
        key: `${index + 1}`,
        label: `Semana ${index + 1}`,
      }));
    }

    const totalSemanas = isSunday(lastDayOfMonth(dataReferencia))
      ? getWeeksInMonth(dataReferencia) - 1
      : getDay(startOfMonth(dataReferencia)) === 0
        ? getWeeksInMonth(dataReferencia) + 1
        : getWeeksInMonth(dataReferencia);

    return Array.from({ length: totalSemanas }, (_, index) => ({
      key: `${index + 1}`,
      label: `Semana ${index + 1}`,
    }));
  };

  const getCategoriasDeMedicaoAsyncHelper = async (
    categoriasDeMedicao,
    setCategoriasDeMedicao,
    periodoGrupo,
    solicitacao,
    somaPorCategoria,
    tiposAlimentacaoInclusaoContinua = [],
  ) => {
    const response_categorias_medicao = await getCategoriasDeMedicao();
    const todas = response_categorias_medicao.data;

    let categoriasMedicaoLocal;
    if (periodoGrupo.nome_periodo_grupo.includes("Solicitações")) {
      categoriasMedicaoLocal = todas.filter((cat) =>
        cat.nome.includes("SOLICITAÇÕES"),
      );
    } else if (periodoGrupo.nome_periodo_grupo === "ETEC") {
      categoriasMedicaoLocal = todas.filter(
        (cat) => cat.nome === "ALIMENTAÇÃO",
      );
    } else {
      categoriasMedicaoLocal = todas.filter(
        (cat) => !cat.nome.includes("SOLICITAÇÕES"),
      );
    }

    if (
      ehEscolaTipoCEI({ nome: solicitacao.escola }) ||
      ehRecreioCeiDaCemei()
    ) {
      categoriasMedicaoLocal = todas.filter(
        (cat) =>
          !cat.nome.includes("SOLICITAÇÕES") && !cat.nome.includes("ENTERAL"),
      );
    }

    categoriasMedicaoLocal = categoriasMedicaoLocal.filter(
      (categoria) =>
        !categoria.nome.includes("DIETA") ||
        (somaPorCategoria[categoria.id] || 0) > 0,
    );

    if (
      periodoGrupo.nome_periodo_grupo === "Programas e Projetos" &&
      tiposAlimentacaoInclusaoContinua.length
    ) {
      categoriasMedicaoLocal = trataCategoriasMedicaoRecreio(
        categoriasMedicaoLocal,
        tiposAlimentacaoInclusaoContinua.map((tipo) => ({
          name: formatarParaSlug(tipo),
        })),
      );
    }

    setCategoriasDeMedicao(categoriasMedicaoLocal);
    return categoriasMedicaoLocal;
  };

  const formatarLinhasTabelasCEIHelper = (
    periodoGrupo,
    solicitacao,
    response_valores_periodos,
    categoriasMedicao,
    categoriasDeMedicao,
    setTabelaAlimentacaoRows,
    setTabelaDietaRows,
    setCategoriasDeMedicao,
  ) => {
    const idCategoriaAlimentacao =
      (categoriasMedicao || categoriasDeMedicao).length &&
      (categoriasMedicao || categoriasDeMedicao).find((categoria) =>
        categoria.nome.includes("ALIMENTAÇÃO"),
      ).id;

    const valoresCategoriaAlimentacao = response_valores_periodos.data.filter(
      (valor) => valor.categoria_medicao === idCategoriaAlimentacao,
    );
    const tiposAlimentacaoRecreio = getTiposAlimentacaoRecreio();
    const linhasTabelaAlimentacaoCEI =
      ehRecreioNasFerias() && (ehGrupoColaboradores() || ehRecreioEmeiDaCemei())
        ? formatarLinhasTabelaAlimentacaoEmeiDaCemei(
            tiposAlimentacaoRecreio,
            false,
            [],
            false,
            true,
          )
        : formatarLinhasTabelaAlimentacaoCEI(
            [],
            periodoGrupo.nome_periodo_grupo,
            getFaixasEtariasRecreio(valoresCategoriaAlimentacao),
            null,
            valoresCategoriaAlimentacao,
            ehRecreioNasFerias(),
          );
    setTabelaAlimentacaoRows(linhasTabelaAlimentacaoCEI);

    let linhasTabelasDietasCEI = [];
    if (!ehGrupoColaboradores()) {
      linhasTabelasDietasCEI = formatarLinhasTabelasDietasCEI(
        [],
        periodoGrupo,
        response_valores_periodos.data.filter(
          (valor) => valor.categoria_medicao !== idCategoriaAlimentacao,
        ),
      );
    }
    setTabelaDietaRows(linhasTabelasDietasCEI);

    let categoriasParaDeletar = [];
    (categoriasMedicao || categoriasDeMedicao).forEach(
      (categoria) =>
        !response_valores_periodos.data.find(
          (valor) => valor.categoria_medicao === categoria.id,
        ) && categoriasParaDeletar.push(categoria.id),
    );
    const novasCategoriasMedicao = (
      categoriasMedicao || categoriasDeMedicao
    ).filter((categoria) => {
      return !categoriasParaDeletar.includes(categoria.id);
    });
    setCategoriasDeMedicao(novasCategoriasMedicao);
    return novasCategoriasMedicao;
  };

  const getPeriodosInclusaoContinuaAsyncHelper = async (
    mesSolicitacao,
    anoSolicitacao,
    solicitacao,
    periodosSimples,
    lanche4h,
    periodoGrupo,
    setTabelaAlimentacaoRows,
    setTabelaDietaRows,
    setTabelaDietaEnteralRows,
  ) => {
    let periodos;
    let tiposAlimentacao = [];
    const response = await getPeriodosInclusaoContinua({
      mes: mesSolicitacao,
      ano: anoSolicitacao,
      escola: solicitacao.escola_uuid,
    });
    if (response.status === HTTP_STATUS.OK) {
      periodos = response.data.periodos;
    } else {
      toastError(
        "Erro ao carregar períodos de inclusão contínua. Tente novamente mais tarde.",
      );
      periodos = periodosSimples[0];
    }
    Object.keys(periodos).forEach((periodo) => {
      let tipos;
      if (ehEscolaTipoCEMEI({ nome: solicitacao.escola })) {
        tipos = periodosSimples.find(
          (p) =>
            p.periodo_escolar.nome === periodo &&
            p.tipo_unidade_escolar.iniciais === "EMEI",
        ).tipos_alimentacao;
      } else {
        tipos = periodosSimples.find(
          (p) => p.periodo_escolar.nome === periodo,
        ).tipos_alimentacao;
      }
      tiposAlimentacao = [...tiposAlimentacao, ...tipos, ...lanche4h];
    });
    const tipos_alimentacao = removeObjetosDuplicados(tiposAlimentacao, "nome");
    const tiposAlimentacaoFormatadas = formatarLinhasTabelaAlimentacao(
      tipos_alimentacao,
      periodoGrupo,
      solicitacao,
    );
    setTabelaAlimentacaoRows(tiposAlimentacaoFormatadas);
    const linhasTabelasDietas = formatarLinhasTabelasDietas(tipos_alimentacao);
    setTabelaDietaRows(linhasTabelasDietas);
    const cloneLinhasTabelasDietas = deepCopy(linhasTabelasDietas);
    const linhasTabelaDietaEnteral = formatarLinhasTabelaDietaEnteral(
      tipos_alimentacao,
      cloneLinhasTabelasDietas,
    );
    setTabelaDietaEnteralRows(linhasTabelaDietaEnteral);
  };

  const diaEhFeriado = (dia) => {
    return feriadosNoMes.find(
      (diaFeriado) => String(diaFeriado.dia) === String(dia),
    );
  };

  const diaEhFeriadoByIndex = (index) => {
    return feriadosNoMes.find(
      (diaFeriado) => String(diaFeriado.dia) === String(weekColumns[index].dia),
    );
  };

  const diaEhNaoLetivoEDeSemana = (dia) => {
    const dateObj = new Date(
      `${anoSolicitacao}-${mesSolicitacao}-${(parseInt(dia) + 1)
        .toString()
        .padStart(2, "0")}`,
    );
    return (
      diasCalendario?.find(
        (diaCalendario) =>
          String(diaCalendario.dia) === String(dia) &&
          !diaCalendario.dia_letivo,
      ) && !ehFimDeSemana(dateObj)
    );
  };

  const diaEhNaoLetivoEDeSemanaByIndex = (index) => {
    const dateObj = new Date(
      `${anoSolicitacao}-${mesSolicitacao}-${(
        parseInt(weekColumns[index].dia) + 1
      )
        .toString()
        .padStart(2, "0")}`,
    );
    return (
      diasCalendario?.find(
        (diaCalendario) =>
          String(diaCalendario.dia) === String(weekColumns[index].dia) &&
          !diaCalendario.dia_letivo,
      ) && !ehFimDeSemana(dateObj)
    );
  };

  const diaEhLetivoSIGPAE = (dia) => {
    const diaFormatado = String(dia).padStart(2, "0");
    const mesFormatado = String(mesSolicitacao).padStart(2, "0");
    const dataFormatada = `${diaFormatado}/${mesFormatado}/${anoSolicitacao}`;

    const entrada = diasLetivosSIGPAE.find((d) => d.data === dataFormatada);
    if (!entrada) return false;

    const nomePeriodo =
      periodoGrupo?.periodo_escolar ?? periodoGrupo?.nome_periodo_grupo ?? "";
    const periodoNormalizado = nomePeriodo
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .trim();

    return entrada.periodos_escolares.includes(periodoNormalizado);
  };

  const diaEhSuspensaoAtividade = (dia) => {
    if (diaEhLetivoSIGPAE(dia)) return false;

    const diaFormatado = String(dia).padStart(2, "0");
    const dataFormatada = `${diaFormatado}/${mesSolicitacao}/${anoSolicitacao}`;

    return diasSuspensaoAtividades.some((d) => d.data === dataFormatada);
  };

  const diaForaDoPeriodoApontamento = (dia) =>
    !diaDentroDoPeriodoApontamento(solicitacao, dia);

  const colunaDesabilitada = (dia) =>
    validacaoSemana(dia, semanaSelecionada) || diaForaDoPeriodoApontamento(dia);

  const ehDiaNaoLetivoOuFeriado = (column, categoria) => {
    return (
      !["Mês anterior", "Mês posterior"].includes(
        values[
          `frequencia__dia_${column.dia}__categoria_${
            categoria.id
          }__uuid_medicao_periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(
            0,
            5,
          )}`
        ],
      ) &&
      !["Mês anterior", "Mês posterior"].includes(
        values[
          `lanche_emergencial__dia_${column.dia}__categoria_${
            categoria.id
          }__uuid_medicao_periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(
            0,
            5,
          )}`
        ],
      ) &&
      (diaEhFeriado(column.dia) ||
        diaEhNaoLetivoEDeSemana(column.dia) ||
        diaEhSuspensaoAtividade(column.dia)) &&
      !validacaoSemana(column.dia, semanaSelecionada) &&
      !diaEhLetivoSIGPAE(column.dia)
    );
  };

  const ehDiaNaoLetivoOuFeriadoByIndex = (index, categoria) => {
    return (
      !["Mês anterior", "Mês posterior"].includes(
        values[
          `frequencia__dia_${weekColumns[index].dia}__categoria_${
            categoria.id
          }__uuid_medicao_periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(
            0,
            5,
          )}`
        ],
      ) &&
      !["Mês anterior", "Mês posterior"].includes(
        values[
          `lanche_emergencial__dia_${weekColumns[index].dia}__categoria_${
            categoria.id
          }__uuid_medicao_periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(
            0,
            5,
          )}`
        ],
      ) &&
      (diaEhFeriadoByIndex(index) ||
        diaEhNaoLetivoEDeSemanaByIndex(index) ||
        diaEhSuspensaoAtividade(weekColumns[index].dia)) &&
      !validacaoSemana(weekColumns[index].dia, semanaSelecionada) &&
      !diaEhLetivoSIGPAE(weekColumns[index].dia)
    );
  };

  const ehEMEIdaCEMEI = () => {
    return (
      ehEscolaTipoCEMEI({ nome: solicitacao.escola }) &&
      periodoGrupoSelecionado &&
      periodosGruposMedicao
        .find(
          (periodoGrupo_) =>
            periodoGrupo_.uuid_medicao_periodo_grupo ===
            periodoGrupoSelecionado.uuid_medicao_periodo_grupo,
        )
        .nome_periodo_grupo.includes("Infantil")
    );
  };

  const ehEscolaComEstruturaCei = () =>
    ehEscolaTipoCEI({ nome: solicitacao.escola }) ||
    ehRecreioCeiDaCemei() ||
    (ehEscolaTipoCEMEI({ nome: solicitacao.escola }) &&
      ["INTEGRAL", "PARCIAL"].includes(periodoGrupo.nome_periodo_grupo));

  const formatarTabelasProgramasEProjetos = async () => {
    const response_get_tipos_alimentacao = await getTiposDeAlimentacao();
    if (response_get_tipos_alimentacao.status !== HTTP_STATUS.OK) {
      toastError(
        "Erro ao carregar tipos de alimentação. Tente novamente mais tarde.",
      );
    }

    const lanche4h = response_get_tipos_alimentacao.data.results.filter(
      (tipo_alimentacao) => tipo_alimentacao.nome === "Lanche 4h",
    );

    await getPeriodosInclusaoContinuaAsyncHelper(
      mesSolicitacao,
      anoSolicitacao,
      solicitacao,
      periodosSimples,
      lanche4h,
      periodoGrupo,
      setTabelaAlimentacaoRows,
      setTabelaDietaRows,
      setTabelaDietaEnteralRows,
    );
  };

  const formatarTabelasRecreioNasFerias = () => {
    const tiposAlimentacaoRecreio = getTiposAlimentacaoRecreio();
    const tiposAlimentacaoFormatadas = formatarLinhasTabelaAlimentacao(
      tiposAlimentacaoRecreio,
      periodoGrupo,
      solicitacao,
    );
    const indexMatriculados = tiposAlimentacaoFormatadas.findIndex(
      (row) => row.name === "matriculados",
    );
    if (indexMatriculados !== -1) {
      tiposAlimentacaoFormatadas[indexMatriculados] = {
        nome: "Participantes",
        name: "participantes",
        uuid: null,
      };
    }
    const indexNumeroDeAlunos = tiposAlimentacaoFormatadas.findIndex(
      (row) => row.name === "numero_de_alunos",
    );
    if (indexNumeroDeAlunos !== -1) {
      tiposAlimentacaoFormatadas[indexNumeroDeAlunos] = {
        nome: "Participantes",
        name: "participantes",
        uuid: null,
      };
    }
    setTabelaAlimentacaoRows(tiposAlimentacaoFormatadas);
    const linhasTabelasDietas = formatarLinhasTabelasDietas(
      tiposAlimentacaoRecreio,
    );
    setTabelaDietaRows(linhasTabelasDietas);
    const cloneLinhasTabelasDietas = deepCopy(linhasTabelasDietas);
    const linhasTabelaDietaEnteral = formatarLinhasTabelaDietaEnteral(
      tiposAlimentacaoRecreio,
      cloneLinhasTabelasDietas,
    );
    setTabelaDietaEnteralRows(linhasTabelaDietaEnteral);
  };

  const formatarTabelasPeriodoEscolar = async () => {
    let periodo;
    if (periodoGrupo.nome_periodo_grupo.includes("Infantil")) {
      periodo = periodosSimples.find(
        (periodo) =>
          `Infantil ${periodo.periodo_escolar.nome}` ===
            periodoGrupo.nome_periodo_grupo &&
          periodo.tipo_unidade_escolar.iniciais === "EMEI",
      );
    } else {
      periodo = periodosSimples.find(
        (periodo) => periodo.periodo_escolar.nome === periodoEscolar,
      );
    }
    const tipos_alimentacao = periodo.tipos_alimentacao;
    const ehPeriodoSimples = periodosSimples
      .map((periodo) => periodo.periodo_escolar.nome)
      .includes(periodoGrupo.nome_periodo_grupo);
    let alimentacoesLancamentosEspeciais = null;
    if (ehPeriodoSimples || ehEMEIdaCEMEI()) {
      const response_permissoes_lancamentos_especiais_mes_ano_por_periodo =
        await getPermissoesLancamentosEspeciaisMesAnoPorPeriodoAsync(
          solicitacao.escola_uuid,
          mesSolicitacao,
          anoSolicitacao,
          periodoGrupo.nome_periodo_grupo.includes(" ")
            ? periodoGrupo.nome_periodo_grupo.split(" ")[1]
            : periodoGrupo.nome_periodo_grupo,
        );
      alimentacoesLancamentosEspeciais =
        response_permissoes_lancamentos_especiais_mes_ano_por_periodo.alimentacoes_lancamentos_especiais;
      setAlimentacoesLancamentosEspeciais(
        response_permissoes_lancamentos_especiais_mes_ano_por_periodo.alimentacoes_lancamentos_especiais?.map(
          (ali) => ali.name,
        ),
      );
      setDataInicioPermissoes(
        response_permissoes_lancamentos_especiais_mes_ano_por_periodo.data_inicio_permissoes,
      );
    }
    const tiposAlimentacaoFormatadas = formatarLinhasTabelaAlimentacao(
      tipos_alimentacao,
      periodoGrupo,
      solicitacao,
      periodo.periodo_escolar.eh_periodo_especifico,
      ehPeriodoSimples || ehEMEIdaCEMEI(),
      alimentacoesLancamentosEspeciais,
    );
    setTabelaAlimentacaoRows(tiposAlimentacaoFormatadas);
    const linhasTabelasDietas = formatarLinhasTabelasDietas(tipos_alimentacao);
    setTabelaDietaRows(linhasTabelasDietas);
    const cloneLinhasTabelasDietas = deepCopy(linhasTabelasDietas);
    const linhasTabelaDietaEnteral = formatarLinhasTabelaDietaEnteral(
      tipos_alimentacao,
      cloneLinhasTabelasDietas,
    );
    setTabelaDietaEnteralRows(linhasTabelaDietaEnteral);
  };

  const formatarTabelasPorCategoria = async (
    response_valores_periodos,
    categoriasMedicao,
  ) => {
    if (ehEscolaComEstruturaCei()) {
      formatarLinhasTabelasCEIHelper(
        periodoGrupo,
        solicitacao,
        response_valores_periodos,
        categoriasMedicao,
        categoriasDeMedicao,
        setTabelaAlimentacaoRows,
        setTabelaDietaRows,
        setCategoriasDeMedicao,
      );
    } else if (periodoGrupo.nome_periodo_grupo === "ETEC") {
      setTabelaEtecAlimentacaoRows(formatarLinhasTabelaEtecAlimentacao());
    } else if (periodoGrupo.nome_periodo_grupo.includes("Solicitações")) {
      setTabelaSolicitacoesAlimentacaoRows(
        formatarLinhasTabelaSolicitacoesAlimentacao(
          !ehGrupoSolicitacoesExtraordinarias(),
        ),
      );
    } else if (periodoGrupo.nome_periodo_grupo === "Programas e Projetos") {
      await formatarTabelasProgramasEProjetos();
    } else if (ehRecreioNasFerias()) {
      formatarTabelasRecreioNasFerias();
    } else {
      await formatarTabelasPeriodoEscolar();
    }
  };

  const ehPeriodoIntegralCeiOuCemeiCei = () =>
    periodoGrupo?.nome_periodo_grupo === "INTEGRAL" &&
    (ehEscolaTipoCEI({ nome: solicitacao.escola }) ||
      ehEscolaTipoCEMEI({ nome: solicitacao.escola }));

  const faixaEtariaMaiorDeUmAno = (uuidFaixaEtaria) => {
    const valorFaixaEtaria = (valoresLancamentos || []).find(
      (valor) =>
        String(valor.faixa_etaria) === String(uuidFaixaEtaria) &&
        valor.faixa_etaria_inicio !== null &&
        valor.faixa_etaria_inicio !== undefined,
    );
    return valorFaixaEtaria
      ? Number(valorFaixaEtaria.faixa_etaria_inicio) >= 12
      : false;
  };

  const exibeTooltipKitLanchePasseio = (row, column, categoria) => {
    if (
      row.name !== "frequencia" ||
      !faixaEtariaMaiorDeUmAno(row.uuid) ||
      !diasComApontamentoKitLanchePasseio.has(String(column.dia))
    ) {
      return false;
    }

    if (categoria.nome === "ALIMENTAÇÃO") {
      return true;
    }

    if (!categoria.nome.includes("DIETA")) {
      return false;
    }

    return (valoresLancamentos || []).some(
      (valor) =>
        valor.nome_campo === "frequencia" &&
        String(valor.categoria_medicao) === String(categoria.id) &&
        String(valor.faixa_etaria) === String(row.uuid) &&
        String(valor.dia) === String(column.dia) &&
        Number(valor.valor) > 0,
    );
  };

  const carregarInclusoesAutorizadasKitLanchePasseio = async () => {
    const params = {
      escola_uuid: solicitacao.escola_uuid,
      tipo_solicitacao: "Inclusão de",
      mes: mesSolicitacao,
      ano: anoSolicitacao,
      periodos_escolares: [periodoGrupo.nome_periodo_grupo],
      excluir_inclusoes_continuas: true,
    };
    if (ehEscolaTipoCEMEI({ nome: solicitacao.escola })) {
      params.cemei_cei = true;
    }
    const response = await getSolicitacoesInclusoesAutorizadasEscola(params);
    return response?.data?.results || [];
  };

  const carregarDiasComApontamentoKitLanchePasseio = async (valores) => {
    if (!ehPeriodoIntegralCeiOuCemeiCei()) {
      setDiasComApontamentoKitLanchePasseio(new Set());
      return;
    }

    try {
      const responseKitLanches =
        await getSolicitacoesKitLanchesAutorizadasEscola({
          escola_uuid: solicitacao.escola_uuid,
          tipo_solicitacao: "Kit Lanche",
          mes: mesSolicitacao,
          ano: anoSolicitacao,
          eh_cei: true,
        });
      const kitLanchesAutorizados = responseKitLanches?.data?.results || [];
      if (!kitLanchesAutorizados.length) {
        setDiasComApontamentoKitLanchePasseio(new Set());
        return;
      }
      const inclusoesAutorizadasKit =
        await carregarInclusoesAutorizadasKitLanchePasseio();
      const dias = calcularDiasComApontamentoKitLanchePasseio(
        valores,
        kitLanchesAutorizados,
        inclusoesAutorizadasKit,
      );
      setDiasComApontamentoKitLanchePasseio(dias);
    } catch {
      setDiasComApontamentoKitLanchePasseio(new Set());
    }
  };

  const carregarSolicitacoesAutorizadas = async () => {
    if (
      !ehEscolaTipoCEI({ nome: solicitacao.escola }) &&
      periodosSimples.find(
        (periodo) =>
          periodo.periodo_escolar.nome === periodoGrupo.nome_periodo_grupo,
      )
    ) {
      const response_inclusoes_autorizadas =
        await getSolicitacoesInclusaoAutorizadasAsync(
          solicitacao.escola_uuid,
          mesSolicitacao,
          anoSolicitacao,
          [periodoGrupo.nome_periodo_grupo],
        );
      setInclusoesAutorizadas(response_inclusoes_autorizadas);

      const response_alteracoes_alimentacao_autorizadas =
        await getSolicitacoesAlteracoesAlimentacaoAutorizadasAsync(
          solicitacao.escola_uuid,
          mesSolicitacao,
          anoSolicitacao,
          periodoGrupo.nome_periodo_grupo,
          false,
          new URLSearchParams(window.location.search).get("recreio_nas_ferias"),
        );
      setAlteracoesAlimentacaoAutorizadas(
        response_alteracoes_alimentacao_autorizadas,
      );

      const response_suspensoes_autorizadas =
        await getSolicitacoesSuspensoesAutorizadasAsync(
          solicitacao.escola_uuid,
          mesSolicitacao,
          anoSolicitacao,
          periodoGrupo.nome_periodo_grupo,
        );
      setSuspensoesAutorizadas(response_suspensoes_autorizadas);
    }
  };

  const getTiposAlimentacaoInclusoesContinuas = (inclusoesAutorizadas) => {
    const tiposAlimentacao = [];
    (Array.isArray(inclusoesAutorizadas) ? inclusoesAutorizadas : []).forEach(
      (inclusao) => {
        const alimentacoes = inclusao?.alimentacoes;
        if (typeof alimentacoes !== "string") return;
        alimentacoes.split(",").forEach((alimentacao) => {
          const nome = alimentacao.trim();
          if (nome && !tiposAlimentacao.includes(nome)) {
            tiposAlimentacao.push(nome);
          }
        });
      },
    );
    return tiposAlimentacao;
  };

  const carregarTiposAlimentacaoInclusaoContinua = async () => {
    try {
      const responsePeriodos = await getPeriodosInclusaoContinua({
        mes: mesSolicitacao,
        ano: anoSolicitacao,
        escola: solicitacao.escola_uuid,
      });
      const periodos =
        responsePeriodos?.status === HTTP_STATUS.OK
          ? Object.keys(responsePeriodos.data.periodos || {})
          : [];

      const params = {
        escola_uuid: solicitacao.escola_uuid,
        tipo_solicitacao: "Inclusão de",
        mes: mesSolicitacao,
        ano: anoSolicitacao,
        periodos_escolares: periodos,
        tipo_doc: "INC_ALIMENTA_CONTINUA",
      };
      if (ehEscolaTipoCEMEI({ nome: solicitacao.escola })) {
        params.cemei_emei = true;
      }

      const response = await getSolicitacoesInclusoesAutorizadasEscola(params);
      const inclusoes = response?.data?.results || [];

      return getTiposAlimentacaoInclusoesContinuas(inclusoes);
    } catch {
      return [];
    }
  };

  useEffect(() => {
    if (ehGrupoEscolaAberta()) {
      return;
    }

    if (
      ehEscolaTipoCEMEI({ nome: solicitacao.escola })
        ? showTabelaLancamentosPeriodo && periodoGrupoSelecionado
        : showTabelaLancamentosPeriodo
    ) {
      const formatarTabelasAsync = async () => {
        try {
          setLoading(true);
          const dataReferencia = getDataReferencia();
          setData(dataReferencia);
          const params_get_valores_periodos = {
            uuid_medicao_periodo_grupo: periodoGrupo.uuid_medicao_periodo_grupo,
          };
          const response_valores_periodos = semMedicao
            ? { data: [] }
            : await getValoresPeriodosLancamentos(params_get_valores_periodos);
          setValoresLancamentos(response_valores_periodos.data);
          const valoresDietasAutorizadas =
            response_valores_periodos?.data.filter(
              (valor) => valor.nome_campo === "dietas_autorizadas",
            );

          const somaPorCategoria = montarSomaPorCategoria(
            valoresDietasAutorizadas,
          );

          response_valores_periodos.data = filtrarValoresDietasSemSoma(
            response_valores_periodos.data,
            somaPorCategoria,
          );

          setValoresLancamentos(response_valores_periodos.data);

          await carregarDiasComApontamentoKitLanchePasseio(
            response_valores_periodos.data,
          );

          const tiposAlimentacaoInclusaoContinua =
            periodoGrupo.nome_periodo_grupo === "Programas e Projetos"
              ? await carregarTiposAlimentacaoInclusaoContinua()
              : [];

          let categoriasMedicao = await getCategoriasDeMedicaoAsyncHelper(
            categoriasDeMedicao,
            setCategoriasDeMedicao,
            periodoGrupo,
            solicitacao,
            somaPorCategoria,
            tiposAlimentacaoInclusaoContinua,
          );
          setTabItemsSemanas(getTabItemsSemanas(dataReferencia));

          const valoresMatriculados = response_valores_periodos?.data.filter(
            (valor) => valor.nome_campo === "matriculados",
          );

          tabAlunosEmebs(
            solicitacao?.escola_eh_emebs === true,
            { data: valoresMatriculados },
            { data: valoresDietasAutorizadas },
            setAlunosTabSelecionada,
            setTabItemsAlunosEmebs,
          );

          await formatarTabelasPorCategoria(
            response_valores_periodos,
            categoriasMedicao,
          );

          await carregarSolicitacoesAutorizadas();
          setPeriodoGrupoSelecionado(null);
          setLoading(false);
          setErroAPI("");
        } catch (error) {
          setLoading(false);
          setErroAPI(
            `Erro ao carregar período ${periodoGrupo.nome_periodo_grupo}. Tente novamente mais tarde. "${error}"`,
          );
        }
      };
      formatarTabelasAsync();
    }
  }, [showTabelaLancamentosPeriodo]);

  const atualizarWeekColumnsRecreio = () => {
    const dataInicioRecreio = parse(
      solicitacao.recreio_nas_ferias.data_inicio,
      "dd/MM/yyyy",
      new Date(),
    );
    const diaSemanaInicio = getDay(dataInicioRecreio);
    const deslocamentoInicio = diaSemanaInicio === 0 ? 6 : diaSemanaInicio - 1;
    const inicioPrimeiraSemana = subDays(dataInicioRecreio, deslocamentoInicio);
    const inicioSemanaSelecionada = addDays(
      inicioPrimeiraSemana,
      7 * (Number(semanaSelecionada) - 1),
    );

    const diasSemana = Array.from({ length: 7 }, (_, index) => {
      const data = addDays(inicioSemanaSelecionada, index);
      return {
        dia: format(data, "dd"),
        mes: format(data, "MM"),
        ano: format(data, "yyyy"),
      };
    });
    const week = weekColumns.map((column) => {
      return {
        ...column,
        dia: diasSemana[column.position].dia,
        mes: diasSemana[column.position].mes,
        ano: diasSemana[column.position].ano,
      };
    });
    setWeekColumns(week);
  };

  const montarDiasDaSemana = (dataBase, diaDaSemanaNumerico) => {
    const diasSemana = [];
    diasSemana.unshift(format(dataBase, "dd"));
    for (let i = 1; i < diaDaSemanaNumerico; i++) {
      diasSemana.unshift(format(subDays(dataBase, i), "dd"));
    }
    for (let i = diaDaSemanaNumerico; i < 7; i++) {
      diasSemana.push(
        format(addDays(dataBase, i + 1 - diaDaSemanaNumerico), "dd"),
      );
    }
    return diasSemana;
  };

  const atualizarWeekColumnsSemanas = () => {
    let diaDaSemanaNumerico = getDay(startOfMonth(data)); // 0 representa Domingo

    if (diaDaSemanaNumerico === 0) {
      diaDaSemanaNumerico = 7;
    }
    if (data && Number(semanaSelecionada) === 1) {
      const diasSemana = montarDiasDaSemana(
        startOfMonth(data),
        diaDaSemanaNumerico,
      );
      setWeekColumns(
        weekColumns.map((column) => {
          return { ...column, dia: diasSemana[column["position"]] };
        }),
      );
    }
    if (data && Number(semanaSelecionada) !== 1) {
      const dia = addDays(
        startOfMonth(data),
        7 * (Number(semanaSelecionada) - 1),
      );
      const diasSemana = montarDiasDaSemana(dia, diaDaSemanaNumerico);
      setWeekColumns(
        weekColumns.map((column) => {
          return { ...column, dia: diasSemana[column["position"]] };
        }),
      );
    }
  };

  useEffect(() => {
    if (!data) {
      return;
    }

    if (ehRecreioNasFerias()) {
      atualizarWeekColumnsRecreio();
      return;
    }

    atualizarWeekColumnsSemanas();
  }, [data, semanaSelecionada]);

  useEffect(() => {
    if (periodosSimples?.length) {
      setExibirSpin(false);
    }
  }, [periodosSimples]);

  const onClickVisualizarFechar = async (periodoGrupo) => {
    setShowTabelaLancamentosPeriodo(!showTabelaLancamentosPeriodo);

    if (ehGrupoEscolaAberta()) {
      setLoading(false);
      if (!showTabelaLancamentosPeriodo) {
        setOcorrenciaExpandida();
        setSemanaSelecionada(1);
      }
      return;
    }

    if (ehEscolaTipoCEMEI({ nome: solicitacao.escola })) {
      setPeriodoEscolar(
        periodoGrupo.nome_periodo_grupo.includes(" ")
          ? periodoGrupo.nome_periodo_grupo.split(" ")[1]
          : periodoGrupo.nome_periodo_grupo,
      );
      setPeriodoGrupoSelecionado(periodoGrupo);
    } else {
      setPeriodoGrupoSelecionado(periodoGrupo.periodo_escolar);
      setPeriodoEscolar(periodoGrupo.periodo_escolar);
    }
    if (!showTabelaLancamentosPeriodo) {
      setLoading(true);
      setOcorrenciaExpandida();
      setSemanaSelecionada(1);
    } else {
      setErroAPI("");
    }
  };

  const escolherTabela = (categoria) => {
    if (
      categoria.nome.includes("DIETA") &&
      categoria.nome.includes("ENTERAL")
    ) {
      return tabelaDietaEnteralRows;
    } else if (categoria.nome.includes("DIETA")) {
      return tabelaDietaRows;
    } else if (categoria.nome.includes("SOLICITAÇÕES")) {
      return tabelaSolicitacoesAlimentacaoRows;
    } else if (
      periodoGrupo.nome_periodo_grupo === "ETEC" &&
      categoria.nome === "ALIMENTAÇÃO"
    ) {
      return tabelaEtecAlimentacaoRows;
    } else {
      return tabelaAlimentacaoRows;
    }
  };

  const onClickBotaoObservacao = (dia, categoriaId) => {
    let observacao;
    if (solicitacao?.escola_eh_emebs === true) {
      observacao = valoresLancamentos.find(
        (valor) =>
          valor.nome_campo === "observacoes" &&
          Number(valor.dia) === Number(dia) &&
          Number(valor.categoria_medicao) === Number(categoriaId) &&
          valor.infantil_ou_fundamental !== "N/A" &&
          ALUNOS_EMEBS[valor.infantil_ou_fundamental].key ===
            alunosTabSelecionada,
      );
    } else {
      observacao = valoresLancamentos.find(
        (valor) =>
          valor.nome_campo === "observacoes" &&
          Number(valor.dia) === Number(dia) &&
          Number(valor.categoria_medicao) === Number(categoriaId),
      );
    }
    let valorObservacao = null;
    if (observacao) {
      valorObservacao = observacao.valor;
    }
    setShowModalObservacaoDiaria(true);
    form.change(
      "data_lancamento",
      `${dia}/${mesSolicitacao}/${anoSolicitacao}`,
    );
    form.change("observacao_modal", valorObservacao);
  };

  const onChangeSemana = (key) => {
    setSemanaSelecionada(key);
  };

  const onChangeTabAlunos = (keyTabAlunos) => {
    setAlunosTabSelecionada(keyTabAlunos);
    Object.keys(values).forEach((key) => {
      if (
        key.includes("ckbox_dias_semana") &&
        key.includes(
          `uuid_medicao_periodo_grupo_${periodoGrupo?.uuid_medicao_periodo_grupo.slice(
            0,
            5,
          )}`,
        )
      ) {
        const diasParaCorrecaoInfantilouFundamentalEmebs =
          keyTabAlunos === INFANTIL_EMEBS.key
            ? diasParaCorrecaoInfantilEmebs
            : diasParaCorrecaoFundamentalEmebs;
        const keySplitted = key.split("__");
        const dia = keySplitted[1].match(/\d/g).join("");
        const idCategoria = keySplitted[2].match(/\d/g).join("");
        if (
          !diasParaCorrecaoInfantilouFundamentalEmebs.find(
            (diaParaCorrecaoInfantilouFundamentalEmebs) =>
              Number(diaParaCorrecaoInfantilouFundamentalEmebs.dia) ===
                Number(dia) &&
              Number(
                diaParaCorrecaoInfantilouFundamentalEmebs.categoria_medicao_id,
              ) === Number(idCategoria),
          )
        ) {
          form.change(key, false);
        }
        if (
          diasParaCorrecaoInfantilouFundamentalEmebs.find(
            (diaParaCorrecaoInfantilouFundamentalEmebs) =>
              Number(diaParaCorrecaoInfantilouFundamentalEmebs.dia) ===
                Number(dia) &&
              Number(
                diaParaCorrecaoInfantilouFundamentalEmebs.categoria_medicao_id,
              ) === Number(idCategoria),
          )
        ) {
          form.change(key, true);
        }
      }
    });
  };

  const ehInputParaCorrecao = (inputNameMedicao) => {
    return (
      Object.keys(values).filter(
        (key) =>
          key.includes(`ckbox_dias_semana__${inputNameMedicao}`) &&
          values[`ckbox_dias_semana__${inputNameMedicao}`],
      ).length > 0
    );
  };

  const onChangeDiaCorrecaoEscolaAberta = (diaInfo, isChecked) => {
    setDiasParaCorrecaoEscolaAberta((prevState) => {
      const semDiaSelecionado = prevState.filter(
        (diaParaCorrecao) =>
          String(diaParaCorrecao.dia) !== String(diaInfo.dia),
      );

      return isChecked ? [...semDiaSelecionado, diaInfo] : semDiaSelecionado;
    });
  };

  const resetValuesCorrecao = (uuidMedicaoPeriodoGrupo) => {
    setShowTabelaLancamentosPeriodo(false);
    setModoCorrecao(false);
    setDiasParaCorrecaoEscolaAberta([]);
    form.change(
      `descricao_correcao__periodo_grupo_${uuidMedicaoPeriodoGrupo.slice(
        0,
        5,
      )}`,
      "",
    );
    Object.keys(values).forEach((key) => {
      if (
        key.includes("ckbox_dias_semana") &&
        key.includes(
          `uuid_medicao_periodo_grupo_${uuidMedicaoPeriodoGrupo.slice(0, 5)}`,
        )
      ) {
        form.change(key, false);
      }
    });
  };

  const algumCheckboxMarcado = () => {
    if (ehGrupoEscolaAberta()) {
      return diasParaCorrecaoEscolaAberta.length > 0;
    }

    const listaChaves = Object.keys(values).filter((key) =>
      key.includes(`ckbox_dias_semana__`),
    );
    const resultado = listaChaves.some((chave) => values[chave] === true);
    return resultado;
  };

  const salvarCorrecao = async (uuidMedicaoPeriodoGrupo) => {
    const descricaoCorrecao =
      values[
        `descricao_correcao__periodo_grupo_${uuidMedicaoPeriodoGrupo.slice(
          0,
          5,
        )}`
      ];

    if (ehGrupoEscolaAberta()) {
      const payload = {
        uuids_valores_medicao_para_correcao:
          diasParaCorrecaoEscolaAberta.flatMap(
            (diaParaCorrecao) => diaParaCorrecao.uuids || [],
          ),
        dias_para_corrigir: diasParaCorrecaoEscolaAberta.map(
          (diaParaCorrecao) => ({
            dia: diaParaCorrecao.dia,
            categoria_medicao_uuid: diaParaCorrecao.categoria_medicao_uuid,
          }),
        ),
        justificativa: descricaoCorrecao,
      };
      const response = usuarioEhDRE()
        ? await drePedeCorrecaMedicao(uuidMedicaoPeriodoGrupo, payload)
        : await codaePedeCorrecaPeriodo(uuidMedicaoPeriodoGrupo, payload);

      if (response.status === HTTP_STATUS.OK) {
        toastSuccess("Solicitação de correção salva com sucesso");
      } else {
        toastError("Houve um erro ao salvar solicitação de correção");
      }

      getPeriodosGruposMedicaoAsync();
      resetValuesCorrecao(uuidMedicaoPeriodoGrupo);
      return;
    }

    let diasParaCorrigir;
    if (solicitacao?.escola_eh_emebs === true) {
      diasParaCorrigir = [
        ...diasParaCorrecaoInfantilEmebs,
        ...diasParaCorrecaoFundamentalEmebs,
      ];
    } else {
      diasParaCorrigir = diasParaCorrecao;
    }

    if (semMedicao) {
      const response = await codaeSolicitaCorrecaoAlimentacaoExtraordinaria(
        solicitacao.uuid,
        {
          dias_para_corrigir: diasParaCorrigir,
          justificativa: descricaoCorrecao,
        },
      );
      if (response.status === HTTP_STATUS.OK) {
        toastSuccess("Solicitação de correção salva com sucesso");
      } else {
        toastError("Houve um erro ao salvar solicitação de correção");
      }
      setValoresParaCorrecao({});
      getPeriodosGruposMedicaoAsync();
      setModoCorrecao(false);
      resetValuesCorrecao(uuidMedicaoPeriodoGrupo);
      return;
    }

    let uuidsValoresMedicaoParaCorrecao = [];
    if (!usaEstruturaCeiComFaixaEtaria()) {
      Object.keys(valoresParaCorrecao).forEach((key) => {
        const keySplitted = key.split("__");
        const nome_campo = keySplitted[0];
        const dia = keySplitted[1].match(/\d/g).join("");
        const idCategoria = keySplitted[2].match(/\d/g).join("");
        const lancamento = valoresLancamentos.find(
          (valor) =>
            valor.nome_campo === nome_campo &&
            Number(valor.dia) === Number(dia) &&
            Number(valor.categoria_medicao) === Number(idCategoria),
        );

        const uuidValorMedicao = lancamento.uuid;
        uuidsValoresMedicaoParaCorrecao.push(uuidValorMedicao);
      });
    } else {
      Object.keys(valoresParaCorrecao).forEach((key) => {
        const keySplitted = key.split("__");
        const nome_campo = keySplitted[0];
        const dia = keySplitted[2].match(/\d/g).join("");
        const idCategoria = keySplitted[3].match(/\d/g).join("");
        const lancamento = valoresLancamentos.find(
          (valor) =>
            valor.nome_campo === nome_campo &&
            Number(valor.dia) === Number(dia) &&
            Number(valor.categoria_medicao) === Number(idCategoria),
        );

        const uuidValorMedicao = lancamento.uuid;
        uuidsValoresMedicaoParaCorrecao.push(uuidValorMedicao);
      });
    }

    const descricao_correcao =
      values[
        `descricao_correcao__periodo_grupo_${uuidMedicaoPeriodoGrupo.slice(
          0,
          5,
        )}`
      ];
    let dias_para_corrigir;
    if (solicitacao?.escola_eh_emebs === true) {
      dias_para_corrigir = [
        ...diasParaCorrecaoInfantilEmebs,
        ...diasParaCorrecaoFundamentalEmebs,
      ];
    } else {
      dias_para_corrigir = diasParaCorrecao;
    }
    const payload = {
      uuids_valores_medicao_para_correcao: uuidsValoresMedicaoParaCorrecao,
      dias_para_corrigir: dias_para_corrigir,
      justificativa: descricao_correcao,
    };
    const response = usuarioEhDRE()
      ? await drePedeCorrecaMedicao(uuidMedicaoPeriodoGrupo, payload)
      : await codaePedeCorrecaPeriodo(uuidMedicaoPeriodoGrupo, payload);
    if (response.status === HTTP_STATUS.OK) {
      toastSuccess("Solicitação de correção salva com sucesso");
    } else {
      toastError("Houve um erro ao salvar solicitação de correção");
    }

    setValoresParaCorrecao({});
    getPeriodosGruposMedicaoAsync();
    setModoCorrecao(false);
    resetValuesCorrecao(uuidMedicaoPeriodoGrupo);
  };

  const cancelarCorrecao = (uuidMedicaoPeriodoGrupo) => {
    resetValuesCorrecao(uuidMedicaoPeriodoGrupo);
    toastWarn("Solicitação de correção cancelada");
  };

  const onChangeCheckBox = (column, categoria, periodoGrupo, isChecked) => {
    if (solicitacao?.escola_eh_emebs === true) {
      let setStateDiasParaCorrecaoEmebs =
        alunosTabSelecionada === INFANTIL_EMEBS.key
          ? setDiasParaCorrecaoInfantilEmebs
          : setDiasParaCorrecaoFundamentalEmebs;
      setStateDiasParaCorrecaoEmebs((prevState) => {
        if (isChecked) {
          if (
            !prevState.find(
              (diaParaCorrecaoEmebs) =>
                Number(diaParaCorrecaoEmebs.dia) === Number(column.dia) &&
                Number(diaParaCorrecaoEmebs.categoria_medicao_id) ===
                  Number(categoria.id),
            )
          ) {
            return [
              ...prevState,
              {
                dia: column.dia,
                categoria_medicao_uuid: categoria.uuid,
                categoria_medicao_id: categoria.id,
                infantil_ou_fundamental: Object.entries(ALUNOS_EMEBS).filter(
                  ([, value]) => value.key === alunosTabSelecionada,
                )[0][0],
              },
            ];
          } else {
            return prevState;
          }
        } else {
          return prevState.filter(
            (diaCorrecao) =>
              diaCorrecao.dia !== column.dia ||
              diaCorrecao.categoria_medicao_uuid !== categoria.uuid,
          );
        }
      });
    } else {
      setDiasParaCorrecao((prevState) => {
        if (isChecked) {
          return [
            ...prevState,
            {
              dia: column.dia,
              categoria_medicao_uuid: categoria.uuid,
            },
          ];
        } else {
          return prevState.filter(
            (diaCorrecao) =>
              diaCorrecao.dia !== column.dia ||
              diaCorrecao.categoria_medicao_uuid !== categoria.uuid,
          );
        }
      });
    }

    const chaveBase = `dia_${column.dia}__categoria_${
      categoria.id
    }__uuid_medicao_periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(
      0,
      5,
    )}`;
    const keys = Object.keys(values).filter((key) => key.includes(chaveBase));

    if (isChecked) {
      const novosValores = keys.reduce((obj, key) => {
        if (!key.includes("ckbox_dias_semana") && values[key]) {
          obj[key] = values[key];
        }
        return obj;
      }, {});
      setValoresParaCorrecao({ ...valoresParaCorrecao, ...novosValores });
    } else {
      const valoresAtualizados = { ...valoresParaCorrecao };
      keys.forEach((key) => {
        delete valoresAtualizados[key];
      });
      setValoresParaCorrecao(valoresAtualizados);
    }
  };

  const getClassNameToNextInput = (row, column, categoria, index) => {
    if (
      row.name !== "observacoes" &&
      column &&
      index + 1 < escolherTabela(categoria).length - 1
    ) {
      return `${escolherTabela(categoria)[index + 1].name}__dia_${
        column.dia
      }__categoria_${categoria.id}`;
    } else {
      return undefined;
    }
  };

  const getClassNameToPrevInput = (row, column, categoria, index) => {
    if (
      row.name !== "frequencia" &&
      column &&
      escolherTabela(categoria)[index - 1]
    ) {
      return `${escolherTabela(categoria)[index - 1].name}__dia_${
        column.dia
      }__categoria_${categoria.id}`;
    }
    return undefined;
  };

  const getNameFieldInputValueMedicao = (row, column, categoria) => {
    if (usaEstruturaCeiComFaixaEtaria()) {
      return `${row.name}__faixa_${row.uuid}__dia_${column.dia}__categoria_${
        categoria.id
      }__uuid_medicao_periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(
        0,
        5,
      )}`;
    } else {
      return `${row.name}__dia_${column.dia}__categoria_${
        categoria.id
      }__uuid_medicao_periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(
        0,
        5,
      )}`;
    }
  };

  const linhaCeiFrequencia = (rowName) => {
    const ehCEIFrequencia =
      usaEstruturaCeiComFaixaEtaria() && rowName === "frequencia";
    return `${ehCEIFrequencia ? "linha-cei-frequencia" : ""}`;
  };

  const linhaCeiMatriculados = (rowName) => {
    const ehCEIMatriculados =
      usaEstruturaCeiComFaixaEtaria() &&
      ["matriculados", "participantes", "dietas_autorizadas"].includes(rowName);
    return `${ehCEIMatriculados ? "linha-cei-matriculado" : ""}`;
  };

  const criarAcaoAlternarDia = (e, column, categoria, periodoGrupo) => () => {
    const input = e.currentTarget.querySelector("input");
    onChangeCheckBox(column, categoria, periodoGrupo, input && input.checked);
  };

  const criarOnClickObservacao = (dia, categoriaId) => () =>
    onClickBotaoObservacao(dia, categoriaId);

  const exibirTabelaDeLancamentos = () =>
    !loading &&
    showTabelaLancamentosPeriodo &&
    ((tabelaAlimentacaoRows && tabelaDietaRows && tabelaDietaEnteralRows) ||
      tabelaSolicitacoesAlimentacaoRows ||
      tabelaEtecAlimentacaoRows ||
      (ehEscolaComEstruturaCei() && tabelaAlimentacaoRows)) &&
    valoresLancamentos;

  const definirTamanhoColunaTitulo = () => {
    if (modoCorrecao) {
      return 7;
    }
    if (
      [
        "MEDICAO_APROVADA_PELA_CODAE",
        "MEDICAO_CORRECAO_SOLICITADA_CODAE",
      ].includes(solicitacao.status)
    ) {
      return 12;
    }
    return 8;
  };

  const renderCabecalhoDoPeriodo = () => (
    <div className="content-section-acompanhamento-lancamento mb-3">
      <p className="mb-0">
        <b>{periodoGrupo.nome_periodo_grupo}</b>
      </p>
      <div className="content-section-acompanhamento-lancamento-right">
        <div
          className={`acompanhamento-status-lancamento me-3 ${
            [
              "MEDICAO_CORRECAO_SOLICITADA",
              "MEDICAO_CORRECAO_SOLICITADA_CODAE",
            ].includes(periodoGrupo.status)
              ? "red"
              : ""
          }`}
        >
          {PERIODO_STATUS_DE_PROGRESSO[periodoGrupo.status] &&
            PERIODO_STATUS_DE_PROGRESSO[periodoGrupo.status].nome}
        </div>
        {periodoGrupo.status !== "MEDICAO_SEM_LANCAMENTOS" && (
          <p
            className="visualizar-lancamento mb-0"
            data-testid={`visualizar-lancamento-${periodoGrupo.nome_periodo_grupo}`}
            role="button"
            tabIndex={0}
            aria-expanded={showTabelaLancamentosPeriodo}
            onClick={() => onClickVisualizarFechar(periodoGrupo)}
            onKeyDown={(e) =>
              acionaComEnterOuEspaco(e, () =>
                onClickVisualizarFechar(periodoGrupo),
              )
            }
          >
            <b>{showTabelaLancamentosPeriodo ? "FECHAR" : "VISUALIZAR"}</b>
          </p>
        )}
      </div>
    </div>
  );

  const renderTabsDeSemanasEAlunos = () => (
    <>
      <div className="weeks-tabs mb-2">
        <Tabs
          activeKey={semanaSelecionada}
          onChange={(key) => onChangeSemana(key)}
          type="card"
          className={`${
            semanaSelecionada === 1 ? "default-color-first-semana" : ""
          }`}
          items={tabItemsSemanas}
        />
      </div>
      {solicitacao?.escola_eh_emebs === true ? (
        <div className="alunos-tabs mb-2">
          <Tabs
            activeKey={alunosTabSelecionada}
            onChange={(key) => onChangeTabAlunos(key)}
            type="card"
            className={`${
              alunosTabSelecionada === 1 ? "default-color-first-aluno" : ""
            }`}
            items={tabItemsAlunosEmebs}
          />
        </div>
      ) : null}
    </>
  );

  const renderLogsDoPeriodo = () => (
    <>
      {usuarioEhDRE() && logPeriodoAprovado && (
        <div className="row">
          <div className="col-12">
            <p className="periodo-aprovado text-rigth">{`Período ${formatarNomePeriodo(
              periodoGrupo.nome_periodo_grupo,
            )}  aprovado em ${logPeriodoAprovado.criado_em}`}</p>
          </div>
        </div>
      )}

      {usuarioEhMedicao() && logPeriodoAprovadoCODAE && (
        <div className="row">
          <div className="col-12">
            <p className="periodo-aprovado text-rigth">{`Período ${formatarNomePeriodo(
              periodoGrupo.nome_periodo_grupo,
            )}  aprovado em ${logPeriodoAprovadoCODAE.criado_em}`}</p>
          </div>
        </div>
      )}
      {usuarioEhMedicao() && logPeriodoReprovadoCODAE && (
        <div className="row">
          <div className="col-12">
            <p className="periodo-aprovado text-rigth">{`Período ${formatarNomePeriodo(
              periodoGrupo.nome_periodo_grupo,
            )}  devolvido para ajustes pela CODAE em ${
              logPeriodoReprovadoCODAE.criado_em
            }`}</p>
          </div>
        </div>
      )}
      {usuarioEhDRE() && logPeriodoReprovado && (
        <div className="row">
          <div className="col-12">
            <p className="periodo-aprovado text-rigth">{`Período ${formatarNomePeriodo(
              periodoGrupo.nome_periodo_grupo,
            )}  devolvido para ajustes pela DRE em ${
              logPeriodoReprovado.criado_em
            }`}</p>
          </div>
        </div>
      )}
    </>
  );

  const renderCorrecaoEBotoes = () => (
    <>
      {modoCorrecao && (
        <>
          <div className="red">
            Selecione
            <b>
              {" "}
              nas tabelas acima os dias em que a unidade deve realizar as
              correções{" "}
            </b>
            e informe no campo abaixo todas as correções a serem realizadas.
          </div>
          <div className="mt-3">
            <p className="mb-0">
              Descrição da Correção <span className="red">*</span>
            </p>
            <Field
              component={CKEditorField}
              name={`descricao_correcao__periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(
                0,
                5,
              )}`}
              placeholder="Informe quais os pontos necessários de correção da Medição Inicial"
              required
            />
          </div>
        </>
      )}
      <div className="periodo-final-tabela-lancamento mb-4">
        <div className={`col-${definirTamanhoColunaTitulo()} ps-0 pe-4`}>
          <p className="section-title-conf-lancamentos periodo mb-0">
            {periodoGrupo.nome_periodo_grupo}
          </p>
        </div>
        {modoCorrecao ? (
          <div className="col-5 px-0">
            <Botao
              texto="Salvar Solicitação de Correção para UE"
              style={BUTTON_STYLE.GREEN}
              className="float-end"
              disabled={
                !process.env.IS_TEST &&
                (!values[
                  `descricao_correcao__periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(
                    0,
                    5,
                  )}`
                ] ||
                  !algumCheckboxMarcado())
              }
              onClick={() => setShowModalSalvarSolicitacao(true)} //
            />
            <Botao
              texto="Cancelar"
              style={BUTTON_STYLE.GREEN_OUTLINE_WHITE}
              className="me-3 float-end"
              onClick={() => setShowModalCancelarSolicitacao(true)}
            />
          </div>
        ) : (
          (exibirBotoesDRE || exibirBotoesCODAE) && (
            <div className={`botoes col-4 px-0 ${semMedicao ? "d-flex" : ""}`}>
              {semMedicao && <div className="col-6 me-3" />}
              <Botao
                texto="Solicitar Correção"
                style={BUTTON_STYLE.GREEN_OUTLINE_WHITE}
                className={semMedicao ? "col-5" : "col-6 me-3"}
                onClick={() => setModoCorrecao(true)}
                disabled={
                  semMedicao
                    ? false
                    : statusPermitidosCorrecaoDRE ||
                      statusPermitidosCorrecaoCODAE
                }
              />
              {!semMedicao && (
                <Botao
                  texto="Aprovar Período"
                  style={BUTTON_STYLE.GREEN}
                  className="col-5"
                  onClick={() => setShowModalAprovarPeriodo(true)}
                  disabled={
                    statusPermitidosAprovacaoDRE ||
                    statusPermitidosAprovacaoCODAE
                  }
                />
              )}
            </div>
          )
        )}
      </div>
    </>
  );

  return (
    <div key={key}>
      <Spin spinning={exibirSpin}>{renderCabecalhoDoPeriodo()}</Spin>
      {loading && (
        <div className="carregando-conteudo">
          <div className="text-logo-sigpae-loader text-center">
            <img src="/assets/image/sigpae-loader.gif" alt="sigpae-loader" />
            <div>Carregando...</div>
          </div>
        </div>
      )}
      {!!erroAPI && showTabelaLancamentosPeriodo && (
        <div className="text-center mb-3">{erroAPI}</div>
      )}
      {ehGrupoEscolaAberta() && showTabelaLancamentosPeriodo && (
        <>
          <p className="section-title-conf-lancamentos">Lançamentos da UE</p>
          <PeriodoLancamentoEscolaAberta
            solicitacao={solicitacao}
            somenteLeitura
            modoCorrecao={modoCorrecao}
            diasParaCorrecao={diasParaCorrecaoEscolaAberta}
            onChangeDiaCorrecao={onChangeDiaCorrecaoEscolaAberta}
          />
          {renderLogsDoPeriodo()}
          {renderCorrecaoEBotoes()}
          <hr />
          <ModalAprovarPeriodo
            showModal={showModalAprovarPeriodo}
            setShowModal={(value) => setShowModalAprovarPeriodo(value)}
            periodoGrupo={periodoGrupo}
            aprovarPeriodo={(nomePeridoFormatado) => {
              setShowTabelaLancamentosPeriodo(!showTabelaLancamentosPeriodo);
              aprovarPeriodo(periodoGrupo, nomePeridoFormatado);
            }}
          />
          <ModalCancelarCorrecao
            showModal={showModalCancelarSolicitacao}
            setShowModal={(value) => setShowModalCancelarSolicitacao(value)}
            cancelarCorrecao={() =>
              cancelarCorrecao(periodoGrupo.uuid_medicao_periodo_grupo)
            }
          />
          <ModalSalvarCorrecao
            showModal={showModalSalvarSolicitacao}
            setShowModal={(value) => setShowModalSalvarSolicitacao(value)}
            periodoGrupo={periodoGrupo}
            salvarCorrecao={() =>
              salvarCorrecao(periodoGrupo.uuid_medicao_periodo_grupo)
            }
          />
        </>
      )}
      {!ehGrupoEscolaAberta() && exibirTabelaDeLancamentos() && (
        <>
          <p className="section-title-conf-lancamentos">Lançamentos da UE</p>
          <div>
            {renderTabsDeSemanasEAlunos()}
            {categoriasDeMedicao &&
              categoriasDeMedicao.length > 0 &&
              categoriasDeMedicao.map((categoria, idx) => [
                <div key={categoria.id}>
                  <b
                    className={`pb-2 section-title ${ehEscolaTipoCEI({ nome: solicitacao.escola }) || ehRecreioCeiDaCemei() ? "com-linha" : ""}`}
                    data-testid={`categoria-${categoria.nome}`}
                  >
                    {categoria.nome}
                  </b>
                  <section className="tabela-tipos-alimentacao">
                    <article>
                      <div
                        className={"grid-table-tipos-alimentacao header-table"}
                      >
                        <div />
                        {weekColumns.map((column) => {
                          const idBase = `ckbox_dias_semana__dia_${column.dia}__categoria_${categoria.id}__uuid_medicao_periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(0, 5)}`;
                          return modoCorrecao &&
                            !diaForaDoPeriodoApontamento(column.dia) &&
                            exibirCheckBox(column, semanaSelecionada, {
                              inicio:
                                solicitacao?.recreio_nas_ferias?.data_inicio,
                              fim: solicitacao?.recreio_nas_ferias?.data_fim,
                            }) ? (
                            <div
                              className="dias-semana-tabela"
                              key={column.dia}
                            >
                              <span
                                className="input-dias-semana-tabela"
                                onClick={(e) => {
                                  const value = e.target.checked;
                                  onChangeCheckBox(
                                    column,
                                    categoria,
                                    periodoGrupo,
                                    value,
                                  );
                                }}
                                onKeyDown={(e) => {
                                  if (e.target !== e.currentTarget) {
                                    return;
                                  }
                                  acionaComEnterOuEspaco(
                                    e,
                                    criarAcaoAlternarDia(
                                      e,
                                      column,
                                      categoria,
                                      periodoGrupo,
                                    ),
                                  );
                                }}
                              >
                                <Field
                                  component={"input"}
                                  type="checkbox"
                                  data-testid={idBase}
                                  name={idBase}
                                />
                              </span>
                              <div
                                key={column.dia}
                                className={`label-dias-semana-tabela ${
                                  ehDiaNaoLetivoOuFeriado(column, categoria)
                                    ? "dia-nao-letivo-header"
                                    : ""
                                }`}
                              >
                                {column.dia}
                                {ehDiaNaoLetivoOuFeriado(column, categoria)
                                  ? " *"
                                  : ""}
                              </div>
                            </div>
                          ) : (
                            <div
                              className={`${
                                ehDiaNaoLetivoOuFeriado(column, categoria)
                                  ? "dia-nao-letivo-header"
                                  : ""
                              }`}
                              key={column.dia}
                            >
                              {column.dia}
                              {ehDiaNaoLetivoOuFeriado(column, categoria)
                                ? " *"
                                : ""}
                            </div>
                          );
                        })}
                      </div>
                      <div
                        className={"grid-table-tipos-alimentacao header-table"}
                      >
                        <div />
                        {diasSemana.map((dia, index) => (
                          <div
                            className={`${
                              ehDiaNaoLetivoOuFeriadoByIndex(index, categoria)
                                ? "dia-nao-letivo-header"
                                : ""
                            }`}
                            key={index}
                          >
                            {dia}
                          </div>
                        ))}
                      </div>
                      {escolherTabela(categoria).map((row, index) => {
                        return (
                          <Fragment key={index}>
                            <div
                              className={`grid-table-tipos-alimentacao body-table-alimentacao`}
                            >
                              {usaEstruturaCeiComFaixaEtaria() ? (
                                <div
                                  className={`linha-cei ${linhaCeiFrequencia(row.name)} ${linhaCeiMatriculados(row.name)}`}
                                >
                                  <b
                                    className={`nome-linha-cei ps-2 ${
                                      row.name === "observacoes" && "mt-2"
                                    }`}
                                  >
                                    {row.nome}
                                  </b>
                                  {row.name !== "observacoes" && (
                                    <b className="faixa-etaria ps-2">
                                      {row.faixa_etaria}
                                    </b>
                                  )}
                                </div>
                              ) : (
                                <div
                                  className={`nome-linha${
                                    alimentacoesLancamentosEspeciais?.includes(
                                      row.name,
                                    )
                                      ? " input-alimentacao-permissao-lancamento-especial"
                                      : ""
                                  }`}
                                >
                                  <b className="ps-2">{row.nome}</b>
                                </div>
                              )}
                              {weekColumns.map((column) => (
                                <div
                                  key={column.dia}
                                  className={`
                                      ${linhaCeiFrequencia(row.name)}
                                      ${
                                        colunaDesabilitada(column.dia)
                                          ? `input-desabilitado ${linhaCeiMatriculados(row.name)}`
                                          : row.name === "observacoes"
                                            ? "input-habilitado-observacoes"
                                            : `input-habilitado ${linhaCeiMatriculados(row.name)}`
                                      }${
                                        alimentacoesLancamentosEspeciais?.includes(
                                          row.name,
                                        )
                                          ? " input-alimentacao-permissao-lancamento-especial"
                                          : ""
                                      }`}
                                >
                                  {row.name === "observacoes" ? (
                                    !colunaDesabilitada(column.dia) && (
                                      <Botao
                                        texto={"Visualizar"}
                                        type={BUTTON_TYPE.BUTTON}
                                        style={BUTTON_STYLE.GREEN_OUTLINE_WHITE}
                                        onClick={criarOnClickObservacao(
                                          column.dia,
                                          categoria.id,
                                        )}
                                        disabled={desabilitarBotaoObservacoesConferenciaLancamentos(
                                          valoresLancamentos,
                                          column,
                                          categoria,
                                          solicitacao,
                                          alunosTabSelecionada,
                                        )}
                                      />
                                    )
                                  ) : (
                                    <div
                                      className={`field-values-input${
                                        ehInputParaCorrecao(
                                          `dia_${column.dia}__categoria_${
                                            categoria.id
                                          }__uuid_medicao_periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(
                                            0,
                                            5,
                                          )}`,
                                        ) &&
                                        modoCorrecao &&
                                        ![
                                          "Mês anterior",
                                          "Mês posterior",
                                        ].includes(
                                          values[
                                            `${row.name}__dia_${
                                              column.dia
                                            }__categoria_${
                                              categoria.id
                                            }__uuid_medicao_periodo_grupo_${periodoGrupo.uuid_medicao_periodo_grupo.slice(
                                              0,
                                              5,
                                            )}`
                                          ],
                                        )
                                          ? " input-para-correcao"
                                          : ""
                                      }${
                                        ehDiaNaoLetivoOuFeriado(
                                          column,
                                          categoria,
                                        )
                                          ? " dia-nao-letivo"
                                          : ""
                                      }`}
                                    >
                                      <Field
                                        className={`m-2`}
                                        component={InputValueMedicao}
                                        classNameToNextInput={getClassNameToNextInput(
                                          row,
                                          column,
                                          categoria,
                                          index,
                                        )}
                                        classNameToPrevInput={getClassNameToPrevInput(
                                          row,
                                          column,
                                          categoria,
                                          index,
                                        )}
                                        apenasNumeros
                                        name={getNameFieldInputValueMedicao(
                                          row,
                                          column,
                                          categoria,
                                        )}
                                        disabled={true}
                                        defaultValue={defaultValue(
                                          column,
                                          row,
                                          semanaSelecionada,
                                          valoresLancamentos,
                                          categoria,
                                          form,
                                          periodoGrupo,
                                          solicitacao,
                                          alunosTabSelecionada,
                                          usaEstruturaCeiComFaixaEtaria(),
                                        )}
                                        exibeTooltipPadraoRepeticaoDiasSobremesaDoce={
                                          !ehEscolaTipoCEI({
                                            nome: solicitacao.escola,
                                          }) &&
                                          exibirTooltipRepeticaoDiasSobremesaDoceDreCodae(
                                            semanaSelecionada,
                                            mesSolicitacao,
                                            anoSolicitacao,
                                            diasSobremesaDoce,
                                            column,
                                            row,
                                            categoria,
                                          )
                                        }
                                        exibeTooltipSobremesaAFDreCodae={
                                          !ehEscolaTipoCEI({
                                            nome: solicitacao.escola,
                                          }) &&
                                          (row.name === "sobremesa" ||
                                            row.name ===
                                              "repeticao_sobremesa") &&
                                          diasSobremesaAF?.includes(
                                            `${anoSolicitacao}-${mesSolicitacao}-${column.dia}`,
                                          )
                                        }
                                        exibeTooltipInclusaoAlimentacaoAutorizadaDreCodae={
                                          !ehEscolaTipoCEI({
                                            nome: solicitacao.escola,
                                          }) &&
                                          obterPeriodoDoGrupo(
                                            periodosSimples,
                                            periodoGrupo,
                                          ) &&
                                          exibirTooltipInclusaoAlimentacaoAutorizadaDreCodae(
                                            semanaSelecionada,
                                            inclusoesAutorizadas,
                                            column,
                                            row,
                                            categoria,
                                          )
                                        }
                                        exibeTooltipAlteracaoAlimentacaoAutorizadaDreCodae={
                                          !ehEscolaTipoCEI({
                                            nome: solicitacao.escola,
                                          }) &&
                                          obterPeriodoDoGrupo(
                                            periodosSimples,
                                            periodoGrupo,
                                          ) &&
                                          exibirTooltipAlteracaoAlimentacaoAutorizadaDreCodae(
                                            semanaSelecionada,
                                            alteracoesAlimentacaoAutorizadas,
                                            column,
                                            row,
                                            categoria,
                                          )
                                        }
                                        exibeTooltipSuspensaoAutorizadaFrequenciaDreCodae={
                                          !ehEscolaTipoCEI({
                                            nome: solicitacao.escola,
                                          }) &&
                                          obterPeriodoDoGrupo(
                                            periodosSimples,
                                            periodoGrupo,
                                          ) &&
                                          exibirTooltipSuspensaoAutorizadaFrequenciaDreCodae(
                                            semanaSelecionada,
                                            suspensoesAutorizadas,
                                            column,
                                            row,
                                            categoria,
                                            obterPeriodoDoGrupo(
                                              periodosSimples,
                                              periodoGrupo,
                                            ),
                                          )
                                        }
                                        exibeTooltipSuspensaoAutorizadaAlimentacaoDreCodae={
                                          !ehEscolaTipoCEI({
                                            nome: solicitacao.escola,
                                          }) &&
                                          obterPeriodoDoGrupo(
                                            periodosSimples,
                                            periodoGrupo,
                                          ) &&
                                          exibirTooltipSuspensaoAutorizadaAlimentacaoDreCodae(
                                            semanaSelecionada,
                                            suspensoesAutorizadas,
                                            column,
                                            row,
                                            categoria,
                                            obterPeriodoDoGrupo(
                                              periodosSimples,
                                              periodoGrupo,
                                            ),
                                          )
                                        }
                                        exibeTooltipKitLanchePasseio={exibeTooltipKitLanchePasseio(
                                          row,
                                          column,
                                          categoria,
                                        )}
                                      />
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </Fragment>
                        );
                      })}
                    </article>
                    {categoria.nome === "ALIMENTAÇÃO" &&
                      dataInicioPermissoes && (
                        <div className="legenda-lancamentos-especiais">
                          <div className="legenda-cor" />
                          <div>
                            Lançamento especial de alimentações liberado para
                            unidade em {dataInicioPermissoes} por CODAE
                          </div>
                        </div>
                      )}
                  </section>
                </div>,
                idx === 0 && categoriasDeMedicao.length > 1 && (
                  <LegendaDiasNaoLetivos
                    diasCalendario={diasCalendario}
                    feriadosNoMes={feriadosNoMes}
                    anoSolicitacao={anoSolicitacao}
                    mesSolicitacao={mesSolicitacao}
                    weekColumns={weekColumns}
                    values={values}
                    categoria={categoria}
                    periodoGrupo={periodoGrupo}
                    semanaSelecionada={semanaSelecionada}
                    diasLetivosSIGPAE={diasLetivosSIGPAE}
                    diasSuspensaoAtividades={diasSuspensaoAtividades}
                  />
                ),
              ])}
            <LegendaDiasNaoLetivos
              diasCalendario={diasCalendario}
              feriadosNoMes={feriadosNoMes}
              anoSolicitacao={anoSolicitacao}
              mesSolicitacao={mesSolicitacao}
              weekColumns={weekColumns}
              values={values}
              categoria={categoriasDeMedicao[0]}
              periodoGrupo={periodoGrupo}
              semanaSelecionada={semanaSelecionada}
              diasLetivosSIGPAE={diasLetivosSIGPAE}
              diasSuspensaoAtividades={diasSuspensaoAtividades}
            />
            {renderLogsDoPeriodo()}
            {renderCorrecaoEBotoes()}
            <hr />
          </div>
          <ModalAprovarPeriodo
            showModal={showModalAprovarPeriodo}
            setShowModal={(value) => setShowModalAprovarPeriodo(value)}
            periodoGrupo={periodoGrupo}
            aprovarPeriodo={(nomePeridoFormatado) => {
              setShowTabelaLancamentosPeriodo(!showTabelaLancamentosPeriodo);
              aprovarPeriodo(periodoGrupo, nomePeridoFormatado);
            }}
          />
          <ModalCancelarCorrecao
            showModal={showModalCancelarSolicitacao}
            setShowModal={(value) => setShowModalCancelarSolicitacao(value)}
            cancelarCorrecao={() =>
              cancelarCorrecao(periodoGrupo.uuid_medicao_periodo_grupo)
            }
          />
          <ModalSalvarCorrecao
            showModal={showModalSalvarSolicitacao}
            setShowModal={(value) => setShowModalSalvarSolicitacao(value)}
            periodoGrupo={periodoGrupo}
            salvarCorrecao={
              () => salvarCorrecao(periodoGrupo.uuid_medicao_periodo_grupo) //
            }
          />
          <Modal
            dialogClassName="modal-50w"
            show={showModalObservacaoDiaria}
            onHide={() => setShowModalObservacaoDiaria(false)}
          >
            <Modal.Header closeButton>
              <Modal.Title>Observação Diária</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <div className="col-4 mt-0">
                <label className="fw-bold">Data do Lançamento</label>
                <Field
                  className="data_lancamento_modal"
                  component={InputText}
                  name="data_lancamento"
                  disabled
                />
              </div>
              <div className="col-12 mt-3">
                <label className="fw-bold">Observação</label>
                <Field
                  component={CKEditorField}
                  name="observacao_modal"
                  disabled
                />
              </div>
            </Modal.Body>
            <Modal.Footer>
              <div className="col-12">
                <Botao
                  className="float-end"
                  texto="Voltar"
                  type={BUTTON_TYPE.BUTTON}
                  onClick={() => setShowModalObservacaoDiaria(false)}
                  style={BUTTON_STYLE.GREEN_OUTLINE}
                />
              </div>
            </Modal.Footer>
          </Modal>
        </>
      )}
    </div>
  );
};
