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

const obterIniciais = (nome: string) =>
  nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0))
    .join("")
    .toUpperCase();

const DataHoraRegistro = ({ data }: { data: string | null }) => {
  const [dia, hora] = data ? data.split(" ") : ["Não informada", ""];

  return (
    <span className="data-registro">
      <span>{dia}</span>
      {hora && <span>{hora}</span>}
    </span>
  );
};

export const ModalHistoricoHorarioDeFornecimentoDeAlimentacao = ({
  exibir,
  historico,
  aoFechar,
}: Propriedades) => {
  const identificadorTitulo = useId();
  const [registroSelecionado, setRegistroSelecionado] =
    useState<HorarioAlimentacaoInterface | null>(null);

  useEffect(() => {
    setRegistroSelecionado(historico[0] ?? null);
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
          <div className="colunas-historico">
            <section>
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
                    <span className="iniciais-ue" aria-hidden="true">
                      {obterIniciais(registro.nome_escola)}
                    </span>
                    <span className="resumo-registro">
                      <strong>{registro.tipo_acao_descricao}</strong>
                      <span>{registro.nome_escola}</span>
                    </span>
                    <DataHoraRegistro data={registro.data_acao} />
                  </button>
                ))}
              </div>
            </section>
            <section aria-live="polite">
              <h2 className="titulo-secao">Ações</h2>
              {registroSelecionado ? (
                <div className="detalhes-registro">
                  <header className="cabecalho-registro">
                    <span className="iniciais-ue" aria-hidden="true">
                      {obterIniciais(registroSelecionado.nome_escola)}
                    </span>
                    <span className="nome-ue">
                      {registroSelecionado.nome_escola}
                    </span>
                    <DataHoraRegistro data={registroSelecionado.data_acao} />
                  </header>
                  <div className="conteudo-registro">
                    <h3>{registroSelecionado.tipo_acao_descricao}</h3>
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
                      {registroSelecionado.perfil_responsavel ||
                        "Não informado"}
                    </p>
                    <p>
                      <strong>Data: </strong>
                      {registroSelecionado.data_acao?.split(" ")[0] ||
                        "Não informada"}
                    </p>
                  </div>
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
          className="botao-fechar"
          texto="Fechar"
          type={BUTTON_TYPE.BUTTON}
          style={BUTTON_STYLE.GREEN}
          onClick={aoFechar}
        />
      </Modal.Footer>
    </Modal>
  );
};
