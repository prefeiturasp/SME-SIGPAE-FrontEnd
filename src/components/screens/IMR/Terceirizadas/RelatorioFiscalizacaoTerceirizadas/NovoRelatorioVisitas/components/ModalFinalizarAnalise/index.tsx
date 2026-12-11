import React from "react";
import { Modal } from "react-bootstrap";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import "./styles.scss";

type ModalFinalizarAnaliseType = {
  show: boolean;
  handleClose: () => void;
  finalizar: () => Promise<void> | void;
  finalizando?: boolean;
};

export const ModalFinalizarAnalise = ({
  show,
  handleClose,
  finalizar,
  finalizando = false,
}: ModalFinalizarAnaliseType) => {
  const confirmar = async () => {
    await finalizar();
    handleClose();
  };

  return (
    <Modal
      show={show}
      onHide={handleClose}
      centered
      className="modal-finalizar-analise"
    >
      <Modal.Header closeButton>
        <Modal.Title>Finalizar Análise</Modal.Title>
      </Modal.Header>
      <Modal.Body>Deseja finalizar sua análise do relatório?</Modal.Body>
      <Modal.Footer>
        <Botao
          texto="Não"
          type={BUTTON_TYPE.BUTTON}
          onClick={handleClose}
          style={BUTTON_STYLE.GREEN_OUTLINE}
          className="ms-3"
        />
        <Botao
          texto="Sim"
          type={BUTTON_TYPE.BUTTON}
          onClick={confirmar}
          disabled={finalizando}
          style={BUTTON_STYLE.GREEN}
          className="ms-3"
        />
      </Modal.Footer>
    </Modal>
  );
};
