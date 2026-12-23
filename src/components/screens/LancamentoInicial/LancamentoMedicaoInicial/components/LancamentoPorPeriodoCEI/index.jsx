import HTTP_STATUS from "http-status-codes";
import { useEffect, useState } from "react";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { ModalPadraoSimNao } from "src/components/Shareable/ModalPadraoSimNao";
import ModalSolicitacaoDownload from "src/components/Shareable/ModalSolicitacaoDownload";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import {
  deepCopy,
  ehEscolaTipoCEMEI,
  getError,
  recreioNasFeriasComColaboradores,
  recreioNasFeriasDaMedicao,
  recreioNasFeriasDaMedicaoCEIdaCEMEI,
  recreioNasFeriasDaMedicaoEMEIdaCEMEI,
  usuarioEhEscolaTerceirizadaDiretor,
} from "src/helpers/utilities";
import {
  getPeriodosInclusaoContinua,
  getSolicitacoesAlteracoesAlimentacaoAutorizadasEscola,
  getSolicitacoesInclusoesAutorizadasEscola,
  getSolicitacoesInclusoesEventoEspecificoAutorizadasEscola,
  getSolicitacoesKitLanchesAutorizadasEscola,
  getMatriculadosPeriodo,
} from "src/services/medicaoInicial/periodoLancamentoMedicao.service";
import {
  escolaEnviaCorrecaoMedicaoInicialCODAE,
  escolaEnviaCorrecaoMedicaoInicialDRE,
  getQuantidadeAlimentacoesLancadasPeriodoGrupo,
  getSolicitacaoMedicaoInicial,
  retrieveSolicitacaoMedicaoInicial,
} from "src/services/medicaoInicial/solicitacaoMedicaoInicial.service";
import {
  editalMedicaoDividida,
  ehMedicaoDividida,
  filtrarPorPeriodoApontamento,
} from "../../helper";
import { relatorioMedicaoInicialPDF } from "src/services/relatorios";
import { BlocoOcorrencias } from "../BlocoOcorrencias";
import {
  COR_SOLICITACOES_ALIMENTACAO_EXTRAORDINARIAS,
  CORES,
  removeObjetosDuplicados,
  renderBotaoEnviarCorrecao,
  verificaSeEnviarCorrecaoDisabled,
} from "../LancamentoPorPeriodo/helpers";
import { ModalFinalizarMedicao } from "../ModalFinalizarMedicao";
import { ModalFinalizarMedicaoSemLancamentos } from "../ModalFinalizarSemLancamentos";
import { ModalSemOcorrenciasIMR } from "../ModalSemOcorrenciasIMR";
import { CardLancamentoCEI } from "./CardLancamentoCEI";
import { ehEmeiDaCemei, tiposAlimentacaoRecreio } from "./helpers";

const temAlunosNoPeriodo = (periodoComAlunos, periodo, periodoNormalizado) =>
  periodoComAlunos.some(
    (p) => p.nome === periodo || p.nome === periodoNormalizado,
  );

const agruparPeriodosComAlunos = (matriculados) =>
  matriculados.reduce((acc, item) => {
    const jaAdicionado = acc.find(
      (p) =>
        p.nome === item.periodo_escolar.nome &&
        p.cei_ou_emei === item.cei_ou_emei,
    );

    if (item.quantidade_alunos > 0 && !jaAdicionado) {
      acc.push({
        nome: item.periodo_escolar.nome,
        posicao: item.periodo_escolar.posicao,
        cei_ou_emei: item.cei_ou_emei,
        quantidade_alunos: item.quantidade_alunos,
      });
    }
    return acc;
  }, []);

const filtrarPeriodosCemei = (periodos, periodoComAlunos) =>
  periodos.filter((periodo) => {
    if (periodo.includes("PARCIAL")) return true;

    if (periodo.includes("INTEGRAL")) {
      const integralComAlunos = periodoComAlunos.filter(
        (p) => p.nome === "INTEGRAL" && p.quantidade_alunos > 0,
      );

      if (periodo === "Infantil INTEGRAL") {
        return integralComAlunos.some((p) => p.cei_ou_emei === "EMEI");
      }

      if (periodo === "INTEGRAL") {
        return integralComAlunos.some((p) => p.cei_ou_emei === "CEI");
      }

      return false;
    }

    const periodoNormalizado = periodo.replace(/^Infantil\s+/i, "");
    return temAlunosNoPeriodo(periodoComAlunos, periodo, periodoNormalizado);
  });

export const LancamentoPorPeriodoCEI = ({
  mes,
  ano,
  periodoSelecionado,
  escolaInstituicao,
  periodosEscolaSimples,
  periodosEscolaCemeiComAlunosEmei,
  solicitacaoMedicaoInicial,
  onClickInfoBasicas,
  setObjSolicitacaoMIFinalizada,
  setSolicitacaoMedicaoInicial,
  setFinalizandoMedicao,
  naoPodeFinalizar,
  finalizacaoAntecipada,
  periodosPermissoesLancamentosEspeciais,
  temLancheEmergencialDiarioAtivo,
  ehIMR,
  errosAoSalvar,
  setErrosAoSalvar,
  handleFinalizarMedicao,
  opcaoSelecionada,
  setOpcaoSelecionada,
  arquivo,
  setArquivo,
  comOcorrencias,
  setComOcorrencias,
  modoOcorrencias,
  setModoOcorrencias,
  escolaSimples,
  setJustificativaSemLancamentos,
}) => {
  const [periodosComAlunos, setPeriodosComAlunos] = useState([]);
  const [exibirModalCentralDownloads, setExibirModalCentralDownloads] =
    useState(false);
  const [showModalFinalizarMedicao, setShowModalFinalizarMedicao] =
    useState(false);
  const [
    showModalFinalizarMedicaoSemLancamentos,
    setShowModalFinalizarMedicaoSemLancamentos,
  ] = useState(false);
  const [showModalSemOcorrenciasIMR, setShowModalSemOcorrenciasIMR] =
    useState(false);
  const [
    showModalConfirmarFinalizacaoAntecipada,
    setShowModalConfirmarFinalizacaoAntecipada,
  ] = useState(false);
  const [quantidadeAlimentacoesLancadas, setQuantidadeAlimentacoesLancadas] =
    useState(undefined);
  const [showModalEnviarCorrecao, setShowModalEnviarCorrecao] = useState(false);
  const [desabilitaSim, setDesabilitaSim] = useState(false);
  const [periodosInclusaoContinua, setPeriodosInclusaoContinua] =
    useState(undefined);
  const [inclusoesAutorizadasPP, setInclusoesAutorizadasPP] =
    useState(undefined);
  const [
    inclusoesEventoEspecificoAutorizadas,
    setInclusoesEventoEspecificoAutorizadas,
  ] = useState(undefined);
  const [
    solicitacoesKitLanchesAutorizadas,
    setSolicitacoesKitLanchesAutorizadas,
  ] = useState(undefined);
  const [
    solicitacoesAlteracaoLancheEmergencialAutorizadas,
    setSolicitacoesAlteracaoLancheEmergencialAutorizadas,
  ] = useState(undefined);

  const [erroAPI, setErroAPI] = useState("");

  const gerarPDFMedicaoInicial = async () => {
    const response = await relatorioMedicaoInicialPDF(
      solicitacaoMedicaoInicial.uuid,
    );
    if (response.status === HTTP_STATUS.OK) {
      setExibirModalCentralDownloads(true);
    } else {
      toastError("Erro ao exportar pdf. Tente novamente mais tarde.");
    }
  };

  useEffect(() => {
    const fetchPeriodoMensal = async () => {
      const params_matriculados = {
        escola_uuid: escolaInstituicao.uuid,
        mes: mes,
        ano: ano,
        tipo_turma: "REGULAR",
      };

      const response_matriculados =
        await getMatriculadosPeriodo(params_matriculados);
      const periodoComAlunos = agruparPeriodosComAlunos(
        response_matriculados.data,
      );

      let periodos = [
        ...new Set(
          periodosEscolaSimples.map((periodo) => periodo.periodo_escolar.nome),
        ),
      ];
      if (
        solicitacaoMedicaoInicial?.ue_possui_alunos_periodo_parcial ||
        solicitacaoMedicaoInicial?.escola_cei_com_inclusao_parcial_autorizada
      ) {
        if (!periodos.includes("PARCIAL")) {
          const indexPeriodoParcial = periodos.includes("INTEGRAL")
            ? periodos.indexOf("INTEGRAL") + 1
            : 0;
          periodos.splice(indexPeriodoParcial, 0, "PARCIAL");
        }
      }

      if (ehEscolaTipoCEMEI(escolaInstituicao)) {
        periodos = periodos
          .filter((periodo) => !["MANHA", "TARDE"].includes(periodo))
          .concat(periodosEscolaCemeiComAlunosEmei);

        periodos = filtrarPeriodosCemei(periodos, periodoComAlunos);
      }

      setPeriodosComAlunos(periodos, periodosEscolaCemeiComAlunosEmei);
    };

    fetchPeriodoMensal();
  }, [
    escolaInstituicao,
    solicitacaoMedicaoInicial,
    quantidadeAlimentacoesLancadas,
    mes,
    ano,
  ]);

  const renderBotaoFinalizar = () => {
    if (!solicitacaoMedicaoInicial) {
      return false;
    }
    return (
      solicitacaoMedicaoInicial.status ===
      "MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE"
    );
  };

  const escolaEnviaCorrecaoDreCodae = async () => {
    setDesabilitaSim(true);
    const endpoint =
      solicitacaoMedicaoInicial.status === "MEDICAO_CORRECAO_SOLICITADA_CODAE"
        ? escolaEnviaCorrecaoMedicaoInicialCODAE
        : escolaEnviaCorrecaoMedicaoInicialDRE;
    const response = await endpoint(solicitacaoMedicaoInicial.uuid);
    if (response.status === HTTP_STATUS.OK) {
      toastSuccess("Correção da Medição Inicial enviada com sucesso!");
      getQuantidadeAlimentacoesLancadasPeriodoGrupoAsync();
      getSolicitacaoMedicaoInicialAsync();
      setShowModalEnviarCorrecao(false);
    } else {
      toastError(getError(response.data));
    }
    setDesabilitaSim(false);
  };

  const getSolicitacaoMedicaoInicialAsync = async () => {
    if (ehMedicaoDividida(solicitacaoMedicaoInicial)) {
      const response = await retrieveSolicitacaoMedicaoInicial(
        solicitacaoMedicaoInicial.uuid,
      );
      if (response?.status === HTTP_STATUS.OK) {
        setSolicitacaoMedicaoInicial(response.data);
      }
      return;
    }

    const recreioNasFeriasUuid =
      typeof solicitacaoMedicaoInicial?.recreio_nas_ferias === "string"
        ? solicitacaoMedicaoInicial.recreio_nas_ferias
        : solicitacaoMedicaoInicial?.recreio_nas_ferias?.uuid ||
          new URLSearchParams(window.location.search).get("recreio_nas_ferias");

    const payload = {
      escola_uuid: escolaInstituicao.uuid,
      mes: mes,
      ano: ano,
      recreio_nas_ferias: recreioNasFeriasUuid,
      voltar_unico_registro: true,
    };

    const solicitacao = await getSolicitacaoMedicaoInicial(payload);
    setSolicitacaoMedicaoInicial(solicitacao.data[0]);
  };

  const getQuantidadeAlimentacoesLancadasPeriodoGrupoAsync = async () => {
    const params = { uuid_solicitacao: solicitacaoMedicaoInicial.uuid };
    const response =
      await getQuantidadeAlimentacoesLancadasPeriodoGrupo(params);
    if (response.status === HTTP_STATUS.OK) {
      setQuantidadeAlimentacoesLancadas(response.data.results);
    } else {
      toastError(
        "Erro ao carregar quantidades de alimentações lançadas. Tente novamente mais tarde.",
      );
    }
  };

  const getPeriodosInclusaoContinuaAsync = async () => {
    const response = await getPeriodosInclusaoContinua({
      mes,
      ano,
    });
    if (response.status === HTTP_STATUS.OK) {
      setPeriodosInclusaoContinua(response.data.periodos);
      if (response.data.periodos) {
        await getInclusoesAutorizadasPPAsync(
          Object.keys(response.data.periodos),
        );
      }
    } else {
      setErroAPI(
        "Erro ao carregar períodos de inclusão contínua. Tente novamente mais tarde.",
      );
    }
  };

  const getSolicitacoesKitLanchesAutorizadasAsync = async () => {
    if (ehEscolaTipoCEMEI(escolaInstituicao)) {
      const escola_uuid = escolaInstituicao.uuid;
      const tipo_solicitacao = "Kit Lanche";
      const recreioNasFeriasUuid =
        typeof solicitacaoMedicaoInicial?.recreio_nas_ferias === "string"
          ? solicitacaoMedicaoInicial.recreio_nas_ferias
          : solicitacaoMedicaoInicial?.recreio_nas_ferias?.uuid ||
            new URLSearchParams(window.location.search).get(
              "recreio_nas_ferias",
            );
      const response = await getSolicitacoesKitLanchesAutorizadasEscola({
        escola_uuid,
        mes,
        ano,
        tipo_solicitacao,
        recreio_nas_ferias: recreioNasFeriasUuid,
      });
      if (response.status === HTTP_STATUS.OK) {
        setSolicitacoesKitLanchesAutorizadas(
          filtrarPorPeriodoApontamento(
            response.data.results,
            solicitacaoMedicaoInicial,
            mes,
            ano,
          ),
        );
      } else {
        setErroAPI(
          "Erro ao carregar Kit Lanches CEMEI Autorizadas. Tente novamente mais tarde.",
        );
      }
    }
  };

  const getSolicitacoesAlteracaoLancheEmergencialAutorizadasAsync =
    async () => {
      if (ehEscolaTipoCEMEI(escolaInstituicao)) {
        const params = {};
        const recreioNasFeriasUuid =
          typeof solicitacaoMedicaoInicial?.recreio_nas_ferias === "string"
            ? solicitacaoMedicaoInicial.recreio_nas_ferias
            : solicitacaoMedicaoInicial?.recreio_nas_ferias?.uuid ||
              new URLSearchParams(window.location.search).get(
                "recreio_nas_ferias",
              );
        params["escola_uuid"] = escolaInstituicao.uuid;
        params["tipo_solicitacao"] = "Alteração";
        params["mes"] = mes;
        params["ano"] = ano;
        params["eh_lanche_emergencial"] = true;
        params["recreio_nas_ferias"] = recreioNasFeriasUuid;
        const response =
          await getSolicitacoesAlteracoesAlimentacaoAutorizadasEscola(params);
        if (response.status === HTTP_STATUS.OK) {
          setSolicitacoesAlteracaoLancheEmergencialAutorizadas(
            filtrarPorPeriodoApontamento(
              response.data.results,
              solicitacaoMedicaoInicial,
              mes,
              ano,
            ),
          );
        } else {
          setErroAPI(
            "Erro ao carregar Alteração de Lanche Emergencial CEMEI Autorizadas. Tente novamente mais tarde.",
          );
        }
      }
    };

  const getInclusoesAutorizadasPPAsync = async (periodosChaves) => {
    if (!ehEscolaTipoCEMEI(escolaInstituicao) || !periodosChaves) {
      return;
    }
    const params = {};
    params["escola_uuid"] = escolaInstituicao.uuid;
    params["tipo_solicitacao"] = "Inclusão de";
    params["mes"] = mes;
    params["ano"] = ano;
    params["periodos_escolares"] = periodosChaves;
    params["tipo_doc"] = "INC_ALIMENTA_CONTINUA";
    const response = await getSolicitacoesInclusoesAutorizadasEscola(params);
    if (response.status === HTTP_STATUS.OK) {
      setInclusoesAutorizadasPP(response.data.results);
    }
  };

  const getSolicitacoesInclusoesComEventoEspecificoAsync = async () => {
    if (!ehEscolaTipoCEMEI(escolaInstituicao)) {
      return;
    }
    const escola_uuid = escolaInstituicao.uuid;
    const tipo_solicitacao = "Inclusão de";
    const response =
      await getSolicitacoesInclusoesEventoEspecificoAutorizadasEscola({
        escola_uuid,
        mes,
        ano,
        tipo_solicitacao,
      });
    if (response.status === HTTP_STATUS.OK) {
      setInclusoesEventoEspecificoAutorizadas(response.data);
    }
  };

  useEffect(() => {
    if (ehEscolaTipoCEMEI(escolaInstituicao)) {
      getPeriodosInclusaoContinuaAsync();
      getSolicitacoesKitLanchesAutorizadasAsync();
      getSolicitacoesAlteracaoLancheEmergencialAutorizadasAsync();
      getSolicitacoesInclusoesComEventoEspecificoAsync();
    }
    solicitacaoMedicaoInicial &&
      getQuantidadeAlimentacoesLancadasPeriodoGrupoAsync();
  }, [periodoSelecionado, solicitacaoMedicaoInicial]);

  const tiposAlimentacaoPeriodosEmei = (nomePeriodo) => {
    let tiposAlimentacao = [];

    if (
      ehEmeiDaCemei(
        escolaInstituicao,
        periodosEscolaCemeiComAlunosEmei,
        nomePeriodo,
      )
    ) {
      const periodo = periodosEscolaSimples.find(
        (p) =>
          `Infantil ${p.periodo_escolar.nome}` === nomePeriodo &&
          p.tipo_unidade_escolar.iniciais === "EMEI",
      );
      tiposAlimentacao = periodo?.tipos_alimentacao.filter(
        (alimentacao) => alimentacao.nome !== "Lanche Emergencial",
      );
    }
    const ordenacao = (a, b) => a.nome.localeCompare(b.nome);
    return tiposAlimentacao.sort(ordenacao);
  };

  const uuidPeriodoEscolar = (nomePeriodo) => {
    let uuidPeriodo = null;
    if (
      ehEmeiDaCemei(
        escolaInstituicao,
        periodosEscolaCemeiComAlunosEmei,
        nomePeriodo,
      )
    ) {
      const periodo = periodosEscolaSimples.find(
        (p) =>
          `Infantil ${p.periodo_escolar.nome}` === nomePeriodo &&
          p.tipo_unidade_escolar.iniciais === "EMEI",
      );
      uuidPeriodo = periodo?.periodo_escolar?.uuid;
    }

    return uuidPeriodo;
  };

  const adicionarTiposUnicos = (tiposAlimentacao, novosTipos) => {
    for (const tipo of novosTipos) {
      const jaExiste = tiposAlimentacao.some((t) => t.nome === tipo.nome);
      if (!jaExiste) {
        tiposAlimentacao.push(tipo);
      }
    }
  };

  const tiposAlimentacaoProgramasEProjetos = () => {
    let tiposAlimentacao = [];
    Object.keys(periodosInclusaoContinua).forEach((periodo) => {
      const periodoProgramasEProjetos = periodosEscolaSimples.find(
        (p) =>
          p.periodo_escolar.nome === periodo &&
          p.tipo_unidade_escolar.iniciais === "EMEI",
      );
      if (periodoProgramasEProjetos) {
        const tipos = periodoProgramasEProjetos.tipos_alimentacao;
        tiposAlimentacao = [...tiposAlimentacao, ...tipos];
      }
    });

    tiposAlimentacao = removeObjetosDuplicados(tiposAlimentacao, "nome").filter(
      (alimentacao) => alimentacao.nome !== "Lanche Emergencial",
    );

    if (inclusoesAutorizadasPP?.length > 0) {
      const tiposNaInclusao = new Set();
      inclusoesAutorizadasPP.forEach((inclusao) => {
        inclusao.alimentacoes.split(", ").forEach((ali) => {
          if (!tiposNaInclusao.has(ali)) {
            tiposNaInclusao.add(ali);
          }
        });
      });
      tiposNaInclusao.forEach((nomeOriginal) => {
        const nomeExibicao = {
          lanche_4h: "Lanche 4h",
          lanche: "Lanche",
          refeicao: "Refeição",
          sobremesa: "Sobremesa",
        }[nomeOriginal];
        if (
          nomeExibicao &&
          !tiposAlimentacao.find((t) => t.nome === nomeExibicao)
        ) {
          tiposAlimentacao.push({ nome: nomeExibicao, uuid: null });
        }
      });
    }

    if (inclusoesEventoEspecificoAutorizadas?.length > 0) {
      const tiposDosVinculos = inclusoesEventoEspecificoAutorizadas.flatMap(
        (vinculo) => vinculo.tipos_alimentacao,
      );
      adicionarTiposUnicos(tiposAlimentacao, tiposDosVinculos);
    }

    return tiposAlimentacao;
  };

  const renderBotaoFinalizarSemLancamentos = () => {
    return !recreioNasFeriasDaMedicao(solicitacaoMedicaoInicial);
  };

  const onClickFinalizarMedicaoSemLancamentos = () => {
    setShowModalFinalizarMedicaoSemLancamentos(true);
  };

  const onClickBotaoFinalizar = () => {
    if (finalizacaoAntecipada) {
      setShowModalConfirmarFinalizacaoAntecipada(true);
      return;
    }

    onClickFinalizarMedicao();
  };

  const confirmarFinalizacaoAntecipada = () => {
    setShowModalConfirmarFinalizacaoAntecipada(false);
    onClickFinalizarMedicao();
  };

  const onClickFinalizarMedicao = () => {
    if (!ehIMR) {
      setShowModalFinalizarMedicao(true);
      return;
    }
    if (!comOcorrencias) {
      if (errosAoSalvar && errosAoSalvar.length === 0) {
        const errosAoSalvar_ = deepCopy(errosAoSalvar);
        errosAoSalvar_.push({
          erro: "Faça avaliação do serviço prestado pela empresa.",
          periodo_escolar: "OCORRENCIAS",
        });
        setErrosAoSalvar(errosAoSalvar_);
      }
    } else {
      if (comOcorrencias === "false") {
        setShowModalSemOcorrenciasIMR(true);
      } else {
        handleFinalizarMedicao();
      }
    }
  };

  return (
    <div>
      {erroAPI && <div>{erroAPI}</div>}
      {solicitacaoMedicaoInicial &&
        !erroAPI &&
        quantidadeAlimentacoesLancadas && (
          <>
            {ehIMR && (
              <BlocoOcorrencias
                modoOcorrencias={modoOcorrencias}
                setModoOcorrencias={setModoOcorrencias}
                arquivos={arquivo}
                setArquivos={setArquivo}
                comOcorrencias={comOcorrencias}
                setComOcorrencias={setComOcorrencias}
                errosAoSalvar={errosAoSalvar}
                setErrosAoSalvar={setErrosAoSalvar}
                mes={mes}
                ano={ano}
                escolaSimples={escolaSimples}
                statusSolicitacao={solicitacaoMedicaoInicial.status}
                logsOcorrencia={
                  solicitacaoMedicaoInicial.ocorrencia?.logs || []
                }
                solicitacaoMedicaoInicialUuid={solicitacaoMedicaoInicial.uuid}
                editalMedicaoUuid={editalMedicaoDividida(
                  solicitacaoMedicaoInicial,
                )}
              />
            )}
            <div className="row pb-2">
              <div className="col">
                <b className="section-title">Períodos</b>
              </div>
            </div>
            {!recreioNasFeriasDaMedicao(solicitacaoMedicaoInicial) && (
              <>
                {periodosComAlunos.map((nomePeriodo, index) => (
                  <CardLancamentoCEI
                    key={index}
                    textoCabecalho={nomePeriodo}
                    cor={CORES[index % CORES.length]}
                    solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
                    escolaInstituicao={escolaInstituicao}
                    quantidadeAlimentacoesLancadas={
                      quantidadeAlimentacoesLancadas
                    }
                    periodoSelecionado={periodoSelecionado}
                    periodosEscolaCemeiComAlunosEmei={
                      periodosEscolaCemeiComAlunosEmei
                    }
                    tiposAlimentacao={tiposAlimentacaoPeriodosEmei(nomePeriodo)}
                    uuidPeriodoEscolar={uuidPeriodoEscolar(nomePeriodo)}
                    errosAoSalvar={errosAoSalvar}
                    periodosPermissoesLancamentosEspeciais={
                      periodosPermissoesLancamentosEspeciais
                    }
                  />
                ))}
                {periodosInclusaoContinua && (
                  <CardLancamentoCEI
                    key={periodosComAlunos.length + 1}
                    textoCabecalho={"Programas e Projetos"}
                    cor={CORES[9]}
                    solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
                    escolaInstituicao={escolaInstituicao}
                    quantidadeAlimentacoesLancadas={
                      quantidadeAlimentacoesLancadas
                    }
                    periodoSelecionado={periodoSelecionado}
                    periodosEscolaCemeiComAlunosEmei={
                      periodosEscolaCemeiComAlunosEmei
                    }
                    tiposAlimentacao={tiposAlimentacaoProgramasEProjetos()}
                    errosAoSalvar={errosAoSalvar}
                    periodosInclusaoContinua={periodosInclusaoContinua}
                    inclusoesEventoEspecificoAutorizadas={
                      inclusoesEventoEspecificoAutorizadas
                    }
                  />
                )}
                {((solicitacoesKitLanchesAutorizadas &&
                  solicitacoesKitLanchesAutorizadas.length > 0) ||
                  (solicitacoesAlteracaoLancheEmergencialAutorizadas &&
                    solicitacoesAlteracaoLancheEmergencialAutorizadas.length >
                      0) ||
                  temLancheEmergencialDiarioAtivo) && (
                  <CardLancamentoCEI
                    key={
                      periodosComAlunos.length +
                      1 +
                      (periodosInclusaoContinua ? 1 : 0)
                    }
                    textoCabecalho={"Solicitações de Alimentação"}
                    cor={
                      CORES[
                        periodosComAlunos.length +
                          1 +
                          (periodosInclusaoContinua ? 1 : 0)
                      ]
                    }
                    solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
                    escolaInstituicao={escolaInstituicao}
                    quantidadeAlimentacoesLancadas={
                      quantidadeAlimentacoesLancadas
                    }
                    periodoSelecionado={periodoSelecionado}
                    periodosEscolaCemeiComAlunosEmei={
                      periodosEscolaCemeiComAlunosEmei
                    }
                    tiposAlimentacao={[
                      { nome: "Kit Lanche" },
                      { nome: "Lanche Emergencial" },
                    ]}
                    errosAoSalvar={errosAoSalvar}
                  />
                )}
                {ehEscolaTipoCEMEI(escolaInstituicao) &&
                  quantidadeAlimentacoesLancadas.some(
                    (qtd) =>
                      qtd.nome_periodo_grupo ===
                      "Solicitações de Alimentação Extraordinárias",
                  ) && (
                    <CardLancamentoCEI
                      key={periodosComAlunos.length + 2}
                      textoCabecalho={
                        "Solicitações de Alimentação Extraordinárias"
                      }
                      cor={COR_SOLICITACOES_ALIMENTACAO_EXTRAORDINARIAS}
                      solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
                      escolaInstituicao={escolaInstituicao}
                      quantidadeAlimentacoesLancadas={
                        quantidadeAlimentacoesLancadas
                      }
                      periodoSelecionado={periodoSelecionado}
                      periodosEscolaCemeiComAlunosEmei={
                        periodosEscolaCemeiComAlunosEmei
                      }
                      tiposAlimentacao={[{ nome: "Lanche Emergencial" }]}
                      errosAoSalvar={errosAoSalvar}
                    />
                  )}
              </>
            )}
            {recreioNasFeriasDaMedicao(solicitacaoMedicaoInicial) && (
              <>
                {(!ehEscolaTipoCEMEI(escolaInstituicao) ||
                  recreioNasFeriasDaMedicaoCEIdaCEMEI(
                    solicitacaoMedicaoInicial,
                  )) && (
                  <CardLancamentoCEI
                    textoCabecalho={`Recreio nas Férias${ehEscolaTipoCEMEI(escolaInstituicao) ? " - de 0 a 3 anos e 11 meses" : ""}`}
                    cor={CORES[10]}
                    grupo={
                      ehEscolaTipoCEMEI(escolaInstituicao)
                        ? "Recreio nas Férias - de 0 a 3 anos e 11 meses"
                        : "Recreio nas Férias"
                    }
                    tipos_alimentacao={tiposAlimentacaoRecreio(
                      solicitacaoMedicaoInicial,
                      escolaInstituicao,
                    )}
                    periodoSelecionado={periodoSelecionado}
                    solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
                    ehGrupoSolicitacoesDeAlimentacao={true}
                    quantidadeAlimentacoesLancadas={
                      quantidadeAlimentacoesLancadas
                    }
                    errosAoSalvar={errosAoSalvar}
                  />
                )}
                {recreioNasFeriasDaMedicaoEMEIdaCEMEI(
                  solicitacaoMedicaoInicial,
                ) && (
                  <CardLancamentoCEI
                    textoCabecalho="Recreio nas Férias - 4 a 14 anos"
                    cor={CORES[12]}
                    tiposAlimentacao={tiposAlimentacaoRecreio(
                      solicitacaoMedicaoInicial,
                      escolaInstituicao,
                    )}
                    periodoSelecionado={periodoSelecionado}
                    solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
                    ehGrupoSolicitacoesDeAlimentacao={true}
                    quantidadeAlimentacoesLancadas={
                      quantidadeAlimentacoesLancadas
                    }
                    errosAoSalvar={errosAoSalvar}
                    grupo="Recreio nas Férias - 4 a 14 anos"
                  />
                )}
                {recreioNasFeriasComColaboradores(
                  solicitacaoMedicaoInicial,
                ) && (
                  <CardLancamentoCEI
                    textoCabecalho="Colaboradores"
                    cor={CORES[11]}
                    tiposAlimentacao={tiposAlimentacaoRecreio(
                      solicitacaoMedicaoInicial,
                      escolaInstituicao,
                      true,
                    )}
                    periodoSelecionado={periodoSelecionado}
                    solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
                    ehGrupoSolicitacoesDeAlimentacao={true}
                    quantidadeAlimentacoesLancadas={
                      quantidadeAlimentacoesLancadas
                    }
                    errosAoSalvar={errosAoSalvar}
                    grupo="Colaboradores"
                  />
                )}
                {recreioNasFeriasDaMedicaoEMEIdaCEMEI(
                  solicitacaoMedicaoInicial,
                ) &&
                  ((solicitacoesKitLanchesAutorizadas &&
                    solicitacoesKitLanchesAutorizadas.length > 0) ||
                    (solicitacoesAlteracaoLancheEmergencialAutorizadas &&
                      solicitacoesAlteracaoLancheEmergencialAutorizadas.length >
                        0) ||
                    temLancheEmergencialDiarioAtivo) && (
                    <CardLancamentoCEI
                      textoCabecalho={"Solicitações de Alimentação"}
                      cor={CORES[5]}
                      solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
                      escolaInstituicao={escolaInstituicao}
                      quantidadeAlimentacoesLancadas={
                        quantidadeAlimentacoesLancadas
                      }
                      periodoSelecionado={periodoSelecionado}
                      periodosEscolaCemeiComAlunosEmei={
                        periodosEscolaCemeiComAlunosEmei
                      }
                      tiposAlimentacao={[
                        { nome: "Kit Lanche" },
                        { nome: "Lanche Emergencial" },
                      ]}
                      errosAoSalvar={errosAoSalvar}
                      grupo="Solicitações de Alimentação"
                    />
                  )}
              </>
            )}
            <div className="mt-4">
              {renderBotaoFinalizar() ? (
                <div className="row">
                  <div className="col-12 text-end">
                    {renderBotaoFinalizarSemLancamentos() && (
                      <Botao
                        texto="Finalizar sem lançamentos"
                        style={BUTTON_STYLE.GREEN_OUTLINE}
                        disabled={
                          !usuarioEhEscolaTerceirizadaDiretor() ||
                          comOcorrencias === "true" ||
                          naoPodeFinalizar
                        }
                        exibirTooltip={comOcorrencias === "true"}
                        tooltipTitulo="Você avaliou o serviço com ocorrências, não é possível finalizar a medição sem lançamentos."
                        classTooltip="icone-info-invalid"
                        onClick={() => onClickFinalizarMedicaoSemLancamentos()}
                      />
                    )}
                    <Botao
                      texto="Finalizar"
                      style={BUTTON_STYLE.GREEN}
                      className="ms-3"
                      disabled={
                        !usuarioEhEscolaTerceirizadaDiretor() ||
                        naoPodeFinalizar
                      }
                      onClick={() => {
                        setJustificativaSemLancamentos("");
                        onClickBotaoFinalizar();
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div className="row">
                  <div className="col-12 text-end">
                    <Botao
                      texto="Exportar PDF"
                      style={BUTTON_STYLE.GREEN_OUTLINE}
                      onClick={() => gerarPDFMedicaoInicial()}
                    />
                    {renderBotaoEnviarCorrecao(solicitacaoMedicaoInicial) && (
                      <Botao
                        texto="Enviar Correção"
                        type={BUTTON_TYPE.BUTTON}
                        style={BUTTON_STYLE.GREEN}
                        className="ms-3"
                        onClick={() => setShowModalEnviarCorrecao(true)}
                        disabled={verificaSeEnviarCorrecaoDisabled(
                          quantidadeAlimentacoesLancadas,
                          solicitacaoMedicaoInicial,
                        )}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
            <ModalFinalizarMedicao
              showModal={showModalFinalizarMedicao}
              setErrosAoSalvar={(value) => setErrosAoSalvar(value)}
              closeModal={() => setShowModalFinalizarMedicao(false)}
              setObjSolicitacaoMIFinalizada={setObjSolicitacaoMIFinalizada}
              escolaInstituicao={escolaInstituicao}
              solicitacaoMedicaoInicial={solicitacaoMedicaoInicial}
              onClickInfoBasicas={onClickInfoBasicas}
              setFinalizandoMedicao={setFinalizandoMedicao}
              opcaoSelecionada={opcaoSelecionada}
              setOpcaoSelecionada={setOpcaoSelecionada}
              arquivo={arquivo}
              setArquivo={setArquivo}
              handleFinalizarMedicao={handleFinalizarMedicao}
            />
            <ModalFinalizarMedicaoSemLancamentos
              mes={mes}
              ano={ano}
              showModal={showModalFinalizarMedicaoSemLancamentos}
              closeModal={() =>
                setShowModalFinalizarMedicaoSemLancamentos(false)
              }
              setJustificativaSemLancamentos={setJustificativaSemLancamentos}
              handleFinalizarMedicao={handleFinalizarMedicao}
            />
            <ModalPadraoSimNao
              showModal={showModalConfirmarFinalizacaoAntecipada}
              closeModal={() =>
                setShowModalConfirmarFinalizacaoAntecipada(false)
              }
              tituloModal="Finalizar lançamentos"
              descricaoModal={
                <>
                  <p>
                    Ao finalizar a medição antes do término do período letivo, a
                    frequência e as alimentações serão zeradas. Caso sejam
                    servidas alimentações até o último dia letivo, a medição não
                    deverá ser finalizada.
                  </p>
                  <p>Deseja finalizar e enviar essa medição agora?</p>
                </>
              }
              funcaoSim={confirmarFinalizacaoAntecipada}
            />
            <ModalSolicitacaoDownload
              show={exibirModalCentralDownloads}
              setShow={setExibirModalCentralDownloads}
            />
            <ModalPadraoSimNao
              showModal={showModalEnviarCorrecao}
              closeModal={() => setShowModalEnviarCorrecao(false)}
              tituloModal={`Enviar Correção para ${
                solicitacaoMedicaoInicial.status ===
                "MEDICAO_CORRECAO_SOLICITADA_CODAE"
                  ? "CODAE"
                  : "DRE"
              }`}
              descricaoModal={
                <p className="col-12 my-3 p-0">
                  Deseja enviar a correção para{" "}
                  {solicitacaoMedicaoInicial.status ===
                  "MEDICAO_CORRECAO_SOLICITADA_CODAE"
                    ? "CODAE"
                    : "DRE"}
                  ?
                </p>
              }
              funcaoSim={escolaEnviaCorrecaoDreCodae}
              desabilitaSim={desabilitaSim}
            />
            <ModalSemOcorrenciasIMR
              show={showModalSemOcorrenciasIMR}
              handleFinalizarMedicao={handleFinalizarMedicao}
              handleClose={() => setShowModalSemOcorrenciasIMR(false)}
              mes={mes}
              ano={ano}
            />
          </>
        )}
    </div>
  );
};
