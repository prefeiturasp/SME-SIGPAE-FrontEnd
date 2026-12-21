import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import CardMatriculados from "src/components/Shareable/CardMatriculados";
import CKEditorField from "src/components/Shareable/CKEditorField";
import { InputComData } from "src/components/Shareable/DatePicker";
import ModalDataPrioritaria from "src/components/Shareable/ModalDataPrioritaria";
import Select from "src/components/Shareable/Select";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { STATUS_DRE_A_VALIDAR } from "src/configs/constants";
import arrayMutators from "final-form-arrays";
import { required } from "src/helpers/fieldValidators";
import {
  agregarDefault,
  checaSeDataEstaEntre2e5DiasUteis,
  deepCopy,
  fimDoCalendario,
  getDataObj,
  getError,
} from "src/helpers/utilities";
import HTTP_STATUS from "http-status-codes";
import moment from "moment";
import { useEffect, useMemo, useState } from "react";
import { Field, Form } from "react-final-form";
import {
  createAlteracaoCardapioCEMEI,
  deleteAlteracaoAlimentacaoCEMEI,
  getAlteracaoCEMEIRascunhos,
  iniciaFluxoAlteracaoAlimentacaoCEMEI,
  updateAlteracaoCardapioCEMEI,
} from "src/services/alteracaoDeCardapio/escola.service";
import {
  formataValues,
  obterTipoAlimentacaoSelecionado,
} from "../AlteracaoDeCardapio/Escola/helper";
import { ModalLancheEmergencial } from "./componentes/ModalLancheEmergencial";
import { Rascunhos } from "./componentes/Rascunhos";
import { TabelaFaixasCEMEI } from "./componentes/TabelaFaixasCEMEI";
import { formatarPayload, validarSubmit } from "./helpers";
import "./style.scss";

export const AlteracaoDeCardapioCEMEI = ({ ...props }) => {
  const {
    meusDados,
    motivos,
    periodos,
    vinculos,
    proximosDoisDiasUteis,
    proximosCincoDiasUteis,
  } = props;

  useEffect(() => {
    getRascunhos();
  }, []);

  const [uuid, setUuid] = useState(null);
  const [rascunhos, setRascunhos] = useState(null);
  const [erroRascunhos, setErroRascunhos] = useState(false);
  const [desabilitarAlterarDia, setDesabilitarAlterarDia] = useState(false);
  const [desabilitarDeAte, setDesabilitarDeAte] = useState(false);
  const [maximo5DiasUteis, setMaximo5DiasUteis] = useState(false);
  const [showModalLancheEmergencial, setShowModalLancheEmergencial] =
    useState(false);
  const [showModalDataPrioritaria, setShowModalDataPrioritaria] =
    useState(false);
  const [alimentosCEI, setAlimentosCEI] = useState(
    vinculos.filter(
      (vinculo) => vinculo.tipo_unidade_escolar.iniciais === "CEI DIRET",
    ),
  );
  const [substitutosCEI, setSubstitutosCEI] = useState(
    vinculos.filter(
      (vinculo) => vinculo.tipo_unidade_escolar.iniciais === "CEI DIRET",
    ),
  );
  const [alimentosEMEI, setAlimentosEMEI] = useState(
    vinculos.filter(
      (vinculo) => vinculo.tipo_unidade_escolar.iniciais === "EMEI",
    ),
  );
  const [substitutosEMEI, setSubstitutosEMEI] = useState(
    vinculos.filter(
      (vinculo) => vinculo.tipo_unidade_escolar.iniciais === "EMEI",
    ),
  );

  const iniciarPedido = async (uuid, form) => {
    const response = await iniciaFluxoAlteracaoAlimentacaoCEMEI(uuid);
    if (response.status === HTTP_STATUS.OK) {
      toastSuccess("Alteração de Alimentação enviada com sucesso!");
      refresh(form);
    } else {
      toastError(getError(response.data));
    }
  };

  const onDataChanged = (value) => {
    if (
      value &&
      checaSeDataEstaEntre2e5DiasUteis(
        value,
        proximosDoisDiasUteis,
        proximosCincoDiasUteis,
      )
    ) {
      setShowModalDataPrioritaria(true);
    }
  };

  const salvarSolicitacao = async (dados) => {
    if (uuid) {
      const resposta = await updateAlteracaoCardapioCEMEI(uuid, dados);

      return {
        resposta,
        statusEsperado: HTTP_STATUS.OK,
        mensagem: "Rascunho atualizado com sucesso",
      };
    }

    const resposta = await createAlteracaoCardapioCEMEI(dados);

    return {
      resposta,
      statusEsperado: HTTP_STATUS.CREATED,
      mensagem: "Solicitação Rascunho criada com sucesso!",
    };
  };

  const onSubmit = async (values, form) => {
    const dados = deepCopy(values);
    const erro = validarSubmit(dados);

    if (erro) {
      toastError(erro);
      return;
    }

    const dadosFormatados = formataValues(
      formatarPayload(dados, meusDados, vinculos),
    );
    const { resposta, statusEsperado, mensagem } =
      await salvarSolicitacao(dadosFormatados);

    if (resposta.status !== statusEsperado) {
      toastError(getError(resposta.data));
      return;
    }

    if (values.status === STATUS_DRE_A_VALIDAR) {
      iniciarPedido(uuid || resposta.data.uuid, form);
    } else {
      toastSuccess(mensagem);
    }

    refresh(form);
  };

  const modificarOpcoesAlimentos = async (motivo) => {
    let _alimentosCEI = vinculos.filter(
      (v) => v.tipo_unidade_escolar.iniciais === "CEI DIRET",
    );
    let _substitutosCEI = vinculos.filter(
      (v) => v.tipo_unidade_escolar.iniciais === "CEI DIRET",
    );
    let _alimentosEMEI = vinculos.filter(
      (v) => v.tipo_unidade_escolar.iniciais === "EMEI",
    );
    let _substitutosEMEI = vinculos.filter(
      (v) => v.tipo_unidade_escolar.iniciais === "EMEI",
    );

    if (motivo) {
      switch (motivo.nome) {
        case "RPL - Refeição por Lanche":
          _alimentosCEI = _alimentosCEI.map((v) => {
            const taCEI = v.tipos_alimentacao.filter((ta) =>
              ["Refeição da tarde", "Almoço"].includes(ta.nome),
            );
            return {
              ...v,
              tipos_alimentacao: taCEI,
            };
          });
          _substitutosCEI = _substitutosCEI.map((v) => {
            const subCEI = v.tipos_alimentacao.filter((ta) =>
              ["Lanche"].includes(ta.nome),
            );
            return {
              ...v,
              tipos_alimentacao: subCEI,
            };
          });
          _alimentosEMEI = _alimentosEMEI.map((v) => {
            const taEMEI = v.tipos_alimentacao.filter((ta) =>
              ["Refeição", "Sobremesa"].includes(ta.nome),
            );
            return {
              ...v,
              tipos_alimentacao: taEMEI,
            };
          });
          _substitutosEMEI = _substitutosEMEI.map((v) => {
            const subEMEI = v.tipos_alimentacao.filter((ta) =>
              ["Lanche"].includes(ta.nome),
            );
            return {
              ...v,
              tipos_alimentacao: subEMEI,
            };
          });
          break;

        case "LPR - Lanche por Refeição":
          _alimentosCEI = _alimentosCEI.map((v) => {
            const taCEI = v.tipos_alimentacao.filter((ta) =>
              ["Lanche"].includes(ta.nome),
            );
            return {
              ...v,
              tipos_alimentacao: taCEI,
            };
          });
          _substitutosCEI = _substitutosCEI.map((v) => {
            const subCEI = v.tipos_alimentacao.filter((ta) =>
              ["Refeição da tarde", "Almoço"].includes(ta.nome),
            );
            return {
              ...v,
              tipos_alimentacao: subCEI,
            };
          });
          _alimentosEMEI = _alimentosEMEI.map((v) => {
            const taEMEI = v.tipos_alimentacao.filter((ta) =>
              ["Lanche"].includes(ta.nome),
            );
            return {
              ...v,
              tipos_alimentacao: taEMEI,
            };
          });
          _substitutosEMEI = _substitutosEMEI.map((v) => {
            const subEMEI = v.tipos_alimentacao.filter((ta) =>
              ["Refeição", "Sobremesa"].includes(ta.nome),
            );
            return {
              ...v,
              tipos_alimentacao: subEMEI,
            };
          });
          break;

        case "Lanche Emergencial":
          _alimentosEMEI = _alimentosEMEI.map((v) => {
            const taEMEI = v.tipos_alimentacao.filter(
              (ta) => !["Lanche Emergencial"].includes(ta.nome),
            );
            return {
              ...v,
              tipos_alimentacao: taEMEI,
            };
          });
          _substitutosEMEI = _substitutosEMEI.map((v) => {
            const subEMEI = v.tipos_alimentacao.filter((ta) =>
              ["Lanche Emergencial"].includes(ta.nome),
            );
            return {
              ...v,
              tipos_alimentacao: subEMEI,
            };
          });
          break;
      }
    }
    setAlimentosCEI(_alimentosCEI);
    setAlimentosEMEI(_alimentosEMEI);
    setSubstitutosCEI(_substitutosCEI);
    setSubstitutosEMEI(_substitutosEMEI);
  };

  const montarFaixasEtariasCEI = (subsCEI, periodo, faixasEtarias) => {
    periodo.CEI.forEach((faixa, faixaIndice) => {
      faixasEtarias[faixaIndice] = {};
      const faixaRascunho = subsCEI.faixas_etarias.find(
        (f) => f.faixa_etaria.__str__ === faixa.faixa,
      );
      if (faixaRascunho) {
        faixasEtarias[faixaIndice] = {
          faixa_uuid: faixaRascunho.faixa_etaria.uuid,
          quantidade_alunos: faixaRascunho.quantidade,
        };
      }
    });
  };

  const buildSubstituicoes = async (periodos_, alteracao_) => {
    let substituicoes = [];
    const ehLancheEmergencial =
      alteracao_.motivo?.nome === "Lanche Emergencial";
    periodos_.forEach((periodo, periodoIndice) => {
      const subsCEI = alteracao_.substituicoes_cemei_cei_periodo_escolar.find(
        (sub) => sub.periodo_escolar.nome === periodo.nome,
      );
      const subsEMEI = alteracao_.substituicoes_cemei_emei_periodo_escolar.find(
        (sub) => sub.periodo_escolar.nome === periodo.nome,
      );
      substituicoes[periodoIndice] = { checked: false };
      if (subsCEI) {
        substituicoes[periodoIndice] = { checked: true };
        substituicoes[periodoIndice]["periodo_uuid"] =
          subsCEI.periodo_escolar.uuid;
        substituicoes[periodoIndice]["cei"] = {
          tipos_alimentacao_de: ehLancheEmergencial
            ? subsCEI.tipos_alimentacao_de.map((ta) => ta.uuid)
            : obterTipoAlimentacaoSelecionado(
                subsCEI.tipos_alimentacao_de,
                subsCEI.tipos_alimentacao_de,
              ),
          tipos_alimentacao_para: obterTipoAlimentacaoSelecionado(
            subsCEI.tipos_alimentacao_para,
            subsCEI.tipos_alimentacao_para,
          ),
          faixas_etarias: [],
        };
        montarFaixasEtariasCEI(
          subsCEI,
          periodo,
          substituicoes[periodoIndice]["cei"]["faixas_etarias"],
        );
      }
      if (subsEMEI) {
        substituicoes[periodoIndice]["checked"] = true;
        substituicoes[periodoIndice]["periodo_uuid"] =
          subsEMEI.periodo_escolar.uuid;
        substituicoes[periodoIndice]["emei"] = {};
        substituicoes[periodoIndice]["emei"]["tipos_alimentacao_de"] =
          ehLancheEmergencial
            ? subsEMEI.tipos_alimentacao_de.map((ta) => ta.uuid)
            : obterTipoAlimentacaoSelecionado(
                subsEMEI.tipos_alimentacao_de,
                subsEMEI.tipos_alimentacao_de,
              );
        substituicoes[periodoIndice]["emei"]["tipos_alimentacao_para"] =
          obterTipoAlimentacaoSelecionado(
            subsEMEI.tipos_alimentacao_para,
            subsEMEI.tipos_alimentacao_para,
          );
        substituicoes[periodoIndice]["emei"]["quantidade_alunos"] =
          subsEMEI.qtd_alunos;
      }
    });
    return substituicoes;
  };

  const refresh = (form) => {
    getRascunhos();
    resetForm(form);
  };

  const getRascunhos = async () => {
    const response = await getAlteracaoCEMEIRascunhos();
    if (response.status === HTTP_STATUS.OK) {
      setRascunhos(response.data.results);
    } else {
      setErroRascunhos(true);
    }
  };

  const removerRascunho = async (id_externo, uuid, form) => {
    if (window.confirm("Deseja remover este rascunho?")) {
      const response = await deleteAlteracaoAlimentacaoCEMEI(uuid);
      if (response.status === HTTP_STATUS.NO_CONTENT) {
        toastSuccess(`Rascunho # ${id_externo} excluído com sucesso`);
        refresh(form);
      } else {
        toastError(
          `Houve um erro ao excluir o rascunho: ${getError(response.data)}`,
        );
      }
    }
  };

  const carregarRascunhoNormal = async (form, alteracao_) => {
    const periodos_ = deepCopy(periodos);
    form.change("uuid", alteracao_.uuid);
    form.change("escola", alteracao_.escola.uuid);
    form.change("motivo", alteracao_.motivo.uuid);
    form.change("criado_por", alteracao_.criado_por);
    form.change("alterar_dia", alteracao_.alterar_dia);
    form.change("data_inicial", alteracao_.data_inicial);
    form.change("data_final", alteracao_.data_final);
    form.change("alunos_cei_e_ou_emei", alteracao_.alunos_cei_e_ou_emei);
    let substituicoes = await buildSubstituicoes(periodos_, alteracao_);
    form.change("substituicoes", substituicoes);
    form.change("observacao", alteracao_.observacao);
  };

  const carregarRascunho = async (form, alteracao) => {
    const alteracao_ = deepCopy(alteracao);
    await carregarRascunhoNormal(form, alteracao_);
    form.change("id_externo", alteracao.id_externo);
    setUuid(alteracao.uuid);
  };

  const resetForm = async (form) => {
    form.change("uuid", undefined);
    form.change("criado_por", meusDados.uuid);
    form.change("escola", meusDados.vinculo_atual.instituicao.uuid);
    form.change("alunos_cei_e_ou_emei", undefined);
    form.change("motivo", undefined);
    form.change("alterar_dia", undefined);
    form.change("data_inicial", undefined);
    form.change("data_final", undefined);
    form.change("substituicoes", []);
    form.change("observacao", undefined);
    setUuid(null);
  };

  const limparCampos = async (motivo, form) => {
    await form.change("alterar_dia", undefined);
    await form.change("data_inicial", undefined);
    await form.change("data_final", undefined);
    if (motivo) {
      switch (motivo.nome) {
        case "RPL - Refeição por Lanche":
        case "LPR - Lanche por Refeição":
          setDesabilitarDeAte(true);
          setDesabilitarAlterarDia(false);
          break;
        case "Lanche Emergencial":
          setDesabilitarDeAte(false);
          setDesabilitarAlterarDia(false);
          setMaximo5DiasUteis(true);
          break;
      }
    }
    form.change("substituicoes", []);
    form.change("observacao", undefined);
  };

  const checarLancheCampoTipoAlteracao = async (values, motivo) => {
    values.alunos_cei_e_ou_emei &&
      values.alunos_cei_e_ou_emei !== "EMEI" &&
      motivo &&
      motivo.nome === "Lanche Emergencial" &&
      setShowModalLancheEmergencial(true);
  };

  const checarLancheCampoAlunos = async (values, value) => {
    value &&
      value !== "EMEI" &&
      values.motivo &&
      motivos.find((m) => m.uuid === values.motivo).nome ===
        "Lanche Emergencial" &&
      setShowModalLancheEmergencial(true);
  };

  const criadoPor = meusDados.uuid;
  const escolaUuid = meusDados.vinculo_atual.instituicao.uuid;
  const initialValues = useMemo(
    () => ({
      criado_por: criadoPor,
      escola: escolaUuid,
      substituicoes: [],
    }),
    [criadoPor, escolaUuid],
  );

  return (
    <div>
      <div className="mt-3">
        <CardMatriculados
          meusDados={meusDados}
          numeroAlunos={
            meusDados.vinculo_atual.instituicao.quantidade_alunos || 0
          }
        />
      </div>
      {erroRascunhos && (
        <div className="card mt-3 mb-3">
          Erro ao carregar rascunhos de Inclusão de Alimentação.
        </div>
      )}
      <Form
        keepDirtyOnReinitialize
        mutators={{
          ...arrayMutators,
        }}
        initialValues={initialValues}
        onSubmit={onSubmit}
      >
        {({ handleSubmit, submitting, form, values }) => (
          <form onSubmit={handleSubmit}>
            <Field component="input" type="hidden" name="uuid" />
            <Field component="input" type="hidden" name="id_externo" />
            <Field component="input" type="hidden" name="escola" />
            {rascunhos && rascunhos.length > 0 && (
              <div className="mt-3">
                <span className="page-title">Rascunhos</span>
                <Rascunhos
                  rascunhosAlteracaoCardapio={rascunhos}
                  removerRascunho={removerRascunho}
                  carregarRascunho={carregarRascunho}
                  form={form}
                />
              </div>
            )}
            <div className="mt-2 page-title">
              {form.getState().values.uuid
                ? `Solicitação # ${values.id_externo}`
                : "Nova Solicitação"}
            </div>
            <div className="card solicitation mt-2">
              <div className="card-body">
                <div className="card-title fw-bold">Descrição da Alteração</div>
                <div className="row">
                  <div className="col-4">
                    <Field
                      component={Select}
                      label="Alunos"
                      name="alunos_cei_e_ou_emei"
                      dataTestId="div-select-alunos-cei-e-ou-emei"
                      options={[
                        { uuid: "", nome: "Selecione" },
                        { uuid: "TODOS", nome: "Todos" },
                        { uuid: "CEI", nome: "CEI" },
                        { uuid: "EMEI", nome: "EMEI" },
                      ]}
                      validate={required}
                      required
                      onChangeEffect={async (e) => {
                        const value = e.target.value;
                        const values_ = form.getState().values;
                        checarLancheCampoAlunos(values_, value);
                      }}
                    />
                  </div>
                  <div className="col-8">
                    <Field
                      component={Select}
                      name="motivo"
                      dataTestId="div-select-motivo"
                      label="Tipo de Alteração"
                      options={agregarDefault(motivos)}
                      naoDesabilitarPrimeiraOpcao
                      validate={required}
                      required
                      onChangeEffect={async (e) => {
                        const value = e.target.value;
                        let motivo = motivos.find((m) => m.uuid === value);
                        modificarOpcoesAlimentos(motivo);
                        limparCampos(motivo, form);
                        const values_ = form.getState().values;
                        checarLancheCampoTipoAlteracao(values_, motivo);
                      }}
                    />
                  </div>
                </div>
                <div className="row">
                  <div className="col-5">
                    <Field
                      component={InputComData}
                      name="alterar_dia"
                      dataTestId="div-input-alterar-dia"
                      minDate={
                        values.motivo &&
                        motivos.find((m) => m.uuid === values.motivo)?.nome ===
                          "Lanche Emergencial"
                          ? moment().toDate()
                          : proximosDoisDiasUteis
                      }
                      maxDate={fimDoCalendario()}
                      label="Alterar dia"
                      disabled={values.data_inicial || desabilitarAlterarDia}
                      required={!values.data_inicial}
                      validate={!values.data_inicial && required}
                      usarDirty={true}
                      inputOnChange={(value) => {
                        if (value) {
                          onDataChanged(value);
                        }
                      }}
                      showMonthDropdown={true}
                      showYearDropdown={true}
                    />
                  </div>
                  <div className="col-1 text-center date-options">
                    <span>ou</span>
                  </div>
                  <div className="col-3">
                    <Field
                      component={InputComData}
                      name="data_inicial"
                      dataTestId="div-input-data-inicial"
                      label="De"
                      disabled={values.alterar_dia || desabilitarDeAte}
                      minDate={
                        maximo5DiasUteis
                          ? moment().toDate()
                          : proximosDoisDiasUteis
                      }
                      maxDate={fimDoCalendario()}
                      inputOnChange={(value) => {
                        if (value) {
                          onDataChanged(value);
                        }
                      }}
                      showMonthDropdown={true}
                      showYearDropdown={true}
                    />
                  </div>
                  <div className="col-3">
                    <Field
                      component={InputComData}
                      name="data_final"
                      dataTestId="div-input-data-final"
                      label="Até"
                      disabled={
                        values.data_inicial === undefined ||
                        values.data_inicial === null ||
                        values.alterar_dia ||
                        desabilitarDeAte
                      }
                      minDate={
                        values.data_inicial && getDataObj(values.data_inicial)
                      }
                      maxDate={fimDoCalendario()}
                      inputOnChange={(value) => {
                        if (value) {
                          onDataChanged(value);
                        }
                      }}
                      validate={values.data_inicial && required}
                      required={values.data_inicial}
                      showMonthDropdown={true}
                      showYearDropdown={true}
                    />
                  </div>
                </div>
                {periodos.map((periodo, periodoIndice) => {
                  return (
                    <TabelaFaixasCEMEI
                      key={periodoIndice}
                      values={values}
                      form={form}
                      periodo={periodo}
                      periodoIndice={periodoIndice}
                      vinculos={vinculos}
                      alimentosCEI={alimentosCEI}
                      alimentosEMEI={alimentosEMEI}
                      substitutosCEI={substitutosCEI}
                      substitutosEMEI={substitutosEMEI}
                      ehLancheEmergencial={
                        motivos.find((motivo) => motivo.uuid === values.motivo)
                          ?.nome === "Lanche Emergencial"
                      }
                    />
                  );
                })}
                <div className="row mt-4">
                  <div className="col-12">
                    <Field
                      component={CKEditorField}
                      label="Motivo/Justificativa"
                      name="observacao"
                    />
                  </div>
                </div>
                <div className="row float-end mt-4">
                  <div className="col-12">
                    <Botao
                      texto="Cancelar"
                      onClick={() => {
                        resetForm(form);
                      }}
                      style={BUTTON_STYLE.GREEN_OUTLINE}
                    />
                    <Botao
                      texto={uuid ? "Atualizar rascunho" : "Salvar rascunho"}
                      className="ms-3"
                      disabled={submitting}
                      type={BUTTON_TYPE.SUBMIT}
                      style={BUTTON_STYLE.GREEN_OUTLINE}
                    />
                    <Botao
                      texto="Enviar"
                      type={BUTTON_TYPE.BUTTON}
                      disabled={submitting}
                      onClick={() => {
                        values["status"] = STATUS_DRE_A_VALIDAR;
                        handleSubmit();
                      }}
                      style={BUTTON_STYLE.GREEN}
                      className="ms-3"
                    />
                  </div>
                </div>
              </div>
            </div>
            <ModalLancheEmergencial
              closeModal={() => setShowModalLancheEmergencial(false)}
              showModal={showModalLancheEmergencial}
              form={form}
              resetForm={() => resetForm(form)}
            />
            <ModalDataPrioritaria
              showModal={showModalDataPrioritaria}
              closeModal={() => setShowModalDataPrioritaria(false)}
            />
          </form>
        )}
      </Form>
    </div>
  );
};

export default AlteracaoDeCardapioCEMEI;
