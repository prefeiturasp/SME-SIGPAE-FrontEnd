import HTTP_STATUS from "http-status-codes";
import { useEffect, useState } from "react";
import { Field } from "react-final-form";
import { FieldArray } from "react-final-form-arrays";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_ICON,
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import CKEditorField from "src/components/Shareable/CKEditorField";
import { InputComData } from "src/components/Shareable/DatePicker";
import InputText from "src/components/Shareable/Input/InputText";
import Select from "src/components/Shareable/Select";
import { toastError } from "src/components/Shareable/Toast/dialogs";
import Weekly from "src/components/Shareable/Weekly/Weekly";
import { WEEK } from "src/configs/constants";
import {
  maxLength,
  maxValue,
  naoPodeSerZero,
  numericInteger,
  required,
} from "src/helpers/fieldValidators";
import {
  agregarDefault,
  composeValidators,
  deepCopy,
  deepEqual,
  fimDoCalendario,
  getDataObj,
  usuarioEhEscolaSemAlunosRegulares,
} from "src/helpers/utilities";
import { getTiposDeAlimentacao } from "src/services/cadastroTipoAlimentacao.service";
import "./style.scss";

const REFEICAO_E_SOBREMESA = "Refeição e Sobremesa";

/**
 * @typedef {Object} DatasInclusaoContinuaProps
 * @property {Object} values
 * @property {Array<{data_inicial?: string}>} [values.inclusoes]
 * @property {Date} proximosDoisDiasUteis
 * @property {(value: string | null) => void} onDataChanged
 * @property {string} name
 * @property {number} index
 */

/**
 * @param {DatasInclusaoContinuaProps} props
 */
export const DatasInclusaoContinua = (props) => {
  const { values, proximosDoisDiasUteis, onDataChanged, name, index } = props;
  return (
    values.inclusoes &&
    index !== undefined && (
      <div className="col-6">
        <div className="row">
          <div className="col-6">
            <Field
              component={InputComData}
              name={`${name}.data_inicial`}
              label="De"
              required
              validate={required}
              minDate={proximosDoisDiasUteis}
              maxDate={fimDoCalendario()}
              inputOnChange={(value) => onDataChanged(value)}
              dataTestId={`data-inicial-div`}
            />
          </div>
          <div className="col-6">
            <Field
              component={InputComData}
              minDate={
                values.inclusoes[index].data_inicial &&
                getDataObj(values.inclusoes[index].data_inicial)
              }
              maxDate={fimDoCalendario()}
              disabled={!values.inclusoes[index].data_inicial}
              name={`${name}.data_final`}
              label="Até"
              required
              validate={required}
              dataTestId={`data-final-div`}
            />
          </div>
        </div>
      </div>
    )
  );
};

const limpaRecorrencia = (form) => {
  form.change("dias_semana", undefined);
  form.change("tipos_alimentacao", []);
  form.change("periodo_escolar");
  form.change("numero_alunos", undefined);
  form.change("observacao", undefined);
};

/**
 * @typedef {Object} RecorrenciaProps
 * @property {Object} form
 * @property {Object} values
 * @property {Array<string | number>} [values.dias_semana]
 * @property {string} [values.periodo_escolar]
 * @property {Array<Object>} [values.quantidades_periodo]
 * @property {Array<Object>} periodos
 * @property {Array<Object>} periodosProgramas
 * @property {Function} push
 * @property {boolean} ehMotivoInclusaoEspecifico
 * @property {boolean} ehMotivoInclusaoProgramasContinuos
 * @property {string} [uuid]
 * @property {string} [idExterno]
 */

/**
 * @param {RecorrenciaProps} props
 */
export const Recorrencia = ({
  form,
  values,
  periodos,
  periodosProgramas,
  push,
  ehMotivoInclusaoEspecifico,
  ehMotivoInclusaoProgramasContinuos,
  uuid,
  idExterno,
}) => {
  const [tiposDeAlimentacao, setTiposDeAlimentacao] = useState(undefined);
  const getTiposDeAlimentacaoAsync = async () => {
    const response = await getTiposDeAlimentacao();
    if (response.status === HTTP_STATUS.OK) {
      setTiposDeAlimentacao(response.data.results);
    }
  };

  useEffect(() => {
    getTiposDeAlimentacaoAsync();
  }, []);

  useEffect(() => {
    form.change("uuid", uuid);
    form.change("id_externo", idExterno);
  }, [form, uuid, idExterno]);

  useEffect(() => {
    if (values.periodo_escolar !== undefined) {
      form.change("numero_alunos", undefined);
      form.blur("numero_alunos");
    }
  }, [values.periodo_escolar]);

  const handleWeekly = async (value) => {
    const dias_semana = values.dias_semana || [];
    if (dias_semana.includes(value)) {
      dias_semana.splice(dias_semana.indexOf(value), 1);
    } else {
      dias_semana.push(value);
    }
    await form.change(`dias_semana`, dias_semana);
    form.change("reload", !values.reload);
  };

  const getMaximoAlunos = () => {
    if (ehMotivoInclusaoEspecifico) return null;

    if (ehMotivoInclusaoProgramasContinuos) {
      return getTotalProgramas();
    }

    return periodos.find((p) => p.uuid === values.periodo_escolar)
      ?.maximo_alunos;
  };

  const adicionarRecorrencia = async (form, values) => {
    let valueTipoAlimentacao = values.tipos_alimentacao;

    if (valueTipoAlimentacao === REFEICAO_E_SOBREMESA) {
      valueTipoAlimentacao = [
        tiposDeAlimentacao?.find(
          (tipoDeAlimentacao) => tipoDeAlimentacao.nome === "Refeição",
        ).uuid,
        tiposDeAlimentacao?.find(
          (tipoDeAlimentacao) => tipoDeAlimentacao.nome === "Sobremesa",
        ).uuid,
      ];
    }

    if (
      !values.dias_semana ||
      values.dias_semana.length === 0 ||
      !values.periodo_escolar ||
      !valueTipoAlimentacao ||
      valueTipoAlimentacao.length === 0 ||
      !values.numero_alunos
    ) {
      toastError(
        "Necessário selecionar ao menos um dia na recorrência, período, um tipo de alimentação e adicionar o número de alunos para adicionar recorrência",
      );
      return;
    } else if (
      !usuarioEhEscolaSemAlunosRegulares() &&
      (/\D/.test(values.numero_alunos) ||
        values.numero_alunos <= 0 ||
        (() => {
          const maximo = getMaximoAlunos();
          return (
            maximo !== null && Number(values.numero_alunos) > Number(maximo)
          );
        })())
    ) {
      toastError("Número de alunos inválido");
      return;
    } else if (
      Array.isArray(values.quantidades_periodo) &&
      values.quantidades_periodo?.find(
        (qp) =>
          deepEqual(qp.dias_semana, values.dias_semana) &&
          deepEqual(qp.periodo_escolar, values.periodo_escolar) &&
          deepEqual(qp.tipos_alimentacao, valueTipoAlimentacao),
      )
    ) {
      toastError(
        "Esse tipo de Alimentação já foi selecionado para o mesmo período e dia da semana",
      );
      return;
    }

    const novaRecorrencia = {
      dias_semana: deepCopy(values.dias_semana),
      periodo_escolar: deepCopy(values.periodo_escolar),
      tipos_alimentacao:
        typeof valueTipoAlimentacao === "string"
          ? [deepCopy(valueTipoAlimentacao)]
          : deepCopy(valueTipoAlimentacao),
      numero_alunos: deepCopy(values.numero_alunos),
      observacao: values.observacao ? deepCopy(values.observacao) : "",
    };

    if (!values.quantidades_periodo) {
      form.change("quantidades_periodo", [novaRecorrencia]);
      limpaRecorrencia(form);
    } else {
      push("quantidades_periodo", novaRecorrencia);
      limpaRecorrencia(form);
    }
  };

  const getTotalProgramas = () => {
    const totalProgramas = periodosProgramas
      .filter((p) => p.tipo_turma === "PROGRAMAS")
      .reduce((acc, p) => acc + (p.quantidade_alunos ?? 0), 0);

    const totalJaAdicionado = (values.quantidades_periodo ?? []).reduce(
      (acc, qp) => {
        if (!qp?.numero_alunos) return acc;
        return acc + Number(qp.numero_alunos);
      },
      0,
    );

    return totalProgramas - totalJaAdicionado;
  };

  const validacaoNumeroAlunos = () => {
    if (ehMotivoInclusaoEspecifico) {
      return composeValidators(naoPodeSerZero, numericInteger);
    }

    if (ehMotivoInclusaoProgramasContinuos) {
      const maximo = getTotalProgramas();
      return composeValidators(
        naoPodeSerZero,
        numericInteger,
        maxValue(maximo),
      );
    }

    const periodoRegular = periodos.find(
      (p) => p.uuid === values.periodo_escolar,
    );

    return composeValidators(
      naoPodeSerZero,
      numericInteger,
      maxValue(periodoRegular?.maximo_alunos),
    );
  };

  const optionsTiposAlimentacao = () => {
    let tiposAlimentacao =
      values.periodo_escolar &&
      agregarDefault(
        periodos.find((p) => p.uuid === values.periodo_escolar)
          .tipos_alimentacao,
      );
    const alimentacaoLanche4h = tiposDeAlimentacao?.find(
      (tipoAlimentacao) => tipoAlimentacao.nome === "Lanche 4h",
    );
    if (
      !tiposAlimentacao?.find(
        (tipoAlimentacao) => tipoAlimentacao.uuid === alimentacaoLanche4h.uuid,
      )
    ) {
      tiposAlimentacao?.splice(1, 0, alimentacaoLanche4h);
    }
    if (
      tiposAlimentacao?.find(
        (tipoAlimentacao) => tipoAlimentacao.nome === "Refeição",
      ) &&
      tiposAlimentacao?.find(
        (tipoAlimentacao) => tipoAlimentacao.nome === "Sobremesa",
      )
    ) {
      tiposAlimentacao?.push({
        nome: REFEICAO_E_SOBREMESA,
        uuid: null,
        posicao: null,
      });
    }
    return tiposAlimentacao;
  };

  return (
    tiposDeAlimentacao && (
      <div className="recorrencia-e-detalhes">
        <div className="card-title">Recorrência e detalhes</div>
        <div className="row table-titles">
          <div className="col-3">Repetir</div>
          <div className="col-3">Período</div>
          <div className="col-4">Tipo de Alimentação</div>
          <div className="col-2">Nº de Alunos</div>
        </div>

        <div className="row">
          <div className="col-3">
            {values && (
              <Field
                component={Weekly}
                name={`dias_semana`}
                arrayDiasSemana={values.dias_semana}
                handleWeekly={handleWeekly}
                dataTestId="dias-semana"
              />
            )}
          </div>
          <div className="col-3">
            <Field
              component={Select}
              name={`periodo_escolar`}
              options={agregarDefault(periodos)}
              naoDesabilitarPrimeiraOpcao
              dataTestId="div-select-periodo-escolar"
            />
          </div>
          <div className="col-4">
            <Field
              component={Select}
              name={`tipos_alimentacao`}
              options={optionsTiposAlimentacao()}
              naoDesabilitarPrimeiraOpcao
              dataTestId="div-select-tipo-alimentacao"
            />
          </div>
          <div className="col-2">
            <Field
              component={InputText}
              validate={
                !usuarioEhEscolaSemAlunosRegulares() &&
                values.periodo_escolar &&
                values.dias_semana &&
                validacaoNumeroAlunos()
              }
              name={`numero_alunos`}
              min="0"
              className="form-control quantidade-aluno"
              disabled={!values.periodo_escolar}
              dataTestIdDiv="numero-alunos"
            />
          </div>
        </div>
        <Field
          component={CKEditorField}
          label="Observações"
          validate={maxLength(1000)}
          name={`observacao`}
        />
        <div className="row mt-3">
          <div className="col-12 text-end">
            <Botao
              texto="Adicionar recorrência"
              onClick={() => {
                adicionarRecorrencia(form, values);
              }}
              type={BUTTON_TYPE.BUTTON}
              style={BUTTON_STYLE.GREEN_OUTLINE}
              dataTestId="botao-adicionar-recorrencia"
            />
          </div>
        </div>
      </div>
    )
  );
};

/**
 * @typedef {Object} RecorrenciaTabelaProps
 * @property {Object} form
 * @property {Object} values
 * @property {Array<Object>} values.quantidades_periodo
 * @property {Array<string | number>} [values.quantidades_periodo[].dias_semana]
 * @property {Array<Object>} periodos
 */

/**
 * @param {RecorrenciaTabelaProps} props
 */
export const RecorrenciaTabela = ({ form, values, periodos }) => {
  const [tiposDeAlimentacao, setTiposDeAlimentacao] = useState([]);

  const getTiposDeAlimentacaoAsync = async () => {
    const response = await getTiposDeAlimentacao();
    if (response.status === HTTP_STATUS.OK) {
      setTiposDeAlimentacao(response.data.results);
    }
  };

  useEffect(() => {
    getTiposDeAlimentacaoAsync();
  }, []);

  const removerRecorrencia = (indice) => {
    form.change(
      "quantidades_periodo",
      values.quantidades_periodo.length > 1
        ? values.quantidades_periodo.filter((_, i) => i !== indice)
        : undefined,
    );
  };

  const getAlimentacoesTabelaRecorrencia = (values, indice, periodos) => {
    const periodo = periodos.find(
      (p) => p.uuid === values.quantidades_periodo[indice].periodo_escolar,
    );
    let alimentacoes = periodo?.tipos_alimentacao
      ?.filter((t) =>
        values.quantidades_periodo[indice].tipos_alimentacao.includes(t.uuid),
      )
      .map((t) => t.nome)
      .join(", ");

    if (!alimentacoes) {
      alimentacoes = tiposDeAlimentacao
        ?.filter((t) =>
          values.quantidades_periodo[indice].tipos_alimentacao.includes(t.uuid),
        )
        .map((t) => t.nome)
        .join(", ");
    }

    return alimentacoes;
  };

  return (
    <div className="recorrencia-e-detalhes">
      <table>
        <thead>
          <tr className="row">
            <th className="col-2">Repetir</th>
            <th className="col-2">Período</th>
            <th className="col-3">Tipos de Alimentação</th>
            <th className="col-1">Nº de Alunos</th>
            <th className="col-4">Observações</th>
          </tr>
        </thead>
        <tbody>
          <FieldArray name="quantidades_periodo">
            {({ fields }) =>
              fields.map(
                (name, indice) =>
                  values.quantidades_periodo[indice] && (
                    <tr key={name} className="row">
                      <td className="col-2 weekly">
                        {WEEK.map((day, key) => {
                          return (
                            <span
                              key={day.value}
                              className={
                                values.quantidades_periodo[
                                  indice
                                ].dias_semana?.includes?.(day.value)
                                  ? "week-circle-clicked green"
                                  : "week-circle"
                              }
                              data-cy={`dia-${key}`}
                              value={day.value}
                            >
                              {day.label}
                            </span>
                          );
                        })}
                      </td>
                      <td className="col-2">
                        {values.quantidades_periodo[indice].periodo_escolar &&
                          periodos.find(
                            (periodo) =>
                              periodo.uuid ===
                              values.quantidades_periodo[indice]
                                .periodo_escolar,
                          )?.nome}
                      </td>
                      <td className="col-3">
                        {getAlimentacoesTabelaRecorrencia(
                          values,
                          indice,
                          periodos,
                        )}
                      </td>
                      <td className="col-1">
                        {values.quantidades_periodo[indice].numero_alunos}
                      </td>
                      <td
                        dangerouslySetInnerHTML={{
                          __html: values.quantidades_periodo[indice].observacao,
                        }}
                        className="col-3"
                      />
                      <td className="col-1 text-center">
                        <Botao
                          onClick={() => removerRecorrencia(indice)}
                          type={BUTTON_TYPE.BUTTON}
                          style={BUTTON_STYLE.GREEN_OUTLINE}
                          icon={BUTTON_ICON.TRASH}
                        />
                      </td>
                    </tr>
                  ),
              )
            }
          </FieldArray>
        </tbody>
      </table>
    </div>
  );
};
