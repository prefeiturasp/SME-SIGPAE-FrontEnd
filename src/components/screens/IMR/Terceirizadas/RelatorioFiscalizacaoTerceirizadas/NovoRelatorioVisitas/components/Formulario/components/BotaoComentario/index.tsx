import React from "react";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { ComentarioRelatorioFiscalizacaoInterface } from "src/interfaces/imr.interface";

type BotaoComentarioType = {
  tipoOcorrencia: string;
  grupo: number;
  comentarios: Array<ComentarioRelatorioFiscalizacaoInterface>;
  onComentar: (_tipoOcorrencia: string, _grupo: number) => void;
  podeAdicionarComentario?: boolean;
};

export const BotaoComentario = ({
  tipoOcorrencia,
  grupo,
  comentarios,
  onComentar,
  podeAdicionarComentario = true,
}: BotaoComentarioType) => {
  const possuiComentarios = comentarios.some(
    (comentario) =>
      comentario.tipo_ocorrencia === tipoOcorrencia &&
      comentario.grupo === grupo,
  );

  if (!possuiComentarios && !podeAdicionarComentario) {
    return null;
  }

  return (
    <div className="botao-comentario">
      <Botao
        texto={possuiComentarios ? "Comentários" : "Comentar"}
        type={BUTTON_TYPE.BUTTON}
        onClick={() => onComentar(tipoOcorrencia, grupo)}
        style={
          possuiComentarios
            ? BUTTON_STYLE.ORANGE_OUTLINE
            : BUTTON_STYLE.GREEN_OUTLINE
        }
      />
    </div>
  );
};
