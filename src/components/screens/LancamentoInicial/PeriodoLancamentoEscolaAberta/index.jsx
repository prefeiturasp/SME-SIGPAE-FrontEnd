import { Spin, Tabs } from "antd";
import HTTP_STATUS from "http-status-codes";
import { useEffect, useRef, useState } from "react";
import { Field, Form } from "react-final-form";
import { useLocation, useNavigate } from "react-router-dom";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_ICON,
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
import {
  getCategoriasDeMedicao,
  getDiasParaCorrecao,
  getValoresPeriodosLancamentos,
  setPeriodoLancamento,
  updateValoresPeriodosLancamentos,
} from "src/services/medicaoInicial/periodoLancamentoMedicao.service";
import { getEscolaAbertaPorMesAno } from "src/services/medicaoInicial/escolaAberta.service";
import { escolaCorrigeMedicao } from "src/services/medicaoInicial/solicitacaoMedicaoInicial.service";
import {
  DETALHAMENTO_DO_LANCAMENTO,
  MEDICAO_INICIAL,
} from "src/configs/constants";
import ModalErro from "../PeriodoLancamentoMedicaoInicial/components/ModalErro";
import ModalObservacaoDiaria from "../PeriodoLancamentoMedicaoInicial/components/ModalObservacaoDiaria";
import ModalSalvarCorrecoes from "../PeriodoLancamentoMedicaoInicial/components/ModalSalvarCorrecoes";
import { ModalVoltarPeriodoLancamento } from "../PeriodoLancamentoMedicaoInicial/components/ModalVoltarPeriodoLancamento";
import "../PeriodoLancamentoMedicaoInicial/styles.scss";
import "./styles.scss";
import {
  NOME_GRUPO_ESCOLA_ABERTA,
  dataHabilitada,
  dataNoPeriodo,
  montarDiasDaSemana,
  montarLinhasTiposAlimentacao,
  montarPayload,
  montarSemanas,
  montarValoresIniciais,
  nomesDiasSemana,
  obterMedicaoUuid,
  obterTextoForaDoMes,
  textoBotaoObservacao,
  validarLancamentos,
  validarValorAlimentacao,
} from "./helper";
import {
  diaDentroDoPeriodoApontamento,
  ehMedicaoDividida,
  rotuloComEmpresa,
} from "../LancamentoMedicaoInicial/helper";

const obterSolicitacaoDaUrl = (location, solicitacaoParam) => {
  const params = new URLSearchParams(location.search);
  const solicitacao =
    solicitacaoParam || location.state?.solicitacaoMedicaoInicial;

  return {
    uuid: solicitacao?.uuid || params.get("uuid"),
    escolaUuid: solicitacao?.escola_uuid || params.get("escola_uuid"),
    mes: solicitacao?.mes || params.get("mes"),
    ano: solicitacao?.ano || params.get("ano"),
  };
};

const normalizarObservacao = (valor) =>
  ["<p></p>\n", "<p></p>", "", null, undefined].includes(valor) ? 0 : valor;

const criarValidadorLinha =
  (nomeLinha, numParticipantes, obrigatorio) => (value) =>
    validarValorAlimentacao(nomeLinha, value, numParticipantes, obrigatorio);

export const PeriodoLancamentoEscolaAberta = ({
  solicitacao: solicitacaoParam = null,
  somenteLeitura = false,
  modoCorrecao = false,
  diasParaCorrecao = [],
  onChangeDiaCorrecao = () => {},
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const formRef = useRef(null);

  const [dados, setDados] = useState(null);
  const [valoresSalvos, setValoresSalvos] = useState([]);
  const [valoresObservacoes, setValoresObservacoes] = useState([]);
  const [semanaSelecionada, setSemanaSelecionada] = useState("1");
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [ultimaAtualizacaoMedicao, setUltimaAtualizacaoMedicao] =
    useState(null);
  const [showModalObservacao, setShowModalObservacao] = useState(false);
  const [showModalVoltar, setShowModalVoltar] = useState(false);
  const [showModalSalvarCorrecoes, setShowModalSalvarCorrecoes] =
    useState(false);
  const [showModalErro, setShowModalErro] = useState(false);
  const [observacaoSelecionada, setObservacaoSelecionada] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [diasLiberadosCorrecao, setDiasLiberadosCorrecao] = useState([]);

  const solicitacaoMedicao =
    solicitacaoParam || location.state?.solicitacaoMedicaoInicial;
  const statusPeriodo = location.state?.status_periodo;
  const statusSolicitacao = location.state?.status_solicitacao;
  const justificativaCorrecao = location.state?.justificativa_periodo;
  const ehFluxoCorrecao =
    [
      "MEDICAO_CORRECAO_SOLICITADA",
      "MEDICAO_CORRECAO_SOLICITADA_CODAE",
      "MEDICAO_CORRIGIDA_PELA_UE",
      "MEDICAO_CORRIGIDA_PARA_CODAE",
    ].includes(statusPeriodo) &&
    (!statusSolicitacao ||
      [
        "MEDICAO_CORRECAO_SOLICITADA",
        "MEDICAO_CORRECAO_SOLICITADA_CODAE",
      ].includes(statusSolicitacao));

  useEffect(() => {
    const carregarDados = async () => {
      const { uuid, escolaUuid, mes, ano } = obterSolicitacaoDaUrl(
        location,
        solicitacaoParam,
      );

      if (!uuid || !escolaUuid || !mes || !ano) {
        toastError("Não foi possível carregar os dados da Escola Aberta.");
        setLoading(false);
        return;
      }

      const responseEscolaAberta = await getEscolaAbertaPorMesAno({
        escola_uuid: escolaUuid,
        mes,
        ano,
      });

      if (
        responseEscolaAberta?.status !== HTTP_STATUS.OK ||
        !responseEscolaAberta.data?.possui_cadastro
      ) {
        toastError("Não foi encontrado cadastro de Escola Aberta para o mês.");
        setLoading(false);
        return;
      }

      const responseCategorias = await getCategoriasDeMedicao();
      const categoriaAlimentacao = responseCategorias?.data?.find((categoria) =>
        categoria.nome.includes("ALIMENTAÇÃO"),
      );

      if (!categoriaAlimentacao) {
        toastError("Não foi possível carregar a categoria de alimentação.");
        setLoading(false);
        return;
      }

      if (ehFluxoCorrecao) {
        const responseDiasCorrecao = await getDiasParaCorrecao({
          uuid_solicitacao_medicao: uuid,
          nome_grupo: NOME_GRUPO_ESCOLA_ABERTA,
        });
        setDiasLiberadosCorrecao(
          responseDiasCorrecao?.status === HTTP_STATUS.OK
            ? responseDiasCorrecao.data || []
            : [],
        );
      }

      const responseValores = await getValoresPeriodosLancamentos({
        uuid_solicitacao_medicao: uuid,
        nome_grupo: NOME_GRUPO_ESCOLA_ABERTA,
      });
      const valoresIniciaisSalvos =
        responseValores?.status === HTTP_STATUS.OK
          ? responseValores.data || []
          : [];

      const mesAno = new Date(Number(ano), Number(mes) - 1, 1);
      const cadastro = responseEscolaAberta.data.cadastro;
      const linhas = montarLinhasTiposAlimentacao(cadastro.tipos_alimentacao);
      const valoresIniciais = montarValoresIniciais({
        cadastro,
        linhas,
        categoriaId: categoriaAlimentacao.id,
        mesAno,
        valoresSalvos: valoresIniciaisSalvos,
      });
      valoresIniciais.justificativa_periodo = justificativaCorrecao || "";
      valoresIniciais.mes_lancamento = rotuloComEmpresa(
        valoresIniciais.mes_lancamento,
        solicitacaoMedicao,
      );

      setDados({
        uuid,
        mesAno,
        cadastro,
        linhas,
        categoriaId: categoriaAlimentacao.id,
        categoriaUuid: categoriaAlimentacao.uuid,
        categoriaNome: categoriaAlimentacao.nome,
        valoresIniciais,
      });
      setValoresSalvos(valoresIniciaisSalvos);
      setValoresObservacoes(
        valoresIniciaisSalvos.filter(
          (valor) => valor.nome_campo === "observacoes",
        ),
      );
      setUltimaAtualizacaoMedicao(
        valoresIniciaisSalvos[0]?.medicao_alterado_em || null,
      );
      setLoading(false);
    };

    carregarDados();
  }, [location, solicitacaoParam]);

  useEffect(() => {
    if (!formRef.current) {
      return undefined;
    }

    return formRef.current.subscribe(
      ({ values, errors }) => {
        setFormValues(values);
        setFormErrors(errors);
      },
      { values: true, errors: true },
    );
  }, [dados]);

  const montarColunas = (mesAno, cadastro, semana = semanaSelecionada) =>
    montarDiasDaSemana(mesAno, Number(semana)).map((diaInfo) => {
      const dentroDoPeriodoDaEmpresa = diaDentroDoPeriodoApontamento(
        solicitacaoMedicao,
        diaInfo.dia,
        diaInfo.mes,
        diaInfo.ano,
      );
      const dataDisponivel =
        dataNoPeriodo(diaInfo, mesAno, cadastro) && dentroDoPeriodoDaEmpresa;
      let habilitado =
        dataHabilitada(diaInfo, mesAno, cadastro) && dentroDoPeriodoDaEmpresa;

      if (somenteLeitura) {
        habilitado = dataDisponivel;
      } else if (ehFluxoCorrecao) {
        habilitado =
          dataDisponivel &&
          diasLiberadosCorrecao.some(
            (diaCorrecao) =>
              String(diaCorrecao.dia) === String(diaInfo.dia) &&
              String(diaCorrecao.categoria_medicao) ===
                String(dados?.categoriaId),
          );
      }

      return {
        ...diaInfo,
        foraDoMes: obterTextoForaDoMes(diaInfo, mesAno),
        habilitado,
      };
    });

  const correcaoPossuiCampoVazio = (values = formValues) => {
    if (!ehFluxoCorrecao || !dados) {
      return false;
    }

    return diasLiberadosCorrecao
      .filter(
        (diaCorrecao) =>
          String(diaCorrecao.categoria_medicao) === String(dados.categoriaId),
      )
      .some(({ dia }) =>
        dados.linhas.some((linha) => {
          const chave = `${linha.name}__dia_${dia}__categoria_${dados.categoriaId}`;
          return [undefined, null, ""].includes(values[chave]);
        }),
      );
  };

  const obterMedicaoUuidAtual = () =>
    obterMedicaoUuid(valoresSalvos) || diasLiberadosCorrecao[0]?.medicao;

  const salvarObservacao = async () => {
    if (!observacaoSelecionada || !dados) {
      return;
    }

    const { dia } = observacaoSelecionada;
    const chave = `observacoes__dia_${dia}__categoria_${dados.categoriaId}`;
    const valor = formRef.current?.getState().values[chave];
    const payload = {
      solicitacao_medicao_inicial: dados.uuid,
      grupo: NOME_GRUPO_ESCOLA_ABERTA,
      eh_observacao: true,
      valores_medicao: [
        {
          dia,
          valor: normalizarObservacao(valor),
          nome_campo: "observacoes",
          categoria_medicao: dados.categoriaId,
          tipo_alimentacao: "",
        },
      ],
    };

    const medicaoUuid = obterMedicaoUuidAtual();
    const response = medicaoUuid
      ? await updateValoresPeriodosLancamentos(medicaoUuid, payload)
      : await setPeriodoLancamento(payload);

    if ([HTTP_STATUS.OK, HTTP_STATUS.CREATED].includes(response?.status)) {
      const valoresAtualizados = response.data.valores_medicao || [];
      setValoresSalvos(valoresAtualizados);
      setValoresObservacoes(
        valoresAtualizados.filter((item) => item.nome_campo === "observacoes"),
      );
      setUltimaAtualizacaoMedicao(
        valoresAtualizados[0]?.medicao_alterado_em || null,
      );
      const form = formRef.current;
      form?.restart({ ...form.getState().values });
      toastSuccess("Observação salva com sucesso");
      return;
    }

    toastError("Erro ao salvar observação.");
  };

  const prepararSalvamento = (form, semana = semanaSelecionada) => {
    const values = form.getState().values;
    const colunasHabilitadas = montarColunas(
      dados.mesAno,
      dados.cadastro,
      semana,
    ).filter((coluna) => coluna.habilitado);

    const erros = validarLancamentos(
      values,
      colunasHabilitadas,
      dados.linhas,
      dados.categoriaId,
      dados.cadastro.num_participantes,
      ehFluxoCorrecao,
    );

    if (erros.length) {
      toastError(erros[0].erro);
      return null;
    }

    const medicaoUuid = obterMedicaoUuidAtual();
    const payload = montarPayload({
      solicitacaoUuid: dados.uuid,
      categoriaId: dados.categoriaId,
      values,
      colunasHabilitadas,
      linhas: dados.linhas,
      numParticipantes: dados.cadastro.num_participantes,
      incluirRemocoes: Boolean(medicaoUuid),
      incluirRemocoesObservacoes: Boolean(medicaoUuid) && !ehFluxoCorrecao,
    });

    return { medicaoUuid, payload };
  };

  const salvarCorrecoes = async (form) => {
    const preparo = prepararSalvamento(form);
    if (!preparo) {
      return;
    }

    const { medicaoUuid, payload } = preparo;
    if (!medicaoUuid) {
      toastError("Erro ao salvar correções.");
      return;
    }

    const valoresCorrecao = payload.valores_medicao.filter(
      (valor) => valor.nome_campo !== "participantes",
    );

    if (!valoresCorrecao.length) {
      toastWarn("Não há valores para serem salvos");
      return;
    }

    setSalvando(true);

    try {
      const response = await escolaCorrigeMedicao(medicaoUuid, valoresCorrecao);

      if (response?.status !== HTTP_STATUS.OK) {
        toastError("Erro ao salvar correções.");
        return;
      }

      const mes = String(dados.mesAno.getMonth() + 1).padStart(2, "0");
      const ano = String(dados.mesAno.getFullYear());
      toastSuccess("Correções salvas com sucesso!");
      const solicitacaoDaUrl = ehMedicaoDividida(solicitacaoMedicao)
        ? `&solicitacao=${solicitacaoMedicao.uuid}`
        : "";
      navigate(
        `/${MEDICAO_INICIAL}/${DETALHAMENTO_DO_LANCAMENTO}?mes=${mes}&ano=${ano}${solicitacaoDaUrl}`,
      );
    } catch {
      toastError("Erro ao salvar correções.");
    } finally {
      setSalvando(false);
    }
  };

  const mostrarSucessoSalvamento = (response, form, exibirMensagemSucesso) => {
    if (![HTTP_STATUS.OK, HTTP_STATUS.CREATED].includes(response?.status)) {
      toastError("Erro ao salvar lançamentos.");
      return;
    }

    const valoresAtualizados = response.data.valores_medicao || [];
    setValoresSalvos(valoresAtualizados);
    setValoresObservacoes(
      valoresAtualizados.filter((item) => item.nome_campo === "observacoes"),
    );
    setUltimaAtualizacaoMedicao(
      valoresAtualizados[0]?.medicao_alterado_em || null,
    );
    form.restart({ ...form.getState().values });
    if (exibirMensagemSucesso) {
      toastSuccess("Lançamentos salvos com sucesso");
    }
  };

  const salvarLancamentos = async (
    form,
    {
      semana = semanaSelecionada,
      exibirMensagemSucesso = true,
      exibirAlertaSemValores = true,
    } = {},
  ) => {
    if (!dados || !form) {
      return;
    }

    if (ehFluxoCorrecao) {
      await salvarCorrecoes(form);
      return;
    }

    const preparo = prepararSalvamento(form, semana);
    if (!preparo) {
      return;
    }

    const { medicaoUuid, payload } = preparo;

    if (!payload.valores_medicao.length) {
      if (exibirAlertaSemValores) {
        toastWarn("Não há valores para serem salvos");
      }
      return;
    }

    setSalvando(true);

    try {
      const response = medicaoUuid
        ? await updateValoresPeriodosLancamentos(medicaoUuid, payload)
        : await setPeriodoLancamento(payload);

      mostrarSucessoSalvamento(response, form, exibirMensagemSucesso);
    } catch {
      toastError("Erro ao salvar lançamentos.");
    } finally {
      setSalvando(false);
    }
  };

  useEffect(() => {
    if (somenteLeitura || ehFluxoCorrecao) {
      return undefined;
    }

    const intervaloSalvamentoAutomatico = setInterval(() => {
      const form = formRef.current;

      if (
        !dados ||
        !form ||
        salvando ||
        showModalObservacao ||
        showModalVoltar ||
        Object.keys(formErrors).length > 0 ||
        !form.getState().dirty
      ) {
        return;
      }

      salvarLancamentos(form, {
        semana: semanaSelecionada,
        exibirMensagemSucesso: false,
        exibirAlertaSemValores: false,
      });
    }, 180000);

    return () => clearInterval(intervaloSalvamentoAutomatico);
  }, [
    dados,
    semanaSelecionada,
    formErrors,
    salvando,
    showModalObservacao,
    showModalVoltar,
    valoresSalvos,
    salvarLancamentos,
    somenteLeitura,
  ]);

  const renderizarValorForaDoMes = (nomeCampo, valor, coluna) => (
    <div className="field-values-input">
      <InputValueMedicao
        className="m-2"
        input={{
          name: `fora-do-mes-${nomeCampo}-${coluna.mes}-${coluna.dia}`,
          value: valor,
          onChange: () => {},
          onBlur: () => {},
        }}
        meta={{}}
        disabled
      />
    </div>
  );

  const onChangeSemana = (semana) => {
    if (somenteLeitura) {
      setSemanaSelecionada(semana);
      return;
    }

    if (Object.keys(formErrors).length > 0) {
      setShowModalErro(true);
      return;
    }

    if (ehFluxoCorrecao) {
      setSemanaSelecionada(semana);
      return;
    }

    const semanaAnterior = semanaSelecionada;
    setSemanaSelecionada(semana);
    salvarLancamentos(formRef.current, {
      semana: semanaAnterior,
      exibirMensagemSucesso: false,
      exibirAlertaSemValores: false,
    });
  };

  const diaSelecionadoParaCorrecao = (coluna) =>
    modoCorrecao &&
    diasParaCorrecao.some(
      (diaParaCorrecao) => String(diaParaCorrecao.dia) === String(coluna.dia),
    );

  const alternarDiaCorrecao = (coluna, isChecked) => {
    const uuids = valoresSalvos
      .filter((valor) => String(valor.dia) === String(coluna.dia))
      .map((valor) => valor.uuid);

    onChangeDiaCorrecao(
      {
        dia: coluna.dia,
        categoria_medicao_uuid: dados.categoriaUuid,
        uuids,
      },
      isChecked,
    );
  };

  const onClickBotaoVoltar = () => {
    if (formRef.current?.getState().dirty) {
      setShowModalVoltar(true);
      return;
    }

    navigate(-1);
  };

  if (loading) {
    return (
      <div className="card mt-3">
        <div className="card-body">
          <Spin spinning />
        </div>
      </div>
    );
  }

  if (!dados) {
    return (
      <div className="card mt-3">
        <div className="card-body">
          Não foi possível carregar os dados da Escola Aberta.
        </div>
      </div>
    );
  }

  const semanas = montarSemanas(dados.mesAno);
  const colunas = montarColunas(dados.mesAno, dados.cadastro);
  const ContainerFormulario = somenteLeitura ? "div" : "form";

  return (
    <Form
      initialValues={dados.valoresIniciais}
      onSubmit={() => {}}
      render={({ form, values }) => {
        formRef.current = form;
        const camposObrigatoriosVazios = correcaoPossuiCampoVazio(values);
        const possuiErros =
          Object.keys(formErrors).length > 0 || camposObrigatoriosVazios;

        return (
          <ContainerFormulario>
            {!somenteLeitura && (
              <div className="text-end botao-voltar-lancamento-medicao">
                <Botao
                  type={BUTTON_TYPE.BUTTON}
                  texto="Voltar"
                  style={BUTTON_STYLE.GREEN_OUTLINE}
                  icon={BUTTON_ICON.ARROW_LEFT}
                  onClick={onClickBotaoVoltar}
                />
              </div>
            )}
            <div className={somenteLeitura ? "" : "card mt-3"}>
              <div className={somenteLeitura ? "" : "card-body"}>
                {!somenteLeitura && (
                  <div className="row pb-2">
                    <div className="col-3 mes-lancamento">
                      <b className="pb-2 mb-2">Mês do Lançamento</b>
                      <Field
                        component={InputText}
                        dataTestId="input-mes-lancamento-escola-aberta"
                        name="mes_lancamento"
                        disabled
                      />
                    </div>
                    <div className="col-4">
                      <b className="pb-2">Período de Lançamento</b>
                      <Field
                        component={InputText}
                        dataTestId="input-periodo-lancamento-escola-aberta"
                        name="periodo_escolar"
                        disabled
                      />
                    </div>
                    <div className="col-5">
                      <div className="legenda-tooltips">
                        <div>
                          <b className="pb-2">Legenda das Informações:</b>
                        </div>
                        <div>
                          <i className="fas fa-info icone-legenda-error" />
                          <p>
                            Há erros no lançamento. Corrija para conseguir
                            salvar.
                          </p>
                        </div>
                        <div>
                          <i className="fas fa-info icone-legenda-warning" />
                          <p>
                            Há divergências no lançamento. Adicione uma
                            observação.
                          </p>
                        </div>
                        <div>
                          <i className="fas fa-info icone-legenda-success" />
                          <p>
                            Atenção! Verifique se está correto e prossiga os
                            apontamentos.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {ehFluxoCorrecao && justificativaCorrecao && (
                  <div className="row pt-4 pb-2 mt-legenda">
                    <div className="col">
                      <b className="pb-2 mb-2">
                        Correções solicitadas pela{" "}
                        {statusPeriodo === "MEDICAO_CORRECAO_SOLICITADA_CODAE"
                          ? "CODAE"
                          : "DRE"}
                        :
                      </b>
                      <Field
                        component={CKEditorField}
                        name="justificativa_periodo"
                        disabled
                      />
                    </div>
                  </div>
                )}

                {!somenteLeitura && (
                  <div className="row pb-2 pt-4 mt-legenda">
                    <div className="col semanas">
                      <b className="section-title">
                        Semanas do Período para Lançamento da Medição Inicial
                      </b>
                    </div>
                  </div>
                )}
                <div
                  className={`weeks-tabs mb-2 ${somenteLeitura ? "mt-3" : ""}`}
                >
                  <Tabs
                    activeKey={semanaSelecionada}
                    onChange={onChangeSemana}
                    type="card"
                    className={
                      semanaSelecionada === "1"
                        ? "default-color-first-semana"
                        : ""
                    }
                    items={semanas}
                  />
                </div>

                <b className="pb-2 section-title">{dados.categoriaNome}</b>
                <section className="tabela-tipos-alimentacao">
                  <article>
                    <div className="grid-table-tipos-alimentacao header-table">
                      <div />
                      {colunas.map((coluna) => {
                        const selecionado = diaSelecionadoParaCorrecao(coluna);

                        if (modoCorrecao && coluna.habilitado) {
                          return (
                            <div
                              className={`dias-semana-tabela ${
                                selecionado ? "dia-selecionado-correcao" : ""
                              }`}
                              key={`${coluna.mes}-${coluna.dia}`}
                            >
                              <span className="input-dias-semana-tabela">
                                <input
                                  type="checkbox"
                                  data-testid={`ckbox-escola-aberta-dia-${coluna.dia}`}
                                  checked={selecionado}
                                  onChange={(event) =>
                                    alternarDiaCorrecao(
                                      coluna,
                                      event.target.checked,
                                    )
                                  }
                                />
                              </span>
                              <div className="label-dias-semana-tabela">
                                {coluna.dia}
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={`${coluna.mes}-${coluna.dia}`}>
                            {coluna.dia}
                          </div>
                        );
                      })}
                    </div>
                    <div className="grid-table-tipos-alimentacao header-table">
                      <div />
                      {nomesDiasSemana.map((nomeDia) => (
                        <div key={nomeDia}>{nomeDia}.</div>
                      ))}
                    </div>

                    <div className="grid-table-tipos-alimentacao body-table-alimentacao">
                      <div className="nome-linha">
                        <b className="ps-2">Participantes</b>
                      </div>
                      {colunas.map((coluna) => (
                        <div
                          key={`participantes-${coluna.mes}-${coluna.dia}`}
                          className={`${
                            coluna.foraDoMes
                              ? "input-desabilitado"
                              : "input-habilitado"
                          }${
                            diaSelecionadoParaCorrecao(coluna)
                              ? " dia-selecionado-correcao"
                              : ""
                          }${
                            coluna.foraDoMes
                              ? " input-mes-anterior-posterior"
                              : ""
                          }`}
                        >
                          {coluna.foraDoMes ? (
                            renderizarValorForaDoMes(
                              "participantes",
                              coluna.foraDoMes,
                              coluna,
                            )
                          ) : (
                            <div className="field-values-input">
                              <Field
                                className="m-2"
                                component={InputValueMedicao}
                                name={`participantes__dia_${coluna.dia}__categoria_${dados.categoriaId}`}
                                disabled
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {dados.linhas.map((linha) => (
                      <div
                        key={linha.name}
                        className="grid-table-tipos-alimentacao body-table-alimentacao"
                      >
                        <div className="nome-linha">
                          <b className="ps-2">{linha.nome}</b>
                        </div>
                        {colunas.map((coluna) => (
                          <div
                            key={`${linha.name}-${coluna.mes}-${coluna.dia}`}
                            className={`${
                              coluna.foraDoMes
                                ? "input-desabilitado"
                                : "input-habilitado"
                            }${
                              diaSelecionadoParaCorrecao(coluna)
                                ? " dia-selecionado-correcao"
                                : ""
                            }${
                              coluna.foraDoMes
                                ? " input-mes-anterior-posterior"
                                : ""
                            }`}
                          >
                            {coluna.foraDoMes ? (
                              renderizarValorForaDoMes(
                                linha.name,
                                coluna.foraDoMes,
                                coluna,
                              )
                            ) : (
                              <div className="field-values-input">
                                <Field
                                  className="m-2"
                                  component={InputValueMedicao}
                                  name={`${linha.name}__dia_${coluna.dia}__categoria_${dados.categoriaId}`}
                                  disabled={
                                    somenteLeitura || !coluna.habilitado
                                  }
                                  apenasNumeros
                                  validate={criarValidadorLinha(
                                    linha.name,
                                    dados.cadastro.num_participantes,
                                    ehFluxoCorrecao && coluna.habilitado,
                                  )}
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ))}

                    <div className="grid-table-tipos-alimentacao body-table-alimentacao">
                      <div className="nome-linha">
                        <b className="ps-2">Observações</b>
                      </div>
                      {colunas.map((coluna) => {
                        const chave = `observacoes__dia_${coluna.dia}__categoria_${dados.categoriaId}`;
                        const texto = textoBotaoObservacao(values[chave]);

                        const exibirBotaoObservacao =
                          !coluna.foraDoMes &&
                          coluna.habilitado &&
                          (!somenteLeitura || texto === "Visualizar");

                        return (
                          <div
                            key={`observacoes-${coluna.mes}-${coluna.dia}`}
                            data-testid={`observacao-escola-aberta-${coluna.dia}`}
                            className={
                              coluna.foraDoMes
                                ? "input-desabilitado"
                                : "input-habilitado-observacoes"
                            }
                          >
                            {exibirBotaoObservacao && (
                              <Botao
                                texto={texto}
                                type={BUTTON_TYPE.BUTTON}
                                style={
                                  texto === "Visualizar"
                                    ? BUTTON_STYLE.GREEN
                                    : BUTTON_STYLE.GREEN_OUTLINE_WHITE
                                }
                                dataTestId={`botao-observacao-escola-aberta-${coluna.dia}`}
                                onClick={() => {
                                  setObservacaoSelecionada({
                                    dia: coluna.dia,
                                  });
                                  setShowModalObservacao(true);
                                }}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </article>
                </section>

                {!somenteLeitura && ultimaAtualizacaoMedicao && (
                  <p className="ultimo-salvamento mb-0">
                    Lançamento do período {NOME_GRUPO_ESCOLA_ABERTA} salvo em{" "}
                    {ultimaAtualizacaoMedicao}
                  </p>
                )}

                {!somenteLeitura && (
                  <Botao
                    className="float-end"
                    texto={
                      ehFluxoCorrecao
                        ? "Salvar Correções"
                        : "Salvar Lançamentos"
                    }
                    type={BUTTON_TYPE.BUTTON}
                    style={BUTTON_STYLE.GREEN}
                    disabled={salvando || possuiErros}
                    exibirTooltip={!salvando && possuiErros}
                    tooltipTitulo="Existem campos a serem corrigidos. Realize as correções para salvar."
                    classTooltip="icone-info-invalid"
                    onClick={() => {
                      if (ehFluxoCorrecao) {
                        setShowModalSalvarCorrecoes(true);
                        return;
                      }

                      salvarLancamentos(form);
                    }}
                  />
                )}
              </div>
            </div>

            <ModalObservacaoDiaria
              closeModal={() => setShowModalObservacao(false)}
              showModal={showModalObservacao}
              form={form}
              dia={observacaoSelecionada?.dia}
              categoria={dados.categoriaId}
              mesAnoConsiderado={dados.mesAno}
              values={formValues}
              rowName="observacoes"
              valoresPeriodosLancamentos={valoresSalvos}
              onSubmit={salvarObservacao}
              dadosIniciais={dados.valoresIniciais}
              setExibirTooltip={() => {}}
              errors={formErrors}
              valoresObservacoes={valoresObservacoes}
              location={location}
              setFormValuesAtualizados={setFormValues}
              setValoresObservacoes={setValoresObservacoes}
              alunosTabSelecionada={null}
              escolaEhEMEBS={false}
              somenteLeitura={somenteLeitura}
            />

            <ModalErro
              showModalErro={showModalErro}
              setShowModalErro={setShowModalErro}
            />

            <ModalSalvarCorrecoes
              closeModal={() => setShowModalSalvarCorrecoes(false)}
              showModal={showModalSalvarCorrecoes}
              periodoGrupo={NOME_GRUPO_ESCOLA_ABERTA}
              onSubmit={() => salvarLancamentos(form)}
            />

            <ModalVoltarPeriodoLancamento
              showModal={showModalVoltar}
              closeModal={() => setShowModalVoltar(false)}
              navigate={navigate}
            />
          </ContainerFormulario>
        );
      }}
    />
  );
};

export default PeriodoLancamentoEscolaAberta;
