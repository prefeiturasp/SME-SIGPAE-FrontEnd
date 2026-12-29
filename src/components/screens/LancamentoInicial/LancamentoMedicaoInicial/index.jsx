import { CaretDownOutlined } from "@ant-design/icons";
import { Select, Skeleton, Spin } from "antd";
import { addMonths, format, getMonth, getYear, parse } from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import HTTP_STATUS from "http-status-codes";
import { useContext, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import CKEditorField from "src/components/Shareable/CKEditorField";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import {
  DETALHAMENTO_DO_LANCAMENTO,
  LANCAMENTO_MEDICAO_INICIAL,
} from "src/configs/constants";
import { EscolaSimplesContext } from "src/context/EscolaSimplesContext";
import { MeusDadosContext } from "src/context/MeusDadosContext";
import {
  ehEscolaTipoCEI,
  ehEscolaTipoCEMEI,
  escolaNaoPossuiAlunosRegulares,
  obterDataSimuladaDaUrl,
} from "src/helpers/utilities";
import { getVinculosTipoAlimentacaoPorEscola } from "src/services/cadastroTipoAlimentacao.service";
import { getEscolaSimples } from "src/services/escola.service";
import { getEscolaAbertaPorMesAno } from "src/services/medicaoInicial/escolaAberta.service";
import { getDataFinalizaMedicaoDezembro } from "src/services/medicaoInicial/dataFinalizaMedicaoDezembro.service";
import {
  deveBloquearFinalizacaoDezembro,
  deveBloquearFinalizacaoDezembroPelaUltimaSolicitacao,
  estaAntesDoFimDoPeriodoLetivo,
  montarSearchPeriodo,
  obterDataFinalizacaoMedicaoDezembro,
  obterDataSimulada,
  obterUltimoDiaAtendimentoEscolaAberta,
} from "./components/LancamentoPorPeriodo/helpers";
import {
  getDiasCalendario,
  getHistoricoEscola,
  getLanchesEmergenciaisDiarios,
  getUltimoDiaComSolicitacaoAutorizadaNoMes,
} from "src/services/medicaoInicial/periodoLancamentoMedicao.service";
import { getPeriodosPermissoesLancamentosEspeciaisMesAno } from "src/services/medicaoInicial/permissaoLancamentosEspeciais.service";
import {
  getPeriodosEscolaCemeiComAlunosEmei,
  getSolicitacaoMedicaoInicial,
  getSolicitacoesLancadas,
  retrieveSolicitacaoMedicaoInicial,
  updateSolicitacaoMedicaoInicial,
} from "src/services/medicaoInicial/solicitacaoMedicaoInicial.service";
import { listarRecreioNasFerias } from "src/services/recreioFerias.service";
import {
  ehIMRDaMedicao,
  ehMedicaoDividida,
  nomeEmpresaMedicao,
  ordenarPorInicioApontamento,
  podeFinalizarMedicaoDividida,
  rotuloComEmpresa,
} from "./helper";
import { FluxoDeStatusMedicaoInicial } from "./components/FluxoDeStatusMedicaoInicial";
import InformacoesEscola from "./components/InformacoesEscola";
import InformacoesMedicaoInicial from "./components/InformacoesMedicaoInicial";
import { InformacoesMedicaoInicialCEI } from "./components/InformacoesMedicaoInicialCEI";
import { LancamentoPorPeriodo } from "./components/LancamentoPorPeriodo";
import { LancamentoPorPeriodoCEI } from "./components/LancamentoPorPeriodoCEI";
import { obterModoOcorrencias } from "./components/BlocoOcorrencias/modoOcorrencias";
import Ocorrencias from "./components/Ocorrencias";
import { BUTTON_STYLE } from "src/components/Shareable/Botao/constants";
import Botao from "src/components/Shareable/Botao";
import { ModalHistoricoCorrecoesPeriodo } from "src/components/screens/LancamentoInicial/ConferenciaDosLancamentos/components/ModalHistoricoCorrecoesPeriodo/index.jsx";
import "./styles.scss";

const obterDataAtual = () => {
  return obterDataSimulada(obterDataSimuladaDaUrl()) || new Date();
};

export default () => {
  const { meusDados } = useContext(MeusDadosContext);
  const [ano, setAno] = useState(null);
  const [mes, setMes] = useState(null);
  const [cadastrosRecreioNasFerias, setCadastrosRecreioNasFerias] = useState();
  const [nomeTerceirizada, setNomeTerceirizada] = useState();
  const [objectoPeriodos, setObjectoPeriodos] = useState([]);
  const [periodoSelecionado, setPeriodoSelecionado] = useState(null);
  const [solicitacaoUuidSelecionada, setSolicitacaoUuidSelecionada] =
    useState(null);
  const [escolaInstituicao, setEscolaInstituicao] = useState(null);
  const [ehIMRLote, setEhIMRLote] = useState(false);
  const [loteEscolaSimples, setLoteEscolaSimples] = useState(null);
  const [periodosEscolaSimples, setPeriodosEscolaSimples] = useState(null);
  const [
    periodosEscolaCemeiComAlunosEmei,
    setPeriodosEscolaCemeiComAlunosEmei,
  ] = useState(null);
  const [
    periodosPermissoesLancamentosEspeciais,
    setPeriodosPermissoesLancamentosEspeciais,
  ] = useState(null);
  const [temLancheEmergencialDiarioAtivo, setTemLancheEmergencialDiarioAtivo] =
    useState(false);
  const [solicitacaoMedicaoInicial, setSolicitacaoMedicaoInicial] =
    useState(null);
  const [loadingSolicitacaoMedInicial, setLoadingSolicitacaoMedicaoInicial] =
    useState(true);
  const [objSolicitacaoMIFinalizada, setObjSolicitacaoMIFinalizada] = useState({
    anexo: null,
    status: null,
  });

  const [open, setOpen] = useState(false);
  const [naoPodeFinalizar, setNaoPodeFinalizar] = useState(true);
  const [finalizacaoAntecipada, setFinalizacaoAntecipada] = useState(false);
  const [finalizandoMedicao, setFinalizandoMedicao] = useState(false);
  const [justificativaSemLancamentos, setJustificativaSemLancamentos] =
    useState("");

  const [errosAoSalvar, setErrosAoSalvar] = useState([]);
  const [comOcorrencias, setComOcorrencias] = useState("");
  const [modoOcorrencias, setModoOcorrencias] = useState(obterModoOcorrencias);
  const [opcaoSelecionada, setOpcaoSelecionada] = useState(null);
  const [arquivo, setArquivo] = useState([]);
  const [historicoEscola, setHistoricoEscola] = useState();
  const [recreiosLancados, setRecreiosLancados] = useState([]);
  const [
    showModalHistoricoCorrecoesPeriodo,
    setShowModalHistoricoCorrecoesPeriodo,
  ] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { escolaSimples, setEscolaSimples } = useContext(EscolaSimplesContext);
  const ehIMR = ehIMRDaMedicao(solicitacaoMedicaoInicial, ehIMRLote);

  const PROXIMOS_DOZE_MESES = 12;
  const DEZEMBRO = "12";

  let periodos = [];

  const getPeriodosEscolaCemeiComAlunosEmeiAsync = async (escola, mes, ano) => {
    if (ehEscolaTipoCEMEI(escola)) {
      const payload = {
        mes,
        ano,
      };

      const response = await getPeriodosEscolaCemeiComAlunosEmei(payload);
      if (response.status === HTTP_STATUS.OK) {
        setPeriodosEscolaCemeiComAlunosEmei(response.data.results);
      } else {
        toastError("Erro ao obter períodos com alunos EMEI");
      }
    }
  };

  const getPeriodosPermissoesLancamentosEspeciaisMesAnoAsync = async (
    escola_uuid,
    mes,
    ano,
  ) => {
    const payload = {
      escola_uuid,
      mes,
      ano,
    };
    const response =
      await getPeriodosPermissoesLancamentosEspeciaisMesAno(payload);
    if (response.status === HTTP_STATUS.OK) {
      setPeriodosPermissoesLancamentosEspeciais(response.data.results);
    } else {
      toastError("Erro ao obter períodos com Permissões de Lançamentos");
    }
  };

  const getLanchesEmergenciaisDiariosAsync = async (escola_uuid, mes, ano) => {
    const payload = {
      escola_uuid,
      mes,
      ano,
    };
    const response = await getLanchesEmergenciaisDiarios(payload);
    if (response?.status === HTTP_STATUS.OK) {
      setTemLancheEmergencialDiarioAtivo(response.data.length > 0);
      return;
    }
    setTemLancheEmergencialDiarioAtivo(false);
  };

  const getUltimoDiaComSolicitacaoAutorizadaNoMesAsync = async (
    escola_uuid,
    mes,
    ano,
  ) => {
    const params = {
      escola_uuid,
      mes,
      ano,
    };
    if (String(mes) === DEZEMBRO) {
      params.excluir_inclusoes_continuas = true;
    }
    const response = await getUltimoDiaComSolicitacaoAutorizadaNoMes(params);
    if (response.status === HTTP_STATUS.OK) {
      return response.data.ultima_data;
    } else {
      toastError("Erro ao obter o último dia com solicitação autorizada.");
      return null;
    }
  };

  const getDataFinalizaMedicaoDezembroAsync = async () => {
    const response = await getDataFinalizaMedicaoDezembro();
    if (response?.status === HTTP_STATUS.OK) {
      return response.data?.data;
    }
    return null;
  };

  const getCadastrosRecreioNasFerias = async () => {
    const response = await listarRecreioNasFerias();
    if (response.status === HTTP_STATUS.OK) {
      setCadastrosRecreioNasFerias(
        response.data.results.filter(
          (recreio) => recreio.unidades_participantes.length > 0,
        ),
      );
      return response.data.results.filter(
        (recreio) => recreio.unidades_participantes.length > 0,
      );
    } else {
      toastError("Erro ao carregar cadastros de Recreio nas Férias.");
    }
  };

  const getHistoricoEscolaAsync = async (uuidEscola, mes, ano) => {
    const params = { ...mes, ...ano };
    const response = await getHistoricoEscola(uuidEscola, params);

    if (response.status === HTTP_STATUS.OK) {
      setHistoricoEscola(response.data);
      return response.data;
    } else {
      toastError("Erro ao carregar histórico da escola.");
      return null;
    }
  };

  const getPeriodoInicialSelecionado = (
    mesParam,
    anoParam,
    recreioNasFeriasParam,
    periodos,
    cadastrosRecreioPreparados,
    solicitacaoParam = null,
  ) => {
    if (!periodos.length) {
      return null;
    }

    if (solicitacaoParam) {
      const periodoDividido = periodos.find(
        (periodo) => periodo.solicitacao_uuid === solicitacaoParam,
      );
      if (periodoDividido) {
        return periodoDividido.dataBRT.toString();
      }
    }

    const semMesAno = !mesParam || !anoParam;
    const comRecreio = !!recreioNasFeriasParam;

    if (comRecreio) {
      const cadastro = cadastrosRecreioPreparados.find(
        (c) =>
          c.anoInicio === Number(anoParam) &&
          c.mesInicio === Number(mesParam) &&
          c.uuid === recreioNasFeriasParam,
      );
      return (
        cadastro?.dataInicio?.toString() ||
        new Date(Number(anoParam), Number(mesParam) - 1, 1).toString()
      );
    }

    if (semMesAno) {
      return periodos[0].dataBRT.toString();
    }

    const periodoMesAno = periodos.find(
      (periodo) =>
        format(periodo.dataBRT, "MM") === String(mesParam).padStart(2, "0") &&
        getYear(periodo.dataBRT).toString() === String(anoParam) &&
        !periodo.recreio_nas_ferias,
    );
    if (periodoMesAno) {
      return periodoMesAno.dataBRT.toString();
    }

    const dataDaURL = new Date(Number(anoParam), Number(mesParam) - 1, 1);
    const mesString = format(dataDaURL, "LLLL", { locale: ptBR });
    const periodoFormatado =
      mesString.charAt(0).toUpperCase() + mesString.slice(1) + " / " + anoParam;
    periodos.push({ dataBRT: dataDaURL, periodo: periodoFormatado });
    return dataDaURL.toString();
  };

  const normalizarMesEAno = (mesParam, anoParam) => {
    if (!mesParam || !anoParam) {
      return {
        mes: mesParam,
        ano: anoParam,
      };
    }

    const dataAtual = obterDataAtual();
    const mesAtual = Number(format(dataAtual, "MM"));
    const anoAtual = getYear(dataAtual);
    let mesNormalizado = Number(mesParam);
    let anoNormalizado = Number(anoParam);

    if (
      Number.isNaN(mesNormalizado) ||
      mesNormalizado < 1 ||
      mesNormalizado > 12
    ) {
      mesNormalizado = mesAtual;
    }
    if (Number.isNaN(anoNormalizado)) {
      anoNormalizado = anoAtual;
    }
    if (anoNormalizado > anoAtual) {
      anoNormalizado = anoAtual;
    }
    if (mesNormalizado > mesAtual && anoNormalizado === anoAtual) {
      mesNormalizado = mesAtual;
    }

    return {
      mes: String(mesNormalizado).padStart(2, "0"),
      ano: String(anoNormalizado),
    };
  };

  const adicionarPeriodoDaURLSeNecessario = (
    periodosDisponiveis,
    mesParam,
    anoParam,
    recreioNasFeriasParam,
    cadastrosRecreioPreparados,
    solicitacaoParam = null,
  ) => {
    if (!mesParam || !anoParam) {
      return;
    }

    const periodoJaExiste = periodosDisponiveis.some((periodoDisponivel) => {
      if (solicitacaoParam) {
        return periodoDisponivel.solicitacao_uuid === solicitacaoParam;
      }

      const mesmoMesAno =
        format(periodoDisponivel.dataBRT, "MM") ===
          String(mesParam).padStart(2, "0") &&
        getYear(periodoDisponivel.dataBRT).toString() === String(anoParam);

      if (!mesmoMesAno) {
        return false;
      }

      return recreioNasFeriasParam
        ? periodoDisponivel.recreio_nas_ferias === recreioNasFeriasParam
        : !periodoDisponivel.recreio_nas_ferias;
    });

    if (periodoJaExiste) {
      return;
    }

    if (recreioNasFeriasParam) {
      const cadastroRecreio = cadastrosRecreioPreparados?.find(
        (cadastro) =>
          cadastro.uuid === recreioNasFeriasParam &&
          cadastro.anoInicio === Number(anoParam) &&
          cadastro.mesInicio === Number(mesParam),
      );

      if (cadastroRecreio) {
        periodosDisponiveis.push({
          dataBRT: cadastroRecreio.dataInicio,
          periodo: cadastroRecreio.titulo,
          recreio_nas_ferias: cadastroRecreio.uuid,
        });
        return;
      }
    }

    const dataPeriodo = new Date(Number(anoParam), Number(mesParam) - 1, 1);

    const acessoDesdeDateAdicionar = meusDados?.vinculo_atual?.instituicao
      ?.acesso_desde
      ? parse(
          meusDados.vinculo_atual.instituicao.acesso_desde,
          "dd/MM/yyyy",
          new Date(),
        )
      : null;

    const periodoAnteriorAoAcessoDesdeAdicionar =
      acessoDesdeDateAdicionar &&
      (Number(anoParam) < getYear(acessoDesdeDateAdicionar) ||
        (Number(anoParam) === getYear(acessoDesdeDateAdicionar) &&
          Number(mesParam) < getMonth(acessoDesdeDateAdicionar) + 1));

    if (periodoAnteriorAoAcessoDesdeAdicionar) {
      return;
    }

    const mesString = format(dataPeriodo, "LLLL", { locale: ptBR });

    periodosDisponiveis.push({
      dataBRT: dataPeriodo,
      periodo:
        mesString.charAt(0).toUpperCase() +
        mesString.slice(1) +
        " / " +
        anoParam,
      recreio_nas_ferias: recreioNasFeriasParam || undefined,
      ...(solicitacaoParam && { solicitacao_uuid: solicitacaoParam }),
    });
  };

  const getDadosPeriodoSelecionado = (
    periodoSelecionado,
    periodosDisponiveis,
    recreioNasFeriasParam = null,
    solicitacaoParam = null,
  ) => {
    if (!periodoSelecionado) {
      return {
        mes: null,
        ano: null,
        periodoLabel: null,
        recreio_nas_ferias: recreioNasFeriasParam,
        solicitacao_uuid: null,
      };
    }

    const dataPeriodoSelecionado = new Date(periodoSelecionado);
    const periodoEncontrado = periodosDisponiveis.find((periodoDisponivel) => {
      if (solicitacaoParam) {
        return periodoDisponivel.solicitacao_uuid === solicitacaoParam;
      }

      if (recreioNasFeriasParam) {
        return periodoDisponivel.recreio_nas_ferias === recreioNasFeriasParam;
      }

      return (
        periodoDisponivel.dataBRT.getTime() === dataPeriodoSelecionado.getTime()
      );
    });

    const dataPeriodoReferencia = periodoEncontrado?.dataBRT
      ? new Date(periodoEncontrado.dataBRT)
      : new Date(periodoSelecionado);

    return {
      mes: format(dataPeriodoReferencia, "MM").toString(),
      ano: getYear(dataPeriodoReferencia).toString(),
      periodoLabel: periodoEncontrado?.periodo || null,
      recreio_nas_ferias:
        periodoEncontrado?.recreio_nas_ferias || recreioNasFeriasParam || null,
      solicitacao_uuid: periodoEncontrado?.solicitacao_uuid || null,
    };
  };

  const existeSolicitacaoRecreioLancada = (solicitacoes, cadastroRecreio) =>
    solicitacoes.some((solicitacao) =>
      ehSolicitacaoLancadaDoRecreio(solicitacao, cadastroRecreio),
    );

  const ehSolicitacaoLancadaDoMesAno = (solicitacao, mes, ano) => {
    return (
      Number(solicitacao.mes) === mes &&
      Number(solicitacao.ano) === ano &&
      !solicitacao.recreio_nas_ferias
    );
  };

  const ehSolicitacaoLancadaDoRecreio = (solicitacao, cadastroRecreio) => {
    const recreioLancadoUuid =
      typeof solicitacao.recreio_nas_ferias === "string"
        ? solicitacao.recreio_nas_ferias
        : solicitacao.recreio_nas_ferias?.uuid;
    const recreioLancadoTitulo =
      typeof solicitacao.recreio_nas_ferias === "string"
        ? null
        : solicitacao.recreio_nas_ferias?.titulo;

    return (
      Number(solicitacao.mes) === cadastroRecreio.mesInicio &&
      Number(solicitacao.ano) === cadastroRecreio.anoInicio &&
      !!solicitacao.recreio_nas_ferias &&
      (recreioLancadoUuid === cadastroRecreio.uuid ||
        recreioLancadoTitulo === cadastroRecreio.titulo)
    );
  };

  const ehOpcaoDeRecreioLancado = (periodo) => {
    return (
      !!periodo.recreio_nas_ferias &&
      recreiosLancados.some(
        (recreioLancado) =>
          recreioLancado.uuid === periodo.recreio_nas_ferias ||
          recreioLancado.titulo === periodo.periodo,
      )
    );
  };

  const ehPeriodoAnteriorAoAcessoDesde = (ano, mes, acessoDesdeDate) =>
    acessoDesdeDate &&
    (ano < getYear(acessoDesdeDate) ||
      (ano === getYear(acessoDesdeDate) &&
        mes < getMonth(acessoDesdeDate) + 1));

  const montarPeriodosDoCalendario = (
    periodos,
    acessoDesdeDate,
    solicitacoesLancadasResultados,
    cadastrosRecreioPreparados,
    solicitacoesDivididas = [],
  ) => {
    for (let mes_ = 0; mes_ <= PROXIMOS_DOZE_MESES; mes_++) {
      const dataBRT = addMonths(obterDataAtual(), -mes_);
      const mes = getMonth(dataBRT) + 1;
      const ano = getYear(dataBRT);
      const mesString = format(dataBRT, "LLLL", { locale: ptBR });

      const periodoFormatado =
        mesString.charAt(0).toUpperCase() + mesString.slice(1) + " / " + ano;

      if (!ehPeriodoAnteriorAoAcessoDesde(ano, mes, acessoDesdeDate)) {
        const divididasDoMes = solicitacoesDivididas.filter((solicitacao) =>
          ehSolicitacaoLancadaDoMesAno(solicitacao, mes, ano),
        );

        if (
          location.pathname.includes(LANCAMENTO_MEDICAO_INICIAL) &&
          divididasDoMes.length
        ) {
          ordenarPorInicioApontamento(divididasDoMes)
            .reverse()
            .filter(
              (solicitacao) =>
                solicitacao.status ===
                "MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE",
            )
            .forEach((solicitacao) => {
              periodos.push({
                dataBRT,
                periodo: rotuloComEmpresa(periodoFormatado, solicitacao),
                solicitacao_uuid: solicitacao.uuid,
              });
            });
        } else if (location.pathname.includes(LANCAMENTO_MEDICAO_INICIAL)) {
          const temSolicitacaoLancada = solicitacoesLancadasResultados.some(
            (solicitacao) =>
              ehSolicitacaoLancadaDoMesAno(solicitacao, mes, ano),
          );

          if (!temSolicitacaoLancada) {
            periodos.push({
              dataBRT,
              periodo: periodoFormatado,
            });
          }
        } else {
          periodos.push({
            dataBRT,
            periodo: periodoFormatado,
          });
        }
      }

      cadastrosRecreioPreparados?.forEach((cad) => {
        const temSolicitacaoRecreioLancada = existeSolicitacaoRecreioLancada(
          solicitacoesLancadasResultados,
          cad,
        );

        if (
          cad.mesInicio === mes &&
          cad.anoInicio === ano &&
          !temSolicitacaoRecreioLancada
        ) {
          periodos.push({
            dataBRT: cad.dataInicio,
            periodo: cad.titulo,
            recreio_nas_ferias: cad.uuid,
          });
        }
      });
    }
  };

  const carregarDadosDoPeriodoSelecionado = async (
    escola,
    dadosPeriodoInicial,
    periodoInicialSelecionado,
    periodos,
  ) => {
    setMes(dadosPeriodoInicial.mes);
    setAno(dadosPeriodoInicial.ano);

    const searchParams = montarSearchPeriodo(
      dadosPeriodoInicial.mes,
      dadosPeriodoInicial.ano,
      dadosPeriodoInicial.recreio_nas_ferias,
      obterDataSimuladaDaUrl(),
      dadosPeriodoInicial.solicitacao_uuid,
    );

    if (location.search !== searchParams) {
      navigate(
        {
          pathname: location.pathname,
          search: searchParams,
        },
        { replace: true },
      );
    }

    const responseHistoricoEscola = await getHistoricoEscolaAsync(
      escola.uuid,
      { mes: dadosPeriodoInicial.mes },
      { ano: dadosPeriodoInicial.ano },
    );

    const response_vinculos = await getVinculosTipoAlimentacaoPorEscola(
      escola.uuid,
      { ano: dadosPeriodoInicial.ano, mes: dadosPeriodoInicial.mes },
    );
    setPeriodosEscolaSimples(response_vinculos.data.results);

    await getPeriodosEscolaCemeiComAlunosEmeiAsync(
      responseHistoricoEscola,
      dadosPeriodoInicial.mes,
      dadosPeriodoInicial.ano,
    );
    await getPeriodosPermissoesLancamentosEspeciaisMesAnoAsync(
      escola.uuid,
      dadosPeriodoInicial.mes,
      dadosPeriodoInicial.ano,
    );
    await getLanchesEmergenciaisDiariosAsync(
      escola.uuid,
      dadosPeriodoInicial.mes,
      dadosPeriodoInicial.ano,
    );

    setObjectoPeriodos(periodos);
    setPeriodoSelecionado(periodoInicialSelecionado);
    setSolicitacaoUuidSelecionada(dadosPeriodoInicial.solicitacao_uuid);
    await getSolicitacaoMedInicial(
      periodoInicialSelecionado,
      escola.uuid,
      dadosPeriodoInicial.recreio_nas_ferias,
      dadosPeriodoInicial.solicitacao_uuid,
    );
    setLoadingSolicitacaoMedicaoInicial(false);
  };

  useEffect(() => {
    async function fetch() {
      const escola =
        meusDados.vinculo_atual && meusDados.vinculo_atual.instituicao;
      const respostaEscolaSimples = await getEscolaSimples(escola.uuid);
      setEscolaSimples(respostaEscolaSimples.data);

      setNomeTerceirizada(
        respostaEscolaSimples.data.lote.terceirizada.nome_fantasia,
      );

      setEscolaInstituicao(escola);
      setLoteEscolaSimples(respostaEscolaSimples.data.lote.nome);
      setEhIMRLote(
        !!respostaEscolaSimples.data.lote.contratos_do_lote.find(
          (contrato) => !contrato.encerrado && contrato.eh_imr,
        ),
      );

      const cadastrosRecreioNasFerias_ = await getCadastrosRecreioNasFerias();

      let solicitacoesLancadas = [];

      if (location.pathname.includes(LANCAMENTO_MEDICAO_INICIAL)) {
        const payload = {
          escola: escola.uuid,
          incluir_divididas: true,
        };

        solicitacoesLancadas = await getSolicitacoesLancadas(payload);
      }

      let cadastrosRecreioPreparados = [];
      const todasSolicitacoesLancadas = solicitacoesLancadas?.data || [];
      const solicitacoesDivididas = todasSolicitacoesLancadas.filter(
        (solicitacao) => solicitacao.eh_medicao_dividida === true,
      );
      const solicitacoesLancadasResultados = todasSolicitacoesLancadas.filter(
        (solicitacao) => solicitacao.eh_medicao_dividida !== true,
      );

      setRecreiosLancados(
        solicitacoesLancadasResultados
          .filter((solicitacao) => !!solicitacao.recreio_nas_ferias)
          .map((solicitacao) => ({
            uuid:
              typeof solicitacao.recreio_nas_ferias === "string"
                ? solicitacao.recreio_nas_ferias
                : solicitacao.recreio_nas_ferias?.uuid,
            titulo:
              typeof solicitacao.recreio_nas_ferias === "string"
                ? null
                : solicitacao.recreio_nas_ferias?.titulo,
          })),
      );

      cadastrosRecreioPreparados = (
        cadastrosRecreioNasFerias || cadastrosRecreioNasFerias_
      )?.map((cadastro) => {
        const dataInicio = parse(
          cadastro.data_inicio,
          "dd/MM/yyyy",
          new Date(),
        );
        return {
          ...cadastro,
          dataInicio,
          mesInicio: getMonth(dataInicio) + 1,
          anoInicio: getYear(dataInicio),
        };
      });

      const acessoDesdeDate = meusDados?.vinculo_atual?.instituicao
        ?.acesso_desde
        ? parse(
            meusDados.vinculo_atual.instituicao.acesso_desde,
            "dd/MM/yyyy",
            new Date(),
          )
        : null;

      montarPeriodosDoCalendario(
        periodos,
        acessoDesdeDate,
        solicitacoesLancadasResultados,
        cadastrosRecreioPreparados,
        solicitacoesDivididas,
      );

      const params = new URLSearchParams(location.search);
      const mesParamOriginal = params.get("mes");
      const anoParamOriginal = params.get("ano");
      const recreioNasFeriasParam = params.get("recreio_nas_ferias");
      const solicitacaoParam = params.get("solicitacao");

      if (
        location.pathname.includes(LANCAMENTO_MEDICAO_INICIAL) &&
        !mesParamOriginal &&
        !anoParamOriginal &&
        !recreioNasFeriasParam
      ) {
        setMes(null);
        setAno(null);
        setPeriodoSelecionado(null);
        setObjectoPeriodos(periodos);
        setLoadingSolicitacaoMedicaoInicial(false);
        return;
      }

      const { mes: mesParam, ano: anoParam } = normalizarMesEAno(
        mesParamOriginal,
        anoParamOriginal,
      );

      adicionarPeriodoDaURLSeNecessario(
        periodos,
        mesParam,
        anoParam,
        recreioNasFeriasParam,
        cadastrosRecreioPreparados,
        solicitacaoParam,
      );

      const periodoInicialSelecionado = getPeriodoInicialSelecionado(
        mesParam,
        anoParam,
        recreioNasFeriasParam,
        periodos,
        cadastrosRecreioPreparados,
        solicitacaoParam,
      );

      const dadosPeriodoInicial = getDadosPeriodoSelecionado(
        periodoInicialSelecionado,
        periodos,
        recreioNasFeriasParam,
        solicitacaoParam,
      );

      if (!dadosPeriodoInicial.mes || !dadosPeriodoInicial.ano) {
        setObjectoPeriodos(periodos);
        setLoadingSolicitacaoMedicaoInicial(false);
        return;
      }

      await carregarDadosDoPeriodoSelecionado(
        escola,
        dadosPeriodoInicial,
        periodoInicialSelecionado,
        periodos,
      );
    }
    if (meusDados) fetch();
  }, [meusDados]);

  const buscarSolicitacaoMedicaoDividida = async (solicitacaoUuid) => {
    const response = await retrieveSolicitacaoMedicaoInicial(solicitacaoUuid);
    if (response?.status === HTTP_STATUS.OK) {
      return response.data;
    }
    toastError("Erro ao carregar a Medição Inicial selecionada.");
    return null;
  };

  const atualizarRotuloOpcaoMedicaoDividida = (solicitacao) => {
    if (!ehMedicaoDividida(solicitacao)) return;
    const nomeEmpresa = nomeEmpresaMedicao(solicitacao);
    if (!nomeEmpresa) return;
    setObjectoPeriodos((periodosAtuais) =>
      periodosAtuais.map((periodo) =>
        periodo.solicitacao_uuid === solicitacao.uuid &&
        !periodo.periodo.endsWith(`(${nomeEmpresa})`)
          ? {
              ...periodo,
              periodo: rotuloComEmpresa(periodo.periodo, solicitacao),
            }
          : periodo,
      ),
    );
  };

  const getSolicitacaoMedInicial = async (
    periodo,
    escolaUuid,
    recreio_nas_ferias,
    solicitacaoUuid = null,
  ) => {
    const payload = {
      escola_uuid: escolaUuid,
      mes: format(new Date(periodo), "MM").toString(),
      ano: getYear(new Date(periodo)).toString(),
      recreio_nas_ferias,
      voltar_unico_registro: true,
    };

    if (solicitacaoUuid) {
      const solicitacaoDividida =
        await buscarSolicitacaoMedicaoDividida(solicitacaoUuid);
      await getDiasCalendarioAsync(payload, solicitacaoDividida);
      setSolicitacaoMedicaoInicial(solicitacaoDividida);
      setComOcorrencias(solicitacaoDividida?.com_ocorrencias ? "true" : "");
      atualizarRotuloOpcaoMedicaoDividida(solicitacaoDividida);
      return;
    }

    const solicitacao = await getSolicitacaoMedicaoInicial(payload);
    await getDiasCalendarioAsync(payload, solicitacao.data[0]);
    setSolicitacaoMedicaoInicial(solicitacao.data[0]);
    setComOcorrencias(solicitacao.data[0]?.com_ocorrencias ? "true" : "");
  };

  const { Option } = Select;

  const opcoesPeriodos = objectoPeriodos
    ? objectoPeriodos
        .filter((periodo) => !ehOpcaoDeRecreioLancado(periodo))
        .map((periodo) => {
          return (
            <Option key={periodo.solicitacao_uuid || periodo.dataBRT}>
              {periodo.periodo}
            </Option>
          );
        })
    : [];

  const getRecreioNasFerias = (payload, solicitacao) => {
    return (
      solicitacao?.recreio_nas_ferias ||
      (payload["recreio_nas_ferias"]
        ? cadastrosRecreioNasFerias?.find(
            (cadastro) => cadastro.uuid === payload["recreio_nas_ferias"],
          )
        : null)
    );
  };

  const validarFinalizacaoRecreioNasFerias = (payload, solicitacao) => {
    const recreioNasFerias = getRecreioNasFerias(payload, solicitacao);

    if (!recreioNasFerias?.data_fim) {
      return false;
    }

    const [diaFim, mesFim, anoFim] = recreioNasFerias.data_fim
      .split("/")
      .map(Number);
    const dataFimRecreioNasFerias = new Date(anoFim, mesFim - 1, diaFim);
    dataFimRecreioNasFerias.setHours(23, 59, 59, 999);

    const naoPodeFinalizarSeAindaNaoPassouDataFimRecreioNasFerias =
      obterDataAtual().getTime() <= dataFimRecreioNasFerias.getTime();

    setNaoPodeFinalizar(
      naoPodeFinalizarSeAindaNaoPassouDataFimRecreioNasFerias,
    );
    return true;
  };

  const validarFinalizacaoMedicaoDividida = (solicitacao) => {
    if (!ehMedicaoDividida(solicitacao)) {
      return false;
    }
    setNaoPodeFinalizar(!podeFinalizarMedicaoDividida(solicitacao));
    return true;
  };

  const validarFinalizacaoLancamentoComum = async (
    payload,
    solicitacao,
    diasCalendario,
  ) => {
    const deveUsarDataFinalizacaoDezembro = payload["mes"] === DEZEMBRO;

    const [
      ultimoDiaComSolicitacaoAutorizada_,
      escolaAberta,
      dataFinalizaMedicaoDezembro,
    ] = await Promise.all([
      getUltimoDiaComSolicitacaoAutorizadaNoMesAsync(
        payload["escola_uuid"],
        payload["mes"],
        payload["ano"],
      ),
      getEscolaAbertaPorMesAno({
        escola_uuid: payload["escola_uuid"],
        mes: payload["mes"],
        ano: payload["ano"],
      }),
      deveUsarDataFinalizacaoDezembro
        ? getDataFinalizaMedicaoDezembroAsync()
        : Promise.resolve(null),
    ]);
    const listaDiasLetivos = diasCalendario.filter(
      (dia) => dia.dia_letivo === true,
    );
    const ultimoDiaAtendimentoEscolaAberta =
      escolaAberta?.status === HTTP_STATUS.OK &&
      escolaAberta.data?.possui_cadastro
        ? obterUltimoDiaAtendimentoEscolaAberta(
            escolaAberta.data.cadastro,
            payload["mes"],
            payload["ano"],
          )
        : null;

    const dataFinalizacaoDezembro = obterDataFinalizacaoMedicaoDezembro(
      dataFinalizaMedicaoDezembro,
      payload["mes"],
      payload["ano"],
    );
    const dataHoje = obterDataAtual();

    if (dataFinalizacaoDezembro) {
      const naoPodeFinalizarPelaDataDezembro = deveBloquearFinalizacaoDezembro(
        dataFinalizacaoDezembro,
        ultimoDiaAtendimentoEscolaAberta,
        dataHoje,
      );
      const naoPodeFinalizarPelaUltimaSolicitacao =
        deveBloquearFinalizacaoDezembroPelaUltimaSolicitacao(
          dataFinalizacaoDezembro,
          ultimoDiaComSolicitacaoAutorizada_,
          dataHoje,
        );
      const naoPodeFinalizarNaMedicaoDezembro =
        naoPodeFinalizarPelaDataDezembro ||
        naoPodeFinalizarPelaUltimaSolicitacao;

      setNaoPodeFinalizar(naoPodeFinalizarNaMedicaoDezembro);
      setFinalizacaoAntecipada(
        !naoPodeFinalizarNaMedicaoDezembro &&
          estaAntesDoFimDoPeriodoLetivo(
            dataHoje,
            listaDiasLetivos,
            payload["mes"],
            payload["ano"],
          ),
      );
      return;
    }

    setFinalizacaoAntecipada(false);

    if (!listaDiasLetivos.length && !ultimoDiaAtendimentoEscolaAberta) {
      setNaoPodeFinalizar(false);
      return;
    }

    const datasConsideradas = [];

    if (listaDiasLetivos.length) {
      let diasParaDescontar = 1;
      if (payload["mes"] === DEZEMBRO && listaDiasLetivos.length > 1) {
        diasParaDescontar += 1;
      }

      const ultimoDiaLetivo =
        listaDiasLetivos[listaDiasLetivos.length - diasParaDescontar];
      datasConsideradas.push(
        new Date(`${payload["ano"]}/${payload["mes"]}/${ultimoDiaLetivo.dia}`),
      );
    }

    if (
      ultimoDiaComSolicitacaoAutorizada_ &&
      solicitacao &&
      escolaNaoPossuiAlunosRegulares(solicitacao)
    ) {
      datasConsideradas.push(
        new Date(ultimoDiaComSolicitacaoAutorizada_ + "T00:00:00"),
      );
    }

    if (ultimoDiaAtendimentoEscolaAberta) {
      datasConsideradas.push(ultimoDiaAtendimentoEscolaAberta);
    }

    const dataUltimoDia = new Date(
      Math.max(...datasConsideradas.map((data) => data.getTime())),
    );
    dataUltimoDia.setHours(23, 59, 59, 999);
    const naoPodeFinalizarSeAindaNaoPassouOUltimoDia =
      dataHoje.getTime() <= dataUltimoDia.getTime();

    setNaoPodeFinalizar(naoPodeFinalizarSeAindaNaoPassouOUltimoDia);
  };

  const getDiasCalendarioAsync = async (payload, solicitacao) => {
    setFinalizacaoAntecipada(false);
    const response = await getDiasCalendario(payload);

    if (response.status === HTTP_STATUS.OK) {
      if (validarFinalizacaoRecreioNasFerias(payload, solicitacao)) {
        return;
      }

      if (validarFinalizacaoMedicaoDividida(solicitacao)) {
        return;
      }

      await validarFinalizacaoLancamentoComum(
        payload,
        solicitacao,
        response.data,
      );
    } else {
      toastError(
        "Erro ao carregar calendário do mês. Tente novamente mais tarde.",
      );
    }
  };

  const handleChangeSelectPeriodo = async (value) => {
    setMes(null);
    setAno(null);
    setNaoPodeFinalizar(true);
    setErrosAoSalvar([]);
    setComOcorrencias("");
    setArquivo([]);
    setOpen(false);
    setLoadingSolicitacaoMedicaoInicial(true);
    const opcaoMedicaoDividida = objectoPeriodos.find(
      (o) => o.solicitacao_uuid && o.solicitacao_uuid === value,
    );
    const solicitacaoUuid = opcaoMedicaoDividida?.solicitacao_uuid || null;
    const valorPeriodo = opcaoMedicaoDividida
      ? opcaoMedicaoDividida.dataBRT.toString()
      : value;
    setPeriodoSelecionado(valorPeriodo);
    setSolicitacaoUuidSelecionada(solicitacaoUuid);
    const dataPeriodo = new Date(valorPeriodo);
    const recreio_nas_ferias = opcaoMedicaoDividida
      ? undefined
      : objectoPeriodos.find(
          (o) => o.dataBRT.getTime() === dataPeriodo.getTime(),
        )?.recreio_nas_ferias;

    try {
      await getSolicitacaoMedInicial(
        valorPeriodo,
        escolaInstituicao.uuid,
        recreio_nas_ferias,
        solicitacaoUuid,
      );
      const mes = format(new Date(valorPeriodo), "MM").toString();
      const ano = getYear(new Date(valorPeriodo)).toString();
      setMes(mes);
      setAno(ano);
      const historicoEscola = await getHistoricoEscolaAsync(
        escolaInstituicao.uuid,
        { mes },
        { ano },
      );
      const response_vinculos = await getVinculosTipoAlimentacaoPorEscola(
        escolaInstituicao.uuid,
        { ano, mes },
      );
      setPeriodosEscolaSimples(response_vinculos.data.results);
      await getPeriodosEscolaCemeiComAlunosEmeiAsync(
        historicoEscola || escolaInstituicao,
        mes,
        ano,
      );
      await getPeriodosPermissoesLancamentosEspeciaisMesAnoAsync(
        escolaInstituicao.uuid,
        mes,
        ano,
      );
      await getLanchesEmergenciaisDiariosAsync(
        escolaInstituicao.uuid,
        mes,
        ano,
      );
      navigate(
        {
          pathname: location.pathname,
          search: montarSearchPeriodo(
            mes,
            ano,
            recreio_nas_ferias,
            obterDataSimuladaDaUrl(),
            solicitacaoUuid,
          ),
        },
        { replace: true },
      );
    } finally {
      setLoadingSolicitacaoMedicaoInicial(false);
    }
  };

  const onClickInfoBasicas = async () => {
    const search = window.location.search;
    const params = new URLSearchParams(search);
    const mes = params.get("mes");
    const ano = params.get("ano");
    const recreio_nas_ferias = params.get("recreio_nas_ferias");
    const solicitacaoUuid = params.get("solicitacao");

    if (solicitacaoUuid) {
      const solicitacaoDividida =
        await buscarSolicitacaoMedicaoDividida(solicitacaoUuid);
      if (solicitacaoDividida) {
        setSolicitacaoMedicaoInicial(solicitacaoDividida);
        setComOcorrencias(solicitacaoDividida.com_ocorrencias ? "true" : "");
      }
      return;
    }

    const payload = {
      escola_uuid: escolaInstituicao.uuid,
      mes: mes.toString(),
      ano: ano.toString(),
      recreio_nas_ferias,
      voltar_unico_registro: true,
    };

    const solicitacao = await getSolicitacaoMedicaoInicial(payload);
    setSolicitacaoMedicaoInicial(solicitacao.data[0]);
    setComOcorrencias(solicitacao.data[0]?.com_ocorrencias ? "true" : "");
  };

  const montarFormDataFinalizacao = () => {
    let data = new FormData();
    data.append("escola", String(escolaInstituicao.uuid));

    if (solicitacaoMedicaoInicial.tipo_contagem_alimentacoes) {
      data.append(
        "tipo_contagem_alimentacoes",
        String(solicitacaoMedicaoInicial.tipo_contagem_alimentacoes?.uuid),
      );
    }
    data.append(
      "responsaveis",
      JSON.stringify(solicitacaoMedicaoInicial.responsaveis),
    );
    data.append(
      "com_ocorrencias",
      ehIMR ? String(comOcorrencias) : String(!opcaoSelecionada),
    );

    if (justificativaSemLancamentos) {
      data.append("justificativa_sem_lancamentos", justificativaSemLancamentos);
      data.append("com_ocorrencias", String(false));
    }

    const usarRegistro =
      ehIMR && comOcorrencias === "true" && modoOcorrencias === "registro";
    if (usarRegistro) data.append("modo_ocorrencias", "registro");

    const deveEnviarAnexos = ehIMR
      ? comOcorrencias === "true" && !usarRegistro
      : !opcaoSelecionada;

    if (deveEnviarAnexos) {
      let payloadAnexos = [];
      arquivo.forEach((element) => {
        payloadAnexos.push({
          nome: String(element.nome),
          base64: String(element.base64),
        });
      });
      data.append("anexos", JSON.stringify(payloadAnexos));
    }
    data.append("finaliza_medicao", true);

    const dataSimulada = obterDataSimuladaDaUrl();
    if (dataSimulada) {
      data.append("data_simulada", dataSimulada);
    }

    return data;
  };

  const tratarErroFinalizacao = (response) => {
    setErrosAoSalvar(response.data);
    setFinalizandoMedicao(false);
    const errosGeraisMedicaoDividida =
      ehMedicaoDividida(solicitacaoMedicaoInicial) &&
      Array.isArray(response.data)
        ? response.data.filter((erro) => erro?.erro && !erro.periodo_escolar)
        : [];
    if (errosGeraisMedicaoDividida.length) {
      toastError(errosGeraisMedicaoDividida.map((e) => e.erro).join(" "));
    } else if (justificativaSemLancamentos) {
      toastError("Não foi possível enviar a medição sem lançamentos!");
    } else {
      toastError("Não foi possível finalizar as alterações!");
    }
  };

  const handleFinalizarMedicao = async () => {
    setFinalizandoMedicao(true);

    const data = montarFormDataFinalizacao();

    const response = await updateSolicitacaoMedicaoInicial(
      solicitacaoMedicaoInicial.uuid,
      data,
    );
    if (response.status === HTTP_STATUS.OK) {
      toastSuccess(
        ehIMR
          ? "Medição enviada com sucesso!"
          : "Medição Inicial finalizada com sucesso!",
      );
      setObjSolicitacaoMIFinalizada(response.data);
      if (ehIMR) {
        setSolicitacaoMedicaoInicial((solicitacao) => ({
          ...solicitacao,
          status: response.data.status,
        }));
      }
      setFinalizandoMedicao(false);
      setErrosAoSalvar([]);
    } else {
      tratarErroFinalizacao(response);
    }
    if (!ehIMR || response.status === HTTP_STATUS.OK) {
      onClickInfoBasicas();
    }
  };

  return (
    <div className="card mt-3">
      <div className="card-body">
        <div className="pb-2">
          <b>Período de Lançamento</b>
        </div>
        <div className="row periodo-info-ue collapse-adjustments">
          <div className="col-4 periodo-lancamento">
            <div className="ps-0">
              {objectoPeriodos.length > 0 ? (
                <Select
                  suffixIcon={
                    <CaretDownOutlined
                      onClick={() =>
                        !loadingSolicitacaoMedInicial && setOpen(!open)
                      }
                    />
                  }
                  disabled={
                    loadingSolicitacaoMedInicial ||
                    (location.state &&
                      location.state.status === "Aprovado pela DRE") ||
                    location.pathname.includes(DETALHAMENTO_DO_LANCAMENTO)
                  }
                  open={open}
                  data-testid="select-periodo-lancamento"
                  onClick={() =>
                    !loadingSolicitacaoMedInicial && setOpen(!open)
                  }
                  onBlur={() => setOpen(false)}
                  name="periodo_lancamento"
                  placeholder="Selecione..."
                  value={solicitacaoUuidSelecionada || periodoSelecionado}
                  onChange={(value) => handleChangeSelectPeriodo(value)}
                >
                  {opcoesPeriodos}
                </Select>
              ) : (
                <Skeleton paragraph={false} active />
              )}
            </div>
          </div>
          <InformacoesEscola
            escolaInstituicao={escolaInstituicao}
            loteEscolaSimples={loteEscolaSimples}
            historicoEscola={historicoEscola}
          />
        </div>
        {loadingSolicitacaoMedInicial ? (
          <Skeleton paragraph={false} active />
        ) : ehEscolaTipoCEI(historicoEscola || escolaInstituicao) ||
          ehEscolaTipoCEMEI(historicoEscola || escolaInstituicao) ? (
          <InformacoesMedicaoInicialCEI
            periodoSelecionado={periodoSelecionado}
            escolaInstituicao={escolaInstituicao}
            nomeTerceirizada={
              (ehMedicaoDividida(solicitacaoMedicaoInicial) &&
                nomeEmpresaMedicao(solicitacaoMedicaoInicial)) ||
              nomeTerceirizada
            }
            solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
            onClickInfoBasicas={onClickInfoBasicas}
            objectoPeriodos={objectoPeriodos}
          />
        ) : (
          <InformacoesMedicaoInicial
            periodoSelecionado={periodoSelecionado}
            escolaInstituicao={escolaInstituicao}
            nomeTerceirizada={
              (ehMedicaoDividida(solicitacaoMedicaoInicial) &&
                nomeEmpresaMedicao(solicitacaoMedicaoInicial)) ||
              nomeTerceirizada
            }
            solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
            onClickInfoBasicas={onClickInfoBasicas}
            objectoPeriodos={objectoPeriodos}
          />
        )}
        <hr className="linha-form mt-4 mb-4" />
        <FluxoDeStatusMedicaoInicial
          solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
        />
        {solicitacaoMedicaoInicial?.justificativa_codae_correcao_sem_lancamentos && (
          <>
            <hr />
            <div className="row">
              <div className="col-12">
                <label className="codae-pede-correcao-sem-lancamentos">
                  Solicitação de Correção da CODAE
                </label>
                <CKEditorField
                  input={{
                    onChange: () => {},
                    value:
                      solicitacaoMedicaoInicial.justificativa_codae_correcao_sem_lancamentos,
                    onBlur: () => {},
                  }}
                  toolbar={false}
                  disabled
                />
              </div>
            </div>
          </>
        )}
        <hr className="linha-form mt-4 mb-4" />
        {solicitacaoMedicaoInicial &&
          solicitacaoMedicaoInicial.status !==
            "MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE" && (
            <>
              <Ocorrencias
                solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
                onClickInfoBasicas={onClickInfoBasicas}
                setObjSolicitacaoMIFinalizada={(value) =>
                  setObjSolicitacaoMIFinalizada(value)
                }
                setFinalizandoMedicao={setFinalizandoMedicao}
              />
              <hr className="linha-form mt-4 mb-4" />
            </>
          )}
        <Spin
          spinning={finalizandoMedicao}
          tip="Finalizando medição inicial. Pode demorar um pouco. Aguarde..."
        >
          <div className="col-12 mt-4">
            {solicitacaoMedicaoInicial &&
              solicitacaoMedicaoInicial.historico &&
              solicitacaoMedicaoInicial.historico !== "" &&
              solicitacaoMedicaoInicial.status !==
                "MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE" && (
                <>
                  <Botao
                    className="float-end"
                    texto="Histórico de correções"
                    style={BUTTON_STYLE.GREEN_OUTLINE}
                    onClick={() => setShowModalHistoricoCorrecoesPeriodo(true)}
                  />
                  <ModalHistoricoCorrecoesPeriodo
                    showModal={showModalHistoricoCorrecoesPeriodo}
                    setShowModal={(value) =>
                      setShowModalHistoricoCorrecoesPeriodo(value)
                    }
                    solicitacao={solicitacaoMedicaoInicial}
                    historicos={solicitacaoMedicaoInicial.historico}
                  />
                </>
              )}
          </div>
          {mes &&
            ano &&
            periodosEscolaSimples &&
            !loadingSolicitacaoMedInicial &&
            (ehEscolaTipoCEI(historicoEscola || escolaInstituicao) ||
            ehEscolaTipoCEMEI(historicoEscola) ? (
              <LancamentoPorPeriodoCEI
                mes={mes}
                ano={ano}
                ehIMR={ehIMR}
                periodoSelecionado={periodoSelecionado}
                escolaInstituicao={escolaInstituicao}
                periodosEscolaSimples={periodosEscolaSimples}
                periodosEscolaCemeiComAlunosEmei={
                  periodosEscolaCemeiComAlunosEmei
                }
                solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
                onClickInfoBasicas={onClickInfoBasicas}
                setLoadingSolicitacaoMedicaoInicial={(value) =>
                  setLoadingSolicitacaoMedicaoInicial(value)
                }
                objSolicitacaoMIFinalizada={objSolicitacaoMIFinalizada}
                setObjSolicitacaoMIFinalizada={(value) =>
                  setObjSolicitacaoMIFinalizada(value)
                }
                setSolicitacaoMedicaoInicial={setSolicitacaoMedicaoInicial}
                naoPodeFinalizar={naoPodeFinalizar}
                finalizacaoAntecipada={finalizacaoAntecipada}
                setFinalizandoMedicao={setFinalizandoMedicao}
                periodosPermissoesLancamentosEspeciais={
                  periodosPermissoesLancamentosEspeciais
                }
                temLancheEmergencialDiarioAtivo={
                  temLancheEmergencialDiarioAtivo
                }
                errosAoSalvar={errosAoSalvar}
                setErrosAoSalvar={setErrosAoSalvar}
                handleFinalizarMedicao={handleFinalizarMedicao}
                opcaoSelecionada={opcaoSelecionada}
                setOpcaoSelecionada={setOpcaoSelecionada}
                arquivo={arquivo}
                setArquivo={setArquivo}
                comOcorrencias={comOcorrencias}
                setComOcorrencias={setComOcorrencias}
                modoOcorrencias={modoOcorrencias}
                setModoOcorrencias={setModoOcorrencias}
                escolaSimples={escolaSimples}
                setJustificativaSemLancamentos={setJustificativaSemLancamentos}
              />
            ) : (
              <LancamentoPorPeriodo
                mes={mes}
                ano={ano}
                ehIMR={ehIMR}
                periodoSelecionado={periodoSelecionado}
                escolaInstituicao={escolaInstituicao}
                periodosEscolaSimples={periodosEscolaSimples}
                solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
                onClickInfoBasicas={onClickInfoBasicas}
                setLoadingSolicitacaoMedicaoInicial={(value) =>
                  setLoadingSolicitacaoMedicaoInicial(value)
                }
                objSolicitacaoMIFinalizada={objSolicitacaoMIFinalizada}
                setObjSolicitacaoMIFinalizada={(value) =>
                  setObjSolicitacaoMIFinalizada(value)
                }
                periodosPermissoesLancamentosEspeciais={
                  periodosPermissoesLancamentosEspeciais
                }
                temLancheEmergencialDiarioAtivo={
                  temLancheEmergencialDiarioAtivo
                }
                setSolicitacaoMedicaoInicial={setSolicitacaoMedicaoInicial}
                naoPodeFinalizar={naoPodeFinalizar}
                finalizacaoAntecipada={finalizacaoAntecipada}
                setFinalizandoMedicao={setFinalizandoMedicao}
                errosAoSalvar={errosAoSalvar}
                setErrosAoSalvar={setErrosAoSalvar}
                handleFinalizarMedicao={handleFinalizarMedicao}
                opcaoSelecionada={opcaoSelecionada}
                setOpcaoSelecionada={setOpcaoSelecionada}
                arquivo={arquivo}
                setArquivo={setArquivo}
                comOcorrencias={comOcorrencias}
                setComOcorrencias={setComOcorrencias}
                modoOcorrencias={modoOcorrencias}
                setModoOcorrencias={setModoOcorrencias}
                escolaSimples={escolaSimples}
                setJustificativaSemLancamentos={setJustificativaSemLancamentos}
              />
            ))}
        </Spin>
      </div>
    </div>
  );
};
