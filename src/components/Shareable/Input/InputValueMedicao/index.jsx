import React from "react";
import { Tooltip } from "antd";
import "../style.scss";

const WARNING_LANCHE_EMERGENCIAL_AUTORIZADO =
  "Há lanche emergencial autorizado. Justifique o apontamento da alimentação";

const LABELS_MES_ANTERIOR_POSTERIOR = ["Mês anterior", "Mês posterior"];

/**
 * @typedef {Object} InputTextProps
 * @property {string} [className]
 * @property {string} [classNameToNextInput]
 * @property {string} [classNameToPrevInput]
 * @property {boolean} [disabled]
 * @property {boolean} [esconderAsterisco]
 * @property {string} [helpText]
 * @property {Object} [input]
 * @property {string} [label]
 * @property {string} [step]
 * @property {string} [labelClassName]
 * @property {Object} [meta]
 * @property {string} [name]
 * @property {string} [placeholder]
 * @property {boolean} [required]
 * @property {string} [type]
 * @property {number} [contador]
 */

/**
 * @param {InputTextProps} props
 */
export const InputText = (props) => {
  const {
    classNameToNextInput,
    classNameToPrevInput,
    className,
    disabled,
    esconderAsterisco,
    input,
    label,
    labelClassName,
    meta,
    min,
    step,
    max,
    name,
    placeholder,
    required,
    type,
    inputType,
    title,
    maxlength,
    pattern,
    icone,
    toUppercaseActive,
    apenasNumeros,
    exibeTooltipPadraoRepeticaoDiasSobremesaDoce,
    exibeTooltipRepeticaoDiasSobremesaDoceDiferenteZero,
    exibeTooltipSobremesaAFDeveSerZero,
    exibeTooltipSobremesaAFDiferenteZero,
    exibeTooltipErroQtdMaiorQueAutorizado,
    numeroDeInclusoesAutorizadas,
    exibeTooltipAlimentacoesAutorizadasDiaNaoLetivo,
    exibeTooltipSuspensoesAutorizadas,
    exibeTooltipRPLAutorizadas,
    exibeTooltipLPRAutorizadas,
    exibeTooltipQtdKitLancheDiferenteSolAlimentacoesAutorizadas,
    exibeTooltipQtdKitLancheMenorSolAlimentacoesAutorizadas,
    exibeTooltipKitLancheSolAlimentacoes,
    exibeTooltipQtdLancheEmergencialDiferenteSolAlimentacoesAutorizadas,
    exibeTooltipLancheEmergencialNaoAutorizado,
    exibeTooltipLancheEmergencialAutorizado,
    exibeTooltipLancheEmergencialAutorizadoTipoAlimentacao,
    exibeTooltipLancheEmergencialZeroAutorizado,
    exibeTooltipLancheEmergencialZeroAutorizadoJustificado,
    exibeTooltipFrequenciaZeroTabelaEtec,
    exibeTooltipLancheEmergTabelaEtec,
    exibeTooltipRepeticao,
    exibeTooltipAlimentacoesAutorizadasDiaNaoLetivoCEI,
    exibeTooltipSuspensoesAutorizadasCEI,
    exibeTooltipInclusaoAlimentacaoAutorizadaDreCodae,
    exibeTooltipAlteracaoAlimentacaoAutorizadaDreCodae,
    exibeTooltipSuspensaoAutorizadaFrequenciaDreCodae,
    exibeTooltipSuspensaoAutorizadaAlimentacaoDreCodae,
    exibeTooltipInclusoesAutorizadasComZero,
    exibeTooltipDietasInclusaoDiaNaoLetivoCEI,
    inputOnChange,
    exibeTooltipFrequenciaAlimentacaoZero,
    exibirTooltipPeriodosZeradosNoProgramasProjetos,
    exibirTooltipRefeicaoSimultanea,
    exibirTooltipFeriado,
    exibeTooltipSobremesaAFDreCodae,
    exibeTooltipKitLanchePasseio,
  } = props;

  const inputProps = {
    ...input,
    onChange: (e) => {
      input.onChange(e);
      inputOnChange && inputOnChange(e);
    },
  };

  let msgTooltip = "";

  const validacaoMeta = () => {
    return meta && (meta.error || meta.warning);
  };

  const validacaoFrequencia = () => {
    if (
      validacaoMeta() &&
      meta?.error !== WARNING_LANCHE_EMERGENCIAL_AUTORIZADO &&
      input.name.includes("frequencia")
    ) {
      msgTooltip = meta.error;
      return true;
    }
    return false;
  };

  const validacaoLancheRefeicaoSobremesa1Oferta = () => {
    let validacao =
      validacaoMeta() &&
      meta?.error !== WARNING_LANCHE_EMERGENCIAL_AUTORIZADO &&
      (input.name.includes("refeicao") ||
        input.name.includes("sobremesa") ||
        input.name.includes("lanche") ||
        input.name.includes("repeticao"));
    if (validacao) {
      msgTooltip = meta.error;
      return true;
    }
    return false;
  };

  const validacaoPreenchimentoObrigatorio = () => {
    return meta?.error === "Preenchimento obrigatório.";
  };

  const exibirTooltipAlimentacoesAutorizadasDiaNaoLetivo = () => {
    return (
      exibeTooltipAlimentacoesAutorizadasDiaNaoLetivo &&
      Number(input.value) > Number(numeroDeInclusoesAutorizadas)
    );
  };

  const validacaoWarningLancheEmergencialAutorizadoTipoAlimentacao = () => {
    if (meta?.error === WARNING_LANCHE_EMERGENCIAL_AUTORIZADO) {
      msgTooltip = meta.error;
      return true;
    }
    return false;
  };

  const exibeBorderWarning = () => {
    const exibeWarningLancheEmergencialAutorizadoTipoAlimentacao =
      validacaoWarningLancheEmergencialAutorizadoTipoAlimentacao();

    return (
      (!meta.error || exibeWarningLancheEmergencialAutorizadoTipoAlimentacao) &&
      (exibeWarningLancheEmergencialAutorizadoTipoAlimentacao ||
        exibirTooltipAlimentacoesAutorizadasDiaNaoLetivo() ||
        exibeTooltipFrequenciaAlimentacaoZero ||
        exibeTooltipErroQtdMaiorQueAutorizado ||
        exibeTooltipSuspensoesAutorizadas ||
        exibeTooltipRPLAutorizadas ||
        exibeTooltipLPRAutorizadas ||
        exibeTooltipQtdKitLancheDiferenteSolAlimentacoesAutorizadas ||
        exibeTooltipQtdKitLancheMenorSolAlimentacoesAutorizadas ||
        exibeTooltipKitLancheSolAlimentacoes ||
        exibeTooltipQtdLancheEmergencialDiferenteSolAlimentacoesAutorizadas ||
        exibeTooltipLancheEmergencialNaoAutorizado ||
        exibeTooltipLancheEmergencialAutorizado ||
        exibeTooltipFrequenciaZeroTabelaEtec ||
        exibeTooltipLancheEmergTabelaEtec ||
        exibeTooltipInclusoesAutorizadasComZero ||
        exibeTooltipRepeticaoDiasSobremesaDoceDiferenteZero ||
        exibeTooltipSobremesaAFDiferenteZero ||
        exibeTooltipDietasInclusaoDiaNaoLetivoCEI ||
        exibeTooltipAlimentacoesAutorizadasDiaNaoLetivoCEI ||
        exibirTooltipPeriodosZeradosNoProgramasProjetos ||
        exibeTooltipSuspensoesAutorizadasCEI ||
        exibirTooltipFeriado)
    );
  };

  return (
    <div
      className={`input ${icone && "icon"}${
        LABELS_MES_ANTERIOR_POSTERIOR.includes(input?.value)
          ? " label-mes-anterior-posterior"
          : ""
      }`}
    >
      {label && [
        required && !esconderAsterisco && (
          <span key={0} className="required-asterisk">
            *
          </span>
        ),
        <label
          key={1}
          htmlFor={name}
          className={`col-form-label ${labelClassName}`}
        >
          {label}
        </label>,
      ]}
      {exibirTooltipFeriado && (
        <Tooltip
          title={
            "A data selecionada corresponde a um feriado. Verifique se o apontamento está correto."
          }
        >
          <i
            data-testid="icone-tooltip-warning"
            className="fas fa-info icone-info-warning"
          />
        </Tooltip>
      )}
      {exibeTooltipPadraoRepeticaoDiasSobremesaDoce && (
        <Tooltip title={"Dia de sobremesa doce."}>
          <i className="fas fa-info icone-info-success" />
        </Tooltip>
      )}
      {exibeTooltipRepeticaoDiasSobremesaDoceDiferenteZero && (
        <Tooltip
          title={
            "Dia de sobremesa doce. Justifique o lançamento de repetição nas observações."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipSobremesaAFDeveSerZero && (
        <Tooltip title={"Dia de sobremesa AF. Deve ser apontado 0 (zero)."}>
          <i
            data-testid={`tooltip-sobremesa-af-deve-ser-zero_${input.name}`}
            className="fas fa-info icone-info-success"
          />
        </Tooltip>
      )}
      {exibeTooltipSobremesaAFDiferenteZero && (
        <Tooltip
          title={
            "Dia de sobremesa AF. Justifique o lançamento diferente de 0 (zero)."
          }
        >
          <i
            data-testid={`tooltip-sobremesa-af-diferente-zero_${input.name}`}
            className="fas fa-info icone-info-warning"
          />
        </Tooltip>
      )}
      {exibeTooltipSobremesaAFDreCodae &&
        (!input.value || Number(input.value) === 0) && (
          <Tooltip title={"Dia de sobremesa AF."}>
            <i className="fas fa-info icone-info-success" />
          </Tooltip>
        )}
      {exibeTooltipSobremesaAFDreCodae &&
        input.value &&
        Number(input.value) > 0 && (
          <Tooltip title={"Dia de sobremesa AF. Verifique a justificativa."}>
            <i className="fas fa-info icone-info-warning" />
          </Tooltip>
        )}
      {exibeTooltipKitLanchePasseio && (
        <Tooltip title="Apontamento de frequência realizado mediante solicitação autorizada de Kit Lanche Passeio para esta data.">
          <i
            data-testid={`tooltip-kit-lanche-passeio_${input.name}`}
            className="fas fa-info icone-info-success"
          />
        </Tooltip>
      )}
      {exibeTooltipRepeticao && (
        <Tooltip
          title={`${
            input.name.includes("repeticao_refeicao")
              ? "Lançamento de repetição de refeição maior do que lançamento da 1º Oferta. Confira a digitação."
              : "Lançamento maior do que o registrado na 1º Oferta. Confira a digitação."
          }`}
        >
          <i
            className="fas fa-info icone-info-success"
            data-test-id={`tooltip_${input.name}`}
          />
        </Tooltip>
      )}
      {exibirTooltipAlimentacoesAutorizadasDiaNaoLetivo() && (
        <Tooltip
          title={
            "Número apontado de alimentações maior do que o autorizado. Justifique na Observação."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipSuspensoesAutorizadas && (
        <Tooltip
          title={
            "Há suspensão de alimentação autorizada para essa data. Obrigatório adicionar observação para lançamentos neste dia."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipRPLAutorizadas && (
        <Tooltip
          title={
            "Há autorização de RPL para essa data. Justifique o apontamento de refeição."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipFrequenciaAlimentacaoZero && (
        <Tooltip
          title={
            "Não há apontamento no campo de alimentação. Justifique a frequência de estudantes com dietas especiais autorizadas."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipLPRAutorizadas && (
        <Tooltip
          title={
            "Há autorização de LPR para essa data. Justifique o apontamento de Lanche. Obrigatório adicionar observação."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipInclusoesAutorizadasComZero && (
        <Tooltip
          title={
            "Nenhuma frequência e alimentação apontada, porém havia inclusão autorizada. Justifique na Observação."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipQtdKitLancheDiferenteSolAlimentacoesAutorizadas && (
        <Tooltip
          title={
            "Quantidade lançada diferente da autorizada. Justifique na Observação para análise de CODAE."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipQtdKitLancheMenorSolAlimentacoesAutorizadas && (
        <Tooltip
          title={
            "Quantidade lançada diferente da autorizada. Justifique na Observação para análise de CODAE."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipKitLancheSolAlimentacoes && (
        <Tooltip
          title={
            "Não há autorização para oferta de Kit Lanche. Justifique na Observação para análise de CODAE."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipQtdLancheEmergencialDiferenteSolAlimentacoesAutorizadas && (
        <Tooltip
          title={
            "Quantidade lançada diferente da autorizada. Justifique na Observação para análise de CODAE."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipLancheEmergencialNaoAutorizado && (
        <Tooltip
          title={
            "Não há autorização para oferta de Lanche Emergencial. Justifique na Observação para análise de CODAE."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipLancheEmergencialZeroAutorizado &&
        !exibeTooltipLancheEmergencialZeroAutorizadoJustificado && (
          <Tooltip
            title={
              "Há autorização de Lanche Emergencial para esta data. Justifique a ausência do lançamento."
            }
          >
            <i className="fas fa-info icone-info-warning" />
          </Tooltip>
        )}
      {exibeTooltipLancheEmergencialZeroAutorizadoJustificado && (
        <Tooltip title={"Há autorização de Lanche Emergencial para esta data."}>
          <i className="fas fa-info icone-info-success" />
        </Tooltip>
      )}
      {exibeTooltipLancheEmergencialAutorizado && (
        <Tooltip
          title={
            "Há autorização de Lanche Emergencial para esta data. Informe a quantidade ofertada."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipLancheEmergencialAutorizadoTipoAlimentacao && (
        <Tooltip title={"Lanche Emergencial autorizado"}>
          <i
            data-testid={`tooltip-lanche-emergencial-autorizado_${input.name}`}
            className="fas fa-info icone-info-success"
          />
        </Tooltip>
      )}
      {exibeTooltipFrequenciaZeroTabelaEtec && (
        <Tooltip
          title={
            "Nenhuma frequência apontada, porém havia inclusão autorizada. Justifique na Observação."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipLancheEmergTabelaEtec && (
        <Tooltip
          title={
            "Foi solicitada inclusão de Lanche Emergencial no período. Justifique o apontamento nas Observações."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {validacaoWarningLancheEmergencialAutorizadoTipoAlimentacao() && (
        <Tooltip title={msgTooltip}>
          <i
            data-testid={`tooltip-lanche-emergencial-warning_${input.name}`}
            className="fas fa-info icone-info-warning"
          />
        </Tooltip>
      )}
      {(validacaoFrequencia() || validacaoLancheRefeicaoSobremesa1Oferta()) && (
        <Tooltip title={msgTooltip}>
          <i className="fas fa-info icone-info-error" />
        </Tooltip>
      )}
      {!meta.error &&
        exibeTooltipErroQtdMaiorQueAutorizado &&
        !["Mês anterior", "Mês posterior"].includes(input.value) && (
          <Tooltip
            title={`Número apontado de alimentação é maior que número autorizado (${numeroDeInclusoesAutorizadas}). Justifique na Observação.`}
          >
            <i className="fas fa-info icone-info-warning" />
          </Tooltip>
        )}
      {exibeTooltipAlimentacoesAutorizadasDiaNaoLetivoCEI && !input.value && (
        <Tooltip
          title={
            "Existe autorização para o Lançamento de Alimentações para o dia. Justifique a ausência do apontamento!"
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipSuspensoesAutorizadasCEI && (
        <Tooltip
          title={
            "Há suspensão de alimentação autorizada para essa data. Obrigatório adicionar observação para lançamento de frequência neste dia."
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}
      {exibeTooltipDietasInclusaoDiaNaoLetivoCEI && (
        <Tooltip
          title={
            "Existe autorização para o Lançamento de Dietas Especiais para o dia. Justifique a ausência do apontamento!"
          }
        >
          <i className="fas fa-info icone-info-warning" />
        </Tooltip>
      )}

      {exibeTooltipInclusaoAlimentacaoAutorizadaDreCodae && (
        <Tooltip title={"Foi autorizada inclusão de alimentações neste dia."}>
          <i className="fas fa-info icone-info-success" />
        </Tooltip>
      )}
      {exibeTooltipAlteracaoAlimentacaoAutorizadaDreCodae && (
        <Tooltip title={"Há autorização de LPR ou RPL para este dia."}>
          <i className="fas fa-info icone-info-success" />
        </Tooltip>
      )}
      {exibeTooltipSuspensaoAutorizadaFrequenciaDreCodae && (
        <Tooltip
          title={"Há suspensão de alimentações autorizada para este dia."}
        >
          <i className="fas fa-info icone-info-success" />
        </Tooltip>
      )}
      {exibeTooltipSuspensaoAutorizadaAlimentacaoDreCodae && (
        <Tooltip
          title={"Há suspensão deste tipo de alimentação para este dia."}
        >
          <i className="fas fa-info icone-info-success" />
        </Tooltip>
      )}
      {exibirTooltipPeriodosZeradosNoProgramasProjetos && (
        <Tooltip
          title={
            "Não há apontamento de estudantes nos demais períodos. Justifique a frequência nos Programas e Projetos."
          }
        >
          <i
            data-testid="icone-tooltip-warning"
            className="fas fa-info icone-info-warning"
          />
        </Tooltip>
      )}
      {exibirTooltipRefeicaoSimultanea && (
        <Tooltip
          title={
            "Justifique o apontamento de lanche concomitante ao registro de refeição, uma vez que o aluno deve receber apenas um tipo de alimentação."
          }
        >
          <i
            data-testid="icone-tooltip-warning"
            className="fas fa-info icone-info-warning"
          />
        </Tooltip>
      )}

      <input
        {...input}
        {...inputProps}
        className={`form-control ${className} ${
          validacaoFrequencia() ||
          validacaoLancheRefeicaoSobremesa1Oferta() ||
          validacaoPreenchimentoObrigatorio()
            ? "invalid-field"
            : ""
        } ${exibeBorderWarning() ? "border-warning" : ""}`}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        name={input.name}
        data-cy={input.name}
        data-testid={input.name}
        placeholder={placeholder}
        required={required}
        type={inputType ? inputType : type}
        title={title}
        pattern={pattern}
        maxLength={maxlength}
        onInput={(e) => {
          e.target.value = toUppercaseActive
            ? e.target.value.toUpperCase()
            : e.target.value;
          e.target.value = apenasNumeros
            ? e.target.value.replace(/\D/g, "")
            : e.target.value;
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && classNameToPrevInput && e.shiftKey) {
            let elements = document.getElementsByName(classNameToPrevInput);
            if (elements && elements.length === 1) {
              elements[0].focus();
            }
          }

          if (e.key === "Enter" && classNameToNextInput && !e.shiftKey) {
            let elements = document.getElementsByName(classNameToNextInput);
            if (elements && elements.length === 1) {
              elements[0].focus();
            }
          }
        }}
      />
    </div>
  );
};

export default InputText;
