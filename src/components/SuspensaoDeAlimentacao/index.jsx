import MultiSelect from "src/components/Shareable/FinalForm/MultiSelect";
import HTTP_STATUS from "http-status-codes";
import React, { Component } from "react";
import { connect } from "react-redux";
import { bindActionCreators } from "redux";

import CKEditorField from "src/components/Shareable/CKEditorField";
import { TextArea } from "src/components/Shareable/TextArea/TextArea";
import {
  maxValue,
  naoPodeSerZero,
  required,
} from "src/helpers/fieldValidators";
import {
  acionaComEnterOuEspaco,
  composeValidators,
  deepCopy,
  escolaEhCEMEI,
  fimDoCalendario,
  geradorUUID,
  getError,
  usuarioEhEscolaSemAlunosRegulares,
} from "src/helpers/utilities";
import { get, isEqual, set } from "lodash";
import { Form, Field } from "react-final-form";
import { loadFoodSuspension } from "src/reducers/suspensaoDeAlimentacaoReducer";
import { getQuantidadeAlunosCEMEIporPeriodoCEIEMEI } from "src/services/aluno.service";
import {
  createSuspensaoDeAlimentacao,
  deleteSuspensaoDeAlimentacao,
  enviarSuspensaoDeAlimentacao,
  getSuspensoesDeAlimentacaoSalvas,
  updateSuspensaoDeAlimentacao,
} from "src/services/suspensaoDeAlimentacao.service";
import { STATUS_DRE_A_VALIDAR } from "../../configs/constants";
import { getVinculosTipoAlimentacaoPorEscola } from "../../services/cadastroTipoAlimentacao.service";
import { getQuantidaDeAlunosPorPeriodoEEscola } from "../../services/escola.service";
import Botao from "../Shareable/Botao";
import {
  BUTTON_ICON,
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "../Shareable/Botao/constants";
import CardMatriculados from "../Shareable/CardMatriculados";
import { InputComData } from "../Shareable/DatePicker";
import { InputText } from "../Shareable/Input/InputText";
import { Select } from "../Shareable/Select";
import { toastError, toastSuccess } from "../Shareable/Toast/dialogs";
import { Rascunhos } from "./Rascunhos";
import "./style.scss";
import { validateSubmit } from "./validacao";
import { normalizarData } from "./helper";

const ENTER = 13;
const INITIAL_VALUES_VAZIO = {};

const validarErrosConflito = (values, errosConflito) => {
  const erros = {};
  Object.entries(errosConflito).forEach(([caminho, { mensagem, valor }]) => {
    if (isEqual(get(values, caminho), valor)) {
      set(erros, caminho, mensagem);
    }
  });
  return erros;
};

const comporValidadores = (validadores) => {
  if (!Array.isArray(validadores) || validadores.length === 0) {
    return undefined;
  }
  return composeValidators(...validadores);
};

class FoodSuspensionEditor extends Component {
  constructor(props) {
    super(props);
    this.state = {
      loading: true,
      suspensoesDeAlimentacaoList: [],
      alunosCEIouEMEI: [],
      status: "SEM STATUS",
      title: "Nova Solicitação",
      salvarAtualizarLbl: "Salvar Rascunho",
      vinculos: undefined,
      dias_razoes: [
        {
          id: geradorUUID(),
          data: null,
          motivo: null,
          outroMotivo: false,
        },
      ],
      acimaDoLimite: [],
      options: {
        MANHA: [],
        TARDE: [],
        NOITE: [],
        INTEGRAL: [],
        VESPERTINO: [],
        INTERMEDIARIO: [],
      },
    };
    this.OnEditButtonClicked = this.OnEditButtonClicked.bind(this);
    this.OnDeleteButtonClicked = this.OnDeleteButtonClicked.bind(this);
    this.addDay = this.addDay.bind(this);
    this.refresh = this.refresh.bind(this);
    this.titleRef = React.createRef();
    this.submitMeta = {};
  }

  handleFormSubmit = (values) => {
    const meta = this.submitMeta || {};
    this.submitMeta = {};
    return this.onSubmit({ ...values, ...meta });
  };

  sincronizarPeriodosNoForm = () => {
    const { periodos, formValues, change } = this.props;
    if (!Array.isArray(periodos)) return;
    periodos.forEach((period) => {
      const secao = `suspensoes_${period.nome}`;
      if (formValues?.[secao]?.periodo !== period.uuid) {
        change(`${secao}.periodo`, period.uuid);
      }
    });
  };

  handleField(field, value, id) {
    this.setState((prevState) => {
      const dias_razoes = [...prevState.dias_razoes];
      const acimaDoLimite = [...prevState.acimaDoLimite];
      const indice = dias_razoes.findIndex((dia) => dia.id === id);
      if (indice === -1) return {};

      dias_razoes[indice] = { ...dias_razoes[indice], [field]: value };

      if (field === `motivo_${id}`) {
        const indiceMotivo = this.props.motivos.findIndex(
          (motivo) => motivo.uuid === value,
        );
        dias_razoes[indice]["outroMotivo"] =
          this.props.motivos[indiceMotivo].nome.includes("Outro");
      }

      if (field === `outro_motivo_${id}`) {
        if (value.length > 500) {
          if (!acimaDoLimite.includes(id)) acimaDoLimite.push(id);
        } else {
          const index = acimaDoLimite.indexOf(id);
          if (index > -1) acimaDoLimite.splice(index, 1);
        }
      }

      return { dias_razoes, acimaDoLimite };
    });
  }

  addDay() {
    this.setState((prevState) => ({
      dias_razoes: prevState.dias_razoes.concat([
        {
          id: geradorUUID(),
          data: null,
          motivo: null,
          outroMotivo: false,
        },
      ]),
    }));
  }

  handleSelectedChanged = (selectedOptions, period) => {
    this.setState((prevState) => ({
      options: { ...prevState.options, [period.nome]: selectedOptions },
    }));
    this.props.change(
      `suspensoes_${period.nome}.tipo_de_refeicao`,
      selectedOptions,
    );
  };

  handleSelectedChangedAlunos = (selectedOptions, period) => {
    const { alunosCEIouEMEI } = this.state;
    alunosCEIouEMEI[period.nome] = selectedOptions;
    this.setState({ alunosCEIouEMEI });
    let periodos = this.props.periodos;
    let indice = periodos.findIndex((periodo) => periodo.nome === period.nome);
    let qnt_alunos = 0;
    selectedOptions.forEach((opt) => {
      qnt_alunos += periodos[indice].alunos.filter(
        (obj) => obj.value === opt,
      )[0].quantidade_alunos;
    });
    periodos[indice].validador = [
      naoPodeSerZero,
      maxValue(qnt_alunos),
      required,
    ];
  };

  OnDeleteButtonClicked(id_externo, uuid) {
    if (window.confirm("Deseja remover este rascunho?")) {
      deleteSuspensaoDeAlimentacao(uuid).then(
        (statusCode) => {
          if (statusCode === HTTP_STATUS.NO_CONTENT) {
            toastSuccess(`Rascunho # ${id_externo} excluído com sucesso`);
            this.refresh();
          } else {
            toastError("Houve um erro ao excluir o rascunho");
          }
        },
        function () {
          toastError("Houve um erro ao excluir o rascunho");
        },
      );
    }
  }

  resetForm() {
    this.props.reset("foodSuspension");
    this.props.setErrosConflito({});
    this.props.loadFoodSuspension(null);
    this.setState({
      status: "SEM STATUS",
      title: "Nova Solicitação",
      salvarAtualizarLbl: "Salvar Rascunho",
      dias_razoes: [
        {
          id: geradorUUID(),
          data: null,
          motivo: null,
        },
      ],
      options: {
        MANHA: [],
        TARDE: [],
        NOITE: [],
        INTEGRAL: [],
        VESPERTINO: [],
        INTERMEDIARIO: [],
      },
      observacao: null,
    });
    this.props.change("observacao", null);
  }

  diasRazoesFromSuspensoesAlimentacao(suspensoesAlimentacao) {
    let novoDiasRazoes = [];
    suspensoesAlimentacao.forEach(function (suspensaoAlimentacao) {
      const novoId = geradorUUID();
      let novoDia = {
        id: novoId,
        data: suspensaoAlimentacao.data,
        motivo: suspensaoAlimentacao.motivo.uuid,
        outroMotivo:
          suspensaoAlimentacao.outro_motivo !== null &&
          suspensaoAlimentacao.outro_motivo !== "",
        [`data_${novoId}`]: suspensaoAlimentacao.data,
        [`motivo_${novoId}`]: suspensaoAlimentacao.motivo.uuid,
      };
      if (suspensaoAlimentacao.outro_motivo) {
        novoDia[`outro_motivo_${novoId}`] = suspensaoAlimentacao.outro_motivo;
      }
      novoDiasRazoes.push(novoDia);
    });
    return novoDiasRazoes;
  }

  OnEditButtonClicked(param) {
    this.props.reset("foodSuspension");
    this.props.loadFoodSuspension(param.suspensaoDeAlimentacao);
    this.setState({
      status: param.suspensaoDeAlimentacao.status,
      title: `Suspensão de Alimentação # ${param.suspensaoDeAlimentacao.id_externo}`,
      salvarAtualizarLbl: "Atualizar",
      dias_razoes: this.diasRazoesFromSuspensoesAlimentacao(
        param.suspensaoDeAlimentacao.suspensoes_alimentacao,
      ),
      options: {
        MANHA:
          param.suspensaoDeAlimentacao.suspensoes_MANHA !== undefined
            ? param.suspensaoDeAlimentacao.suspensoes_MANHA.tipo_de_refeicao
            : [],
        TARDE:
          param.suspensaoDeAlimentacao.suspensoes_TARDE !== undefined
            ? param.suspensaoDeAlimentacao.suspensoes_TARDE.tipo_de_refeicao
            : [],
        NOITE:
          param.suspensaoDeAlimentacao.suspensoes_NOITE !== undefined
            ? param.suspensaoDeAlimentacao.suspensoes_NOITE.tipo_de_refeicao
            : [],
        INTEGRAL:
          param.suspensaoDeAlimentacao.suspensoes_INTEGRAL !== undefined
            ? param.suspensaoDeAlimentacao.suspensoes_INTEGRAL.tipo_de_refeicao
            : [],
        VESPERTINO:
          param.suspensaoDeAlimentacao.suspensoes_VESPERTINO !== undefined
            ? param.suspensaoDeAlimentacao.suspensoes_VESPERTINO
                .tipo_de_refeicao
            : [],
        INTERMEDIARIO:
          param.suspensaoDeAlimentacao.suspensoes_INTERMEDIARIO !== undefined
            ? param.suspensaoDeAlimentacao.suspensoes_INTERMEDIARIO
                .tipo_de_refeicao
            : [],
      },
      observacao: param.suspensaoDeAlimentacao.observacao,
    });
    window.scrollTo(0, this.titleRef.current.offsetTop - 90);
  }

  componentDidMount() {
    this.refresh();
    this.sincronizarPeriodosNoForm();
  }

  retornaPeriodosComCombos = (periodosResponse, periodosProps) => {
    periodosProps.forEach((periodoProps) => {
      periodosResponse.forEach((periodoResp) => {
        if (periodoProps.nome === periodoResp.periodo_escolar.nome) {
          periodoProps.validador = [];
          periodoProps.checked = false;
          periodoProps.tipos_alimentacao = periodoResp.tipos_alimentacao.map(
            (tipo_alimentacao) => {
              return {
                uuid: tipo_alimentacao.uuid,
                nome: tipo_alimentacao.nome,
              };
            },
          );
        }
      });
    });
  };

  vinculaQuantidadeAlunosPorPeriodo = (
    periodosEQuantidadeAlunos,
    periodoProps,
  ) => {
    periodoProps.forEach((periodo) => {
      periodosEQuantidadeAlunos.forEach((quantidade) => {
        if (periodo.nome === quantidade.periodo_escolar.nome) {
          periodo.quantidade_alunos = quantidade.quantidade_alunos;
        }
      });
    });
  };

  vinculaQuantidadeAlunosPorPeriodoCeiEmei = (
    periodosEQuantidadeAlunosCeiEmei,
    periodoProps,
  ) => {
    periodoProps.forEach((periodo) => {
      periodosEQuantidadeAlunosCeiEmei.forEach((quantidadeCeiEmei) => {
        if (periodo.nome === quantidadeCeiEmei.nome) {
          periodo.alunos = [];
          if (quantidadeCeiEmei.CEI > 0) {
            periodo.alunos.push({
              value: "CEI",
              label: "CEI",
              quantidade_alunos: quantidadeCeiEmei.CEI,
            });
          }
          if (quantidadeCeiEmei.EMEI > 0) {
            periodo.alunos.push({
              value: "EMEI",
              label: "EMEI",
              quantidade_alunos: quantidadeCeiEmei.EMEI,
            });
          }
        }
      });
    });
  };

  filtrarLancheEmergencial(tipos) {
    return tipos.filter((tipo) => tipo.nome !== "Lanche Emergencial");
  }

  periodosOptions(period) {
    const { alunosCEIouEMEI, vinculos } = this.state;
    let periodos = vinculos
      ? this.filtrarLancheEmergencial(
          vinculos.find((v) => v.periodo_escolar.nome === period.nome)
            .tipos_alimentacao,
        )
      : [];
    if (escolaEhCEMEI()) {
      periodos = period.tipos_alimentacao;
    }
    if (alunosCEIouEMEI[period.nome]) {
      if (alunosCEIouEMEI[period.nome].length === 2) {
        periodos = this.filtrarLancheEmergencial(
          vinculos
            .find(
              (v) =>
                v.tipo_unidade_escolar.iniciais.includes("CEI") &&
                v.periodo_escolar.nome === period.nome,
            )
            .tipos_alimentacao.concat(
              vinculos.find(
                (v) =>
                  v.tipo_unidade_escolar.iniciais.includes("EMEI") &&
                  v.periodo_escolar.nome === period.nome,
              ).tipos_alimentacao,
            ),
        );
      } else if (alunosCEIouEMEI[period.nome].includes("CEI")) {
        periodos = vinculos.find(
          (v) =>
            v.tipo_unidade_escolar.iniciais.includes("CEI") &&
            v.periodo_escolar.nome === period.nome,
        ).tipos_alimentacao;
      } else if (alunosCEIouEMEI[period.nome].includes("EMEI")) {
        periodos = this.filtrarLancheEmergencial(
          vinculos.find(
            (v) =>
              v.tipo_unidade_escolar.iniciais.includes("EMEI") &&
              v.periodo_escolar.nome === period.nome,
          ).tipos_alimentacao,
        );
      }
    }
    return periodos.map((p) => ({
      label: p.nome,
      value: p.uuid,
    }));
  }

  componentDidUpdate(prevProps) {
    const fields = [
      "suspensoes_MANHA",
      "suspensoes_TARDE",
      "suspensoes_NOITE",
      "suspensoes_INTEGRAL",
      "suspensoes_VESPERTINO",
      "suspensoes_INTERMEDIARIO",
    ];
    fields.forEach(
      function (field) {
        if (
          prevProps[field] &&
          prevProps[field].check &&
          this.props[field] &&
          !this.props[field].check
        ) {
          const value = field.split("suspensoes_")[1];
          this.setState((prevState) => ({
            options: { ...prevState.options, [value]: [] },
          }));
          escolaEhCEMEI() &&
            this.props.change(field + ".alunos_cei_ou_emei", "");
          this.props.change(field + ".tipo_de_refeicao", []);
          this.props.change(field + ".numero_de_alunos", "");
        }
      }.bind(this),
    );
    if (prevProps.periodos.length === 0 && this.props.periodos.length > 0) {
      const vinculo = this.props.meusDados.vinculo_atual.instituicao.uuid;
      const escola = this.props.meusDados.vinculo_atual.instituicao;
      getVinculosTipoAlimentacaoPorEscola(vinculo).then((response) => {
        this.setState({ vinculos: response.data.results });
        this.retornaPeriodosComCombos(
          response.data.results,
          this.props.periodos,
        );
      });
      getQuantidaDeAlunosPorPeriodoEEscola(escola.uuid).then((response) => {
        this.vinculaQuantidadeAlunosPorPeriodo(
          response.data.results,
          this.props.periodos,
        );
      });
      escolaEhCEMEI() &&
        getQuantidadeAlunosCEMEIporPeriodoCEIEMEI(escola.codigo_eol).then(
          (response) => {
            this.vinculaQuantidadeAlunosPorPeriodoCeiEmei(
              response.data,
              this.props.periodos,
            );
          },
        );
    }
    const { motivos, periodos, meusDados, proximos_dois_dias_uteis } =
      this.props;
    const { loading } = this.state;
    if (
      motivos?.length > 0 &&
      periodos?.length > 0 &&
      meusDados &&
      proximos_dois_dias_uteis &&
      loading
    ) {
      this.setState({
        loading: false,
      });
    }
    this.sincronizarPeriodosNoForm();
  }

  refresh() {
    getSuspensoesDeAlimentacaoSalvas().then(
      (res) => {
        this.setState({
          suspensoesDeAlimentacaoList: res.results,
        });
      },
      function () {
        toastError("Erro ao carregar as suspensões salvas");
      },
    );
    this.resetForm("foodSuspension");
  }

  enviaSuspensaoDeAlimentacao(uuid) {
    return enviarSuspensaoDeAlimentacao(uuid).then(
      (res) => {
        if (res.status === HTTP_STATUS.OK) {
          this.refresh();
          toastSuccess("Suspensão de alimentação enviada com sucesso");
        } else {
          toastError(
            `Erro ao enviar suspensão de alimentação: ${getError(res.data)}`,
          );
        }
      },
      function () {
        toastError("Houve um erro ao enviar a suspensão de alimentação");
      },
    );
  }

  onSubmit(values) {
    // Refatorar aqui.
    values.dias_razoes = deepCopy(this.state.dias_razoes);
    values.dias_razoes.forEach((value) => {
      const idx = values.dias_razoes.findIndex((v) => v.id === value.id);
      values.dias_razoes[idx]["data"] =
        values.dias_razoes[idx][`data_${value.id}`];
      values.dias_razoes[idx]["motivo"] =
        values.dias_razoes[idx][`motivo_${value.id}`];
      values.dias_razoes[idx]["outro_motivo"] =
        values.dias_razoes[idx][`outro_motivo_${value.id}`];
    });
    values.escola = this.props.meusDados.vinculo_atual.instituicao.uuid;
    const error = validateSubmit(values, this.props.meusDados);
    values.quantidades_por_periodo = values.suspensoes;
    values.suspensoes_alimentacao = values.dias_razoes;
    if (values.observacao === null) {
      values.observacao = "<p></p>\n";
    }
    const status = values.status;
    delete values.status;
    if (!error) {
      if (!values.uuid) {
        createSuspensaoDeAlimentacao(JSON.stringify(values)).then(
          async (res) => {
            if (res.status === HTTP_STATUS.CREATED) {
              this.refresh();
              if (status === STATUS_DRE_A_VALIDAR) {
                await this.enviaSuspensaoDeAlimentacao(res.data.uuid);
                this.refresh();
              } else {
                toastSuccess("Suspensão de Alimentação salva com sucesso");
              }
            } else {
              const data = res?.data ?? res;
              this.marcarCamposComConflito(data, values);
              const mensagem = Array.isArray(data?.message)
                ? data.message.join("\n")
                : data?.message;
              toastError(
                mensagem ||
                  getError(
                    data ??
                      "Houve um erro ao salvar a suspensão de alimentação",
                  ),
              );
            }
          },
          function () {
            toastError("Houve um erro ao salvar a suspensão de alimentação");
          },
        );
      } else {
        updateSuspensaoDeAlimentacao(values.uuid, JSON.stringify(values)).then(
          async (res) => {
            if (res.status === HTTP_STATUS.OK) {
              this.refresh();
              if (status === STATUS_DRE_A_VALIDAR) {
                await this.enviaSuspensaoDeAlimentacao(res.data.uuid);
                this.refresh();
              } else {
                toastSuccess("Suspensão de alimentação atualizada com sucesso");
              }
            } else {
              const data = res?.data ?? res;
              const mensagem = Array.isArray(data?.message)
                ? data.message.join("\n")
                : data?.message;
              toastError(
                mensagem ||
                  getError(
                    data ??
                      "Houve um erro ao atualizar a suspensão de alimentação",
                  ),
              );
            }
          },
          function () {
            toastError("Houve um erro ao atualizar a suspensão de alimentação");
          },
        );
      }
    } else {
      toastError(error);
    }
  }

  marcarCamposComConflito = (data, values) => {
    const conflitos = data?.conflitos;
    if (!Array.isArray(conflitos) || conflitos.length === 0) return;

    const MSG = "Conflito com outra solicitação";
    const erros = {};
    const camposTocados = [];

    conflitos.forEach((conflito) => {
      values.dias_razoes.forEach((dia) => {
        const campoData = `data_${dia.id}`;
        if (normalizarData(dia[campoData]) === conflito.data) {
          const caminho = `dias_razoes_${dia.id}.${campoData}`;
          erros[caminho] = { mensagem: MSG, valor: get(values, caminho) };
          camposTocados.push(caminho);
        }
      });

      const caminhoPeriodo = `suspensoes_${conflito.periodo}.tipo_de_refeicao`;
      erros[caminhoPeriodo] = {
        mensagem: MSG,
        valor: get(values, caminhoPeriodo),
      };
      camposTocados.push(caminhoPeriodo);
    });

    this.props.setErrosConflito(erros);
    camposTocados.forEach((campo) => this.props.form.blur(campo));
  };

  onCheckInput = (indice) => {
    let periodos = this.props.periodos;
    let maxValueToValidate = periodos[indice].quantidade_alunos;
    periodos[indice].checked = !periodos[indice].checked;

    if (escolaEhCEMEI()) {
      let qntAlunos = 0;
      periodos[indice].alunos.forEach((obj) => {
        qntAlunos += obj.quantidade_alunos;
      });
      maxValueToValidate = qntAlunos;
    }

    periodos[indice].validador = periodos[indice].checked
      ? [naoPodeSerZero, maxValue(maxValueToValidate), required]
      : [];
    this.props.change(
      `suspensoes_${periodos[indice].nome}.check`,
      periodos[indice].checked,
    );
  };

  onKeyPress(event) {
    if (event.which === ENTER) {
      event.preventDefault();
    }
  }

  removerDiaAdicional = (id) => {
    const { dias_razoes, acimaDoLimite } = this.state;

    if (!dias_razoes.find((dia) => dia.id === id) || dias_razoes[0].id === id)
      return;

    this.props.change(`dias_razoes_${id}.data_${id}`, undefined);
    this.props.change(`dias_razoes_${id}.motivo_${id}`, undefined);
    this.props.change(`dias_razoes_${id}.outro_motivo_${id}`, undefined);

    this.setState({
      dias_razoes: dias_razoes.filter((dia) => dia.id !== id),
      acimaDoLimite: acimaDoLimite.filter((itemId) => itemId !== id),
    });
  };

  render() {
    const {
      handleSubmit,
      meusDados,
      periodos,
      motivos,
      proximos_dois_dias_uteis,
      suspensoes_MANHA,
      suspensoes_TARDE,
      suspensoes_NOITE,
      suspensoes_INTEGRAL,
      suspensoes_VESPERTINO,
      suspensoes_INTERMEDIARIO,
    } = this.props;
    const {
      loading,
      title,
      options,
      suspensoesDeAlimentacaoList,
      dias_razoes,
      alunosCEIouEMEI,
    } = this.state;
    let checkMap = {
      MANHA: suspensoes_MANHA && suspensoes_MANHA.check,
      TARDE: suspensoes_TARDE && suspensoes_TARDE.check,
      NOITE: suspensoes_NOITE && suspensoes_NOITE.check,
      INTEGRAL: suspensoes_INTEGRAL && suspensoes_INTEGRAL.check,
      VESPERTINO: suspensoes_VESPERTINO && suspensoes_VESPERTINO.check,
      INTERMEDIARIO: suspensoes_INTERMEDIARIO && suspensoes_INTERMEDIARIO.check,
    };
    return (
      <div>
        {loading ? (
          <div>Carregando...</div>
        ) : (
          <form onSubmit={handleSubmit} onKeyPress={this.onKeyPress} noValidate>
            <Field component={"input"} type="hidden" name="uuid" />
            <CardMatriculados
              meusDados={meusDados}
              numeroAlunos={
                meusDados.vinculo_atual.instituicao.quantidade_alunos
              }
            />
            {suspensoesDeAlimentacaoList.length > 0 && (
              <div className="mt-3">
                <span ref={this.titleRef} className="page-title">
                  Rascunhos
                </span>
                <Rascunhos
                  suspensoesDeAlimentacaoList={suspensoesDeAlimentacaoList}
                  OnDeleteButtonClicked={this.OnDeleteButtonClicked}
                  resetForm={(event) => this.resetForm(event)}
                  OnEditButtonClicked={(params) =>
                    this.OnEditButtonClicked(params)
                  }
                />
              </div>
            )}
            <div className="mt-2 page-title">{title}</div>
            <div className="card solicitation mt-3">
              <div className="card-body">
                <div className="card-title fw-bold">Descrição da Suspensão</div>
                {dias_razoes.map((dia_motivo, key) => {
                  const secaoDia = `dias_razoes_${dia_motivo.id}`;
                  return (
                    <React.Fragment key={dia_motivo.id}>
                      <div className="form-row">
                        <div className="form-group col-sm-3">
                          <Field
                            name={`${secaoDia}.data_${dia_motivo.id}`}
                            validate={required}
                          >
                            {({ input, meta }) => (
                              <InputComData
                                input={{
                                  ...input,
                                  onChange: (value) => {
                                    input.onChange(value);
                                    this.handleField(
                                      `data_${dia_motivo.id}`,
                                      value,
                                      dia_motivo.id,
                                    );
                                  },
                                }}
                                meta={meta}
                                minDate={proximos_dois_dias_uteis}
                                maxDate={fimDoCalendario()}
                                label="Dia"
                                required
                                showMonthDropdown={true}
                                showYearDropdown={true}
                              />
                            )}
                          </Field>
                        </div>
                        <div className="form-group col-sm-6">
                          <Field
                            name={`${secaoDia}.motivo_${dia_motivo.id}`}
                            validate={required}
                          >
                            {({ input, meta }) => (
                              <Select
                                input={{
                                  ...input,
                                  onChange: (event) => {
                                    input.onChange(event);
                                    this.handleField(
                                      `motivo_${dia_motivo.id}`,
                                      event.target.value,
                                      dia_motivo.id,
                                    );
                                  },
                                }}
                                meta={meta}
                                label="Motivo"
                                options={motivos}
                                required
                              />
                            )}
                          </Field>
                        </div>
                        {key > 0 && (
                          <Botao
                            texto="Remover dia"
                            titulo="remover_dia"
                            icon={BUTTON_ICON.TRASH}
                            type={BUTTON_TYPE.BUTTON}
                            style={BUTTON_STYLE.BLUE_OUTLINE}
                            className="btn-remover btn-remover-dia"
                            onClick={() =>
                              this.removerDiaAdicional(dia_motivo.id)
                            }
                          />
                        )}
                      </div>
                      {dia_motivo.outroMotivo && (
                        <div className="form-row">
                          <div className="form-group col-sm-12">
                            <Field
                              name={`${secaoDia}.outro_motivo_${dia_motivo.id}`}
                              validate={required}
                            >
                              {({ input, meta }) => (
                                <TextArea
                                  input={{
                                    ...input,
                                    onChange: (event) => {
                                      input.onChange(event);
                                      this.handleField(
                                        `outro_motivo_${dia_motivo.id}`,
                                        event.target.value,
                                        dia_motivo.id,
                                      );
                                    },
                                  }}
                                  meta={meta}
                                  label="Qual o motivo?"
                                  required
                                  className="form-control"
                                />
                              )}
                            </Field>
                            {this.state.acimaDoLimite.includes(
                              dia_motivo.id,
                            ) && (
                              <div className="error-msg">
                                Limite máximo de 500 caracteres
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
                <Botao
                  texto="Adicionar dia"
                  titulo="Adicionar dia"
                  className="col-3"
                  onClick={() => this.addDay()}
                  style={BUTTON_STYLE.GREEN_OUTLINE}
                  type={BUTTON_TYPE.BUTTON}
                />
                <div className="row labels mt-3 mb-2">
                  <div className={`col-${escolaEhCEMEI() ? "3" : "4"}`}>
                    Período
                  </div>
                  {escolaEhCEMEI() && <div className="col-3">Alunos</div>}
                  <div className={`col-${escolaEhCEMEI() ? "3" : "4"}`}>
                    Tipo de Alimentação
                  </div>
                  <div className={`col-${escolaEhCEMEI() ? "3" : "4"}`}>
                    Nº de Alunos
                  </div>
                </div>
                {periodos.map((period, key) => {
                  const secaoPeriodo = `suspensoes_${period.nome}`;
                  const validadorComposto = comporValidadores(period.validador);
                  return (
                    <React.Fragment key={key}>
                      <div className="row">
                        <Field
                          component={"input"}
                          type="hidden"
                          name={`${secaoPeriodo}.value`}
                        />
                        <div className={`col-${escolaEhCEMEI() ? "3" : "4"}`}>
                          <div
                            className={`period-quantity number-${key} ps-5 pt-2 pb-2`}
                          >
                            <label htmlFor="check" className="checkbox-label">
                              <Field
                                component={"input"}
                                type="checkbox"
                                name={`${secaoPeriodo}.check`}
                              />
                              <span
                                role="checkbox"
                                tabIndex={0}
                                aria-checked={Boolean(period.checked)}
                                onClick={() => this.onCheckInput(key)}
                                onKeyDown={(e) =>
                                  acionaComEnterOuEspaco(e, () =>
                                    this.onCheckInput(key),
                                  )
                                }
                                className="checkbox-custom"
                              />{" "}
                              {period.nome}
                            </label>
                          </div>
                        </div>
                        {escolaEhCEMEI() && (
                          <div className="col-3">
                            <div
                              className={
                                checkMap[period.nome]
                                  ? "multiselect-wrapper-enabled"
                                  : "multiselect-wrapper-disabled"
                              }
                            >
                              <Field
                                name={`${secaoPeriodo}.alunos_cei_ou_emei`}
                                validate={validadorComposto}
                              >
                                {({ input, meta }) => (
                                  <MultiSelect
                                    input={{
                                      ...input,
                                      onChange: (values) => {
                                        input.onChange(values);
                                        this.handleSelectedChangedAlunos(
                                          values,
                                          period,
                                        );
                                      },
                                    }}
                                    meta={meta}
                                    options={period.alunos || []}
                                    disableSearch={true}
                                    overrideStrings={{
                                      selectSomeItems: "Selecione",
                                      allItemsAreSelected:
                                        period.alunos &&
                                        period.alunos.length === 1
                                          ? `${period.alunos[0].value}`
                                          : "Todos os Alunos selecionados",
                                      selectAll: "Todos",
                                    }}
                                    hasSelectAll={
                                      period.alunos &&
                                      period.alunos.length !== 1
                                    }
                                    nomeDoItemNoPlural="Alunos"
                                    required
                                  />
                                )}
                              </Field>
                            </div>
                          </div>
                        )}
                        <div className={`col-${escolaEhCEMEI() ? "3" : "4"}`}>
                          <div
                            className={
                              checkMap[period.nome]
                                ? "multiselect-wrapper-enabled"
                                : "multiselect-wrapper-disabled"
                            }
                          >
                            <Field
                              component={MultiSelect}
                              name={`${secaoPeriodo}.tipo_de_refeicao`}
                              selected={options[period.nome] || []}
                              options={this.periodosOptions(period)}
                              onSelectedChanged={(values) =>
                                this.handleSelectedChanged(values, period)
                              }
                              disableSearch={true}
                              overrideStrings={{
                                selectSomeItems: "Selecione",
                                allItemsAreSelected:
                                  "Todos os itens estão selecionados",
                                selectAll: "Todos",
                              }}
                              nomeDoItemNoPlural="Tipos"
                              required={checkMap[period.nome]}
                              validate={validadorComposto}
                              disabled={
                                escolaEhCEMEI() && !alunosCEIouEMEI[period.nome]
                              }
                            />
                          </div>
                        </div>
                        <div className={`col-${escolaEhCEMEI() ? "3" : "4"}`}>
                          <Field
                            component={InputText}
                            disabled={!checkMap[period.nome]}
                            type="number"
                            name={`${secaoPeriodo}.numero_de_alunos`}
                            min="0"
                            className="form-control"
                            required={checkMap[period.nome]}
                            validate={
                              !usuarioEhEscolaSemAlunosRegulares()
                                ? validadorComposto
                                : checkMap[period.nome]
                                  ? composeValidators(naoPodeSerZero, required)
                                  : undefined
                            }
                          />
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
                <hr className="w-100" />
                <div className="form-group pb-5">
                  <Field
                    component={CKEditorField}
                    label="Observações"
                    name="observacao"
                  />
                </div>
                <div className="form-group row float-end mt-4">
                  <div className="col-12">
                    <Botao
                      texto="Cancelar"
                      onClick={(event) => this.resetForm(event)}
                      style={BUTTON_STYLE.GREEN_OUTLINE}
                    />
                    <Botao
                      texto={this.state.salvarAtualizarLbl}
                      onClick={() => {
                        this.submitMeta = {};
                      }}
                      className="ms-3"
                      type={BUTTON_TYPE.SUBMIT}
                      style={BUTTON_STYLE.GREEN_OUTLINE}
                    />
                    <Botao
                      texto="Enviar"
                      type={BUTTON_TYPE.SUBMIT}
                      onClick={() => {
                        this.submitMeta = { status: STATUS_DRE_A_VALIDAR };
                      }}
                      style={BUTTON_STYLE.GREEN}
                      className="ms-3"
                    />
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    );
  }
}

const FoodSuspensionEditorForm = (props) => {
  const editorRef = React.useRef(null);
  const [errosConflito, setErrosConflito] = React.useState({});
  return (
    <Form
      initialValues={props.initialValues || INITIAL_VALUES_VAZIO}
      validate={(values) => validarErrosConflito(values, errosConflito)}
      onSubmit={(values) => editorRef.current?.handleFormSubmit(values)}
      render={({ handleSubmit, form, values }) => (
        <FoodSuspensionEditor
          ref={editorRef}
          {...props}
          form={form}
          change={form.change}
          reset={() => form.reset()}
          handleSubmit={handleSubmit}
          setErrosConflito={setErrosConflito}
          formValues={values}
          observacao={values.observacao}
          suspensoes_MANHA={values.suspensoes_MANHA}
          suspensoes_TARDE={values.suspensoes_TARDE}
          suspensoes_NOITE={values.suspensoes_NOITE}
          suspensoes_INTEGRAL={values.suspensoes_INTEGRAL}
          suspensoes_VESPERTINO={values.suspensoes_VESPERTINO}
          suspensoes_INTERMEDIARIO={values.suspensoes_INTERMEDIARIO}
        />
      )}
    />
  );
};

const mapStateToProps = (state) => {
  return {
    initialValues: state.suspensaoDeAlimentacao.data,
  };
};

const mapDispatchToProps = (dispatch) =>
  bindActionCreators(
    {
      loadFoodSuspension,
    },
    dispatch,
  );

export default connect(
  mapStateToProps,
  mapDispatchToProps,
)(FoodSuspensionEditorForm);
