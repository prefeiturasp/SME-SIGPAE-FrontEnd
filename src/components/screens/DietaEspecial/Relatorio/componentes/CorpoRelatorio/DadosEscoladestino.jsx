import React from "react";
import { Field } from "react-final-form";
import { InputText } from "src/components/Shareable/Input/InputText";

const DadosEscolaDestino = ({ observacoes }) => {
  return (
    <div className="row mb-3">
      <div className="col-12 mb-3">
        <label className="sectionName">Dados da Escola de Destino</label>
      </div>
      <div className="col-5">
        <Field
          component={InputText}
          name="escola_destino.nome"
          label="Nome"
          disabled={true}
        />
      </div>
      <div className="col-2">
        <Field
          component={InputText}
          name="escola_destino.contato.telefone"
          label="Telefone"
          disabled={true}
        />
      </div>
      <div className="col-5">
        <Field
          component={InputText}
          name="escola_destino.contato.email"
          label="E-mail"
          disabled={true}
        />
      </div>
      <div className="col-6">
        <Field
          component={InputText}
          name="escola_destino.diretoria_regional.nome"
          label="DRE"
          disabled={true}
        />
      </div>
      <div className="col-3">
        <Field
          component={InputText}
          name="escola_destino.lote.nome"
          label="Lote"
          disabled={true}
        />
      </div>
      <div className="col-3">
        <Field
          component={InputText}
          name="escola_destino.tipo_gestao.nome"
          label="Tipo de Gestão"
          disabled={true}
        />
      </div>
      <div className="col-12 mt-3">
        <Field
          component={InputText}
          name="motivo_alteracao_ue_nome"
          label="Motivo da alteração"
          disabled={true}
        />
      </div>
      <div className="col-12 mt-3">
        <label className="form-label">Observações</label>
        <div
          className="orientacoes"
          dangerouslySetInnerHTML={{ __html: observacoes || "" }}
        />
      </div>
    </div>
  );
};

export default DadosEscolaDestino;
