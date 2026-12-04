import React, { useEffect, useId, useState } from "react";
import { Modal } from "react-bootstrap";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import type { HorarioAlimentacaoInterface } from "src/interfaces/cardapio.interface";
import "./style.scss";

interface Propriedades {
  exibir: boolean;
  historico: HorarioAlimentacaoInterface[];
  aoFechar: () => void;
}

export const ModalHistoricoHorarioDeFornecimentoDeAlimentacao = ({
  exibir,
  historico,
  aoFechar,
}: Propriedades) => {
  const identificadorTitulo = useId();
  const [registroSelecionado, setRegistroSelecionado] =
    useState<HorarioAlimentacaoInterface | null>(null);

  useEffect(() => {
    setRegistroSelecionado(null);
  }, [exibir, historico]);

  return (
    <Modal
      show={exibir}
      onHide={aoFechar}
      size="lg"
      centered
      aria-labelledby={identificadorTitulo}
      className="modal-historico-horario-alimentacao"
    >
      <Modal.Header closeButton>
        <Modal.Title id={identificadorTitulo}>Histórico</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {historico.length === 0 ? (
          <p className="mb-0" role="status">
            Não há informações de histórico disponíveis para estes horários.
          </p>
        ) : (
          <div className="row g-3">
            <section className="col-12 col-md-5">
              <h2 className="titulo-secao">Usuário</h2>
              <div className="lista-registros">
                {historico.map((registro) => (
                  <button
                    key={registro.tipo_acao}
                    type="button"
                    className="registro-historico"
                    aria-pressed={
                      registroSelecionado?.tipo_acao === registro.tipo_acao
                    }
                    onClick={() => setRegistroSelecionado(registro)}
                  >
                    <strong>{registro.nome_escola}</strong>
                    <span>{registro.tipo_acao_descricao}</span>
                    <span>
                      {registro.data_acao || "Data e hora não informadas"}
                    </span>
                  </button>
                ))}
              </div>
            </section>
            <section className="col-12 col-md-7" aria-live="polite">
              <h2 className="titulo-secao">Ações</h2>
              {registroSelecionado ? (
                <div className="detalhes-registro">
                  <h3>{registroSelecionado.tipo_acao_descricao}</h3>
                  <p>
                    <strong>Unidade Educacional: </strong>
                    {registroSelecionado.nome_escola}
                  </p>
                  <p>
                    <strong>Responsável: </strong>
                    {registroSelecionado.nome_responsavel || "Não informado"}
                  </p>
                  <p>
                    <strong>RF: </strong>
                    {registroSelecionado.registro_funcional_responsavel ||
                      "Não informado"}
                  </p>
                  <p>
                    <strong>Perfil: </strong>
                    {registroSelecionado.perfil_responsavel || "Não informado"}
                  </p>
                  <p className="mb-0">
                    <strong>Data e hora: </strong>
                    {registroSelecionado.data_acao || "Não informadas"}
                  </p>
                </div>
              ) : (
                <p>Selecione um registro para visualizar os detalhes.</p>
              )}
            </section>
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Botao
          texto="Fechar"
          type={BUTTON_TYPE.BUTTON}
          style={BUTTON_STYLE.GREEN}
          onClick={aoFechar}
        />
      </Modal.Footer>
    </Modal>
  );
};
