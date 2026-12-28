import arrayMutators from "final-form-arrays";
import { Field, Form } from "react-final-form";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_ICON,
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import HTTP_STATUS from "http-status-codes";
import SolicitacaoVigente from "../../../Escola/componentes/SolicitacaoVigente";
import { ehCanceladaSegundoStep } from "../../helpers";
import ClassificacaoDaDietaLeitura from "../FormAutorizaDietaEspecial/componentes/ClassificacaoDaDieta/ClassificacaoDietaLeitura";
import DiagnosticosLeitura from "../FormAutorizaDietaEspecial/componentes/Diagnosticos/DiagnosticosLeitura";
import IdentificacaoNutricionista from "../FormAutorizaDietaEspecial/componentes/IdentificacaoNutricionista";
import InformacoesAdicionaisLeitura from "../FormAutorizaDietaEspecial/componentes/InformacoesAdicionais/InformacoesAdicionaisLeitura";
import OrientacoesLeitura from "../FormAutorizaDietaEspecial/componentes/Orientacoes/OrientacoesLeitura";
import PeriodoVigencia from "../FormAutorizaDietaEspecial/componentes/PeriodoVigencia";
import ProtocoloLeitura from "../FormAutorizaDietaEspecial/componentes/Protocolos/ProtocoloLeitura";
import SubstituicoesTable from "../FormAutorizaDietaEspecial/componentes/SubstituicoesField/SubstituicoesTable";
import { formataAlergias } from "../FormAutorizaDietaEspecial/helper";
import DadosDietaEspecial from "./DadosDietaEspecial";
import DadosEscolaSolicitante from "./DadosEscolaSolicitante";
import DadosEscolaDestino from "./DadosEscoladestino";
import FluxoDeStatusDieta from "./FluxoDeStatusDieta";
import InformacoesAluno from "./InformacoesAluno";
import JustificativaCancelamento from "./JustificativaCancelamento";
import JustificativaNegacao from "./JustificativaNegacao";
import MotivoNegacao from "./MotivoNegacao";
import "./styles.scss";
import InputText from "src/components/Shareable/Input/InputText";
import { useEffect, useState } from "react";
import { getProtocoloPadrao } from "src/services/dietaEspecial.service";
import { toastError } from "src/components/Shareable/Toast/dialogs";

const AtualizaNomeProtocoloPadrao = ({ form, protocoloPadrao }) => {
  useEffect(() => {
    form.change("nome_protocolo_padrao", protocoloPadrao?.nome_protocolo || "");
  }, [form, protocoloPadrao?.nome_protocolo]);

  return null;
};

const ehLeituraInativaNaoImportada = (dietaEspecial, card, editar) =>
  ([
    "TERMINADA_AUTOMATICAMENTE_SISTEMA",
    "CODAE_AUTORIZADO",
    "CODAE_AUTORIZOU_INATIVACAO",
  ].includes(dietaEspecial.status_solicitacao) ||
    (card && ["inativas", "inativas-temp"].includes(card))) &&
  dietaEspecial.eh_importado === false &&
  dietaEspecial.ativo === false &&
  !editar;

const ehLeituraAutorizadaNaoImportada = (dietaEspecial, card, editar) =>
  dietaEspecial.eh_importado === false &&
  !editar &&
  (["TERMINADA_AUTOMATICAMENTE_SISTEMA", "CODAE_AUTORIZADO"].includes(
    dietaEspecial.status_solicitacao,
  ) ||
    (card && ["autorizadas", "autorizadas-temp"].includes(card)));

const ehCanceladaPrimeiroStepNaoImportada = (
  dietaEspecial,
  canceladaSegundoStep,
) =>
  [
    "CANCELADO_ALUNO_MUDOU_ESCOLA",
    "CANCELADO_ALUNO_NAO_PERTENCE_REDE",
    "ESCOLA_CANCELOU",
  ].includes(dietaEspecial.status_solicitacao) &&
  !canceladaSegundoStep &&
  dietaEspecial.eh_importado === false;

const ehNegadaSemAlteracaoUe = (dietaEspecial) =>
  dietaEspecial.status_solicitacao === "CODAE_NEGOU_PEDIDO" &&
  dietaEspecial.tipo_solicitacao !== "ALTERACAO_UE";

const ehNegadaAlteracaoUe = (dietaEspecial) =>
  dietaEspecial.status_solicitacao === "CODAE_NEGOU_PEDIDO" &&
  dietaEspecial.tipo_solicitacao === "ALTERACAO_UE";

const ehImportadaComProtocoloPadrao = (dietaEspecial, editar) =>
  dietaEspecial.eh_importado === true &&
  dietaEspecial.protocolo_padrao &&
  [
    "CODAE_AUTORIZADO",
    "TERCEIRIZADA_TOMOU_CIENCIA",
    "CODAE_AUTORIZOU_INATIVACAO",
    "TERCEIRIZADA_TOMOU_CIENCIA_INATIVACAO",
    "INFORMADO",
    "ESCOLA_CANCELOU",
    "CANCELADO_ALUNO_MUDOU_ESCOLA",
    "CANCELADO_ALUNO_NAO_PERTENCE_REDE",
  ].includes(dietaEspecial.status_solicitacao) &&
  !editar;

const ehImportadaEmLeitura = (dietaEspecial, card, editar) =>
  dietaEspecial.eh_importado === true &&
  ([
    "autorizadas",
    "autorizadas-temp",
    "pendentes-aut",
    "inativas",
    "inativas-temp",
    "canceladas",
    "aguardando-vigencia",
  ].includes(card) ||
    [
      "TERMINADA_AUTOMATICAMENTE_SISTEMA",
      "CODAE_AUTORIZADO",
      "CODAE_AUTORIZOU_INATIVACAO",
    ].includes(dietaEspecial.status_solicitacao)) &&
  !editar;

const ehAlteracaoUeNaoImportada = (dietaEspecial) =>
  dietaEspecial.eh_importado === false &&
  dietaEspecial.tipo_solicitacao === "ALTERACAO_UE" &&
  ["CODAE_A_AUTORIZAR", "CODAE_AUTORIZADO"].includes(
    dietaEspecial.status_solicitacao,
  );

const ehInativacaoOuCancelamentoNaoImportado = (dietaEspecial) =>
  dietaEspecial.eh_importado === false &&
  ["COMUM", "CANCELAMENTO_DIETA"].includes(dietaEspecial.tipo_solicitacao) &&
  ["ESCOLA_SOLICITOU_INATIVACAO", "CODAE_NEGOU_CANCELAMENTO"].includes(
    dietaEspecial.status_solicitacao,
  );

const CorpoRelatorio = ({
  dietaEspecial,
  dietaCancelada,
  card,
  solicitacaoVigenteAtiva,
  editar,
  onPreencherDieta,
}) => {
  const [protocoloPadrao, setProtocoloPadrao] = useState(null);

  useEffect(() => {
    const setProtocoloDaDieta = async () => {
      if (dietaEspecial.protocolo_padrao) {
        const respProtocoloPadrao = await getProtocoloPadrao(
          dietaEspecial.protocolo_padrao,
        );
        if (respProtocoloPadrao.status === HTTP_STATUS.OK) {
          setProtocoloPadrao(respProtocoloPadrao.data);
        } else {
          toastError("Houve um erro ao carregar Protocolo Padrão");
        }
      }
    };

    setProtocoloDaDieta();
  }, [dietaEspecial?.protocolo_padrao]);

  const onSubmit = () => {
    // será desenvolvido na história 41937
  };

  const canceladaSegundoStep = dietaEspecial
    ? ehCanceladaSegundoStep(dietaEspecial)
    : false;

  const ehAutorizadaTemporariamente =
    card === "autorizadas-temp" || Boolean(dietaEspecial.dieta_alterada);

  const downloadAnexo = (url) => {
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.download = url.split("/").pop();
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const anexos = dietaEspecial.anexos.map((anexo, key) => {
    return (
      <div className="col-2 mb-3" key={key}>
        <p>
          <b>Anexo {key + 1}</b>
        </p>
        <Botao
          type={BUTTON_TYPE.BUTTON}
          style={BUTTON_STYLE.GREEN_OUTLINE}
          icon={BUTTON_ICON.ATTACH}
          className="w-100"
          onClick={() => downloadAnexo(anexo.arquivo_url)}
        />
      </div>
    );
  });

  const renderPeriodoVigenciaComDatas = () =>
    dietaEspecial.data_inicio &&
    dietaEspecial.data_fim && <PeriodoVigencia key={5} />;

  const renderAnexos = () =>
    dietaEspecial.anexos.length > 0 && (
      <div className="mt-0" key={4}>
        <p className="mt-1 mb-2">Anexos</p>
        <div className="row">{anexos}</div>
      </div>
    );

  const montaCorpoRelatorio = () => {
    if (ehLeituraInativaNaoImportada(dietaEspecial, card, editar)) {
      return [
        <DiagnosticosLeitura key={0} />,
        <ClassificacaoDaDietaLeitura key={1} />,
        <ProtocoloLeitura key={2} />,
        <OrientacoesLeitura
          orientacoes_gerais={dietaEspecial.orientacoes_gerais}
          key={3}
        />,
        <SubstituicoesTable
          substituicoes={dietaEspecial.substituicoes}
          key={4}
        />,
        renderPeriodoVigenciaComDatas(),
        <InformacoesAdicionaisLeitura
          informacoes_adicionais={dietaEspecial.informacoes_adicionais}
          key={6}
        />,
        <IdentificacaoNutricionista key={7} />,
      ];
    } else if (ehLeituraAutorizadaNaoImportada(dietaEspecial, card, editar)) {
      return [
        <DiagnosticosLeitura key={0} />,
        <ClassificacaoDaDietaLeitura key={1} />,
        <ProtocoloLeitura key={2} />,
        <OrientacoesLeitura
          orientacoes_gerais={dietaEspecial.orientacoes_gerais}
          key={3}
        />,
        <SubstituicoesTable
          substituicoes={dietaEspecial.substituicoes}
          key={4}
        />,
        <PeriodoVigencia key={5} />,
        dietaEspecial.dieta_para_recreio_ferias && (
          <div className="row">
            <div className="col-12">
              <Field
                component={InputText}
                name="motivo_alteracao"
                label="Motivo da alteração"
                disabled
              />
            </div>
          </div>
        ),
        <InformacoesAdicionaisLeitura
          informacoes_adicionais={dietaEspecial.informacoes_adicionais}
          key={6}
        />,
        <IdentificacaoNutricionista key={7} />,
      ];
    } else if (
      ehCanceladaPrimeiroStepNaoImportada(dietaEspecial, canceladaSegundoStep)
    ) {
      return [
        <DiagnosticosLeitura key={0} />,
        <ClassificacaoDaDietaLeitura key={1} />,
        <ProtocoloLeitura key={2} />,
        <OrientacoesLeitura
          orientacoes_gerais={dietaEspecial.orientacoes_gerais}
          key={3}
        />,
        <SubstituicoesTable
          substituicoes={dietaEspecial.substituicoes}
          key={4}
        />,
        renderPeriodoVigenciaComDatas(),
        <InformacoesAdicionaisLeitura
          informacoes_adicionais={dietaEspecial.informacoes_adicionais}
          key={6}
        />,
        <IdentificacaoNutricionista key={7} />,
      ];
    } else if (ehNegadaSemAlteracaoUe(dietaEspecial)) {
      return <IdentificacaoNutricionista />;
    } else if (ehNegadaAlteracaoUe(dietaEspecial)) {
      return [
        <DiagnosticosLeitura key={0} />,
        <ClassificacaoDaDietaLeitura key={1} />,
        <ProtocoloLeitura key={2} />,
        <OrientacoesLeitura
          orientacoes_gerais={dietaEspecial.orientacoes_gerais}
          key={3}
        />,
        <SubstituicoesTable
          substituicoes={dietaEspecial.substituicoes}
          key={4}
        />,
        renderPeriodoVigenciaComDatas(),
        <InformacoesAdicionaisLeitura
          informacoes_adicionais={dietaEspecial.informacoes_adicionais}
          key={6}
        />,
        <IdentificacaoNutricionista key={7} />,
      ];
    } else if (ehImportadaComProtocoloPadrao(dietaEspecial, editar)) {
      return [
        <DiagnosticosLeitura key={0} />,
        <ClassificacaoDaDietaLeitura key={1} />,
        <ProtocoloLeitura key={2} />,
        <OrientacoesLeitura
          orientacoes_gerais={dietaEspecial.orientacoes_gerais}
          key={3}
        />,
        <SubstituicoesTable
          substituicoes={dietaEspecial.substituicoes}
          key={4}
        />,
        dietaEspecial.tipo_solicitacao === "ALTERACAO_UE" && (
          <PeriodoVigencia key={5} />
        ),
        <InformacoesAdicionaisLeitura
          informacoes_adicionais={dietaEspecial.informacoes_adicionais}
          key={6}
        />,
        <IdentificacaoNutricionista key={7} />,

        renderAnexos(),
      ];
    } else if (ehImportadaEmLeitura(dietaEspecial, card, editar)) {
      return [
        <DiagnosticosLeitura key={0} />,
        <ClassificacaoDaDietaLeitura key={1} />,
        <ProtocoloLeitura key={2} />,
        dietaEspecial.tipo_solicitacao === "ALTERACAO_UE" && (
          <PeriodoVigencia key={3} />
        ),
        renderAnexos(),
      ];
    } else if (ehAlteracaoUeNaoImportada(dietaEspecial)) {
      return [
        <DiagnosticosLeitura key={0} />,
        <ClassificacaoDaDietaLeitura key={1} />,
        <ProtocoloLeitura key={2} />,
        <OrientacoesLeitura
          orientacoes_gerais={dietaEspecial.orientacoes_gerais}
          key={3}
        />,
        <SubstituicoesTable
          substituicoes={dietaEspecial.substituicoes}
          key={4}
        />,
        <PeriodoVigencia key={5} />,
        <InformacoesAdicionaisLeitura
          informacoes_adicionais={dietaEspecial.informacoes_adicionais}
          key={6}
        />,
        <IdentificacaoNutricionista key={7} />,
      ];
    } else if (ehInativacaoOuCancelamentoNaoImportado(dietaEspecial)) {
      return [
        <DiagnosticosLeitura key={0} />,
        <ClassificacaoDaDietaLeitura key={1} />,
        <ProtocoloLeitura key={2} />,
        <OrientacoesLeitura
          orientacoes_gerais={dietaEspecial.orientacoes_gerais}
          key={3}
        />,
        <SubstituicoesTable
          substituicoes={dietaEspecial.substituicoes}
          key={4}
        />,
        <PeriodoVigencia key={5} />,
        <InformacoesAdicionaisLeitura
          informacoes_adicionais={dietaEspecial.informacoes_adicionais}
          key={6}
        />,
        <IdentificacaoNutricionista key={7} />,
      ];
    }

    return <></>;
  };

  const initialValues = () => {
    if (![undefined, null].includes(dietaEspecial.alergias_intolerancias)) {
      dietaEspecial.relacao_diagnosticos = formataAlergias(dietaEspecial)
        .map((a) => a.nome)
        .join("; ");
    } else {
      dietaEspecial.relacao_diagnosticos = "";
    }
    dietaEspecial.classificacao_nome = [undefined, null].includes(
      dietaEspecial.classificacao,
    )
      ? ""
      : dietaEspecial.classificacao.nome;
    dietaEspecial.nome_protocolo_padrao = protocoloPadrao?.nome_protocolo || "";
    dietaEspecial.nome_protocolo = dietaEspecial?.nome_protocolo || "";
    dietaEspecial.data_inicio = [undefined, null].includes(
      dietaEspecial.data_inicio,
    )
      ? ""
      : dietaEspecial.data_inicio;
    dietaEspecial.data_fim = [undefined, null].includes(
      dietaEspecial.data_termino,
    )
      ? ""
      : dietaEspecial.data_termino;
    if (dietaEspecial.dieta_para_recreio_ferias)
      dietaEspecial.motivo_alteracao = "Dieta Especial - Recreio nas Férias";
    dietaEspecial.motivo_alteracao_ue_nome =
      dietaEspecial.motivo_alteracao_ue?.nome || "";
    return dietaEspecial;
  };

  return (
    <Form
      onSubmit={onSubmit}
      initialValues={initialValues()}
      mutators={{ ...arrayMutators }}
      render={({ form, values }) => (
        <form>
          <AtualizaNomeProtocoloPadrao
            form={form}
            protocoloPadrao={protocoloPadrao}
          />
          {["CODAE_NEGOU_PEDIDO", "CODAE_NEGOU_CANCELAMENTO"].includes(
            dietaEspecial.status_solicitacao,
          ) && [
            <MotivoNegacao
              key={0}
              motivoNegacao={dietaEspecial.motivo_negacao}
            />,
            <JustificativaNegacao
              key={1}
              justificativaNegacao={
                dietaEspecial.justificativa_negacao ||
                dietaEspecial.logs[dietaEspecial.logs.length - 1].justificativa
              }
            />,
          ]}
          {card &&
            ((["pendentes-aut", "negadas"].includes(card) &&
              [
                "ESCOLA_SOLICITOU_INATIVACAO",
                "CODAE_NEGOU_CANCELAMENTO",
              ].includes(dietaEspecial.status_solicitacao)) ||
              (!["inativas", "inativas-temp"].includes(card) &&
                dietaCancelada)) && [
              <JustificativaCancelamento
                key={1}
                dietaEspecial={dietaEspecial}
              />,
              <hr key={2} />,
            ]}
          <InformacoesAluno
            aluno={dietaEspecial.aluno}
            statusSolicitacao={dietaEspecial.status_solicitacao}
            tipoSolicitacao={dietaEspecial.tipo_solicitacao}
            dietaEspecial={dietaEspecial}
            card={card}
            ehAutorizadaTemporariamente={ehAutorizadaTemporariamente}
          />
          {solicitacaoVigenteAtiva &&
            ["pendentes-aut"].includes(card) &&
            dietaEspecial.tipo_solicitacao === "COMUM" &&
            dietaEspecial.status_solicitacao === "CODAE_A_AUTORIZAR" && (
              <SolicitacaoVigente
                solicitacoesVigentes={solicitacaoVigenteAtiva}
                onPreencherDieta={onPreencherDieta}
              />
            )}
          <hr />
          {dietaEspecial.tipo_solicitacao === "ALTERACAO_UE" && (
            <>
              <DadosEscolaDestino
                observacoes={dietaEspecial.observacoes_alteracao}
              />
              <hr />
            </>
          )}
          <FluxoDeStatusDieta
            logs={dietaEspecial.logs}
            eh_importado={dietaEspecial.eh_importado}
            dieta_origem={dietaEspecial.dieta_origem}
            nome_escola_dieta_origem={dietaEspecial.nome_escola_dieta_origem}
          />
          <hr />
          <DadosEscolaSolicitante dieta_origem={dietaEspecial.dieta_origem} />
          <hr />
          <DadosDietaEspecial
            values={values}
            dietaEspecial={dietaEspecial}
            card={card}
          />

          {dietaEspecial && montaCorpoRelatorio()}
        </form>
      )}
    />
  );
};

export default CorpoRelatorio;
