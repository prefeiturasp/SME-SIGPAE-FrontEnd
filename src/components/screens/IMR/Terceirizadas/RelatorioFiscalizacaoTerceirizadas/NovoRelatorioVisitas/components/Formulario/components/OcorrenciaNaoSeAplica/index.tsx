import React from "react";
import { Field } from "react-final-form";
import { TextArea } from "src/components/Shareable/TextArea/TextArea";
import {
  ComentarioRelatorioFiscalizacaoInterface,
  TipoOcorrenciaInterface,
} from "src/interfaces/imr.interface";
import { BotaoComentario } from "../BotaoComentario";

type OcorrenciaNaoSeAplicaType = {
  tipoOcorrencia: TipoOcorrenciaInterface;
  somenteLeitura: boolean;
  exibirComentarios?: boolean;
  podeAdicionarComentario?: boolean;
  comentarios?: Array<ComentarioRelatorioFiscalizacaoInterface>;
  onComentar?: (_tipoOcorrencia: string, _grupo: number) => void;
};

export const OcorrenciaNaoSeAplica = ({
  ...props
}: OcorrenciaNaoSeAplicaType) => {
  const {
    tipoOcorrencia,
    somenteLeitura,
    exibirComentarios = false,
    podeAdicionarComentario = true,
    comentarios = [],
    onComentar = () => undefined,
  } = props;
  return (
    <tr>
      <td className="p-3" colSpan={2}>
        <Field
          component={TextArea}
          label="Descrição"
          name={`descricao_${tipoOcorrencia.uuid}`}
          placeholder="Descreva as observações"
          height="100"
          disabled={somenteLeitura}
        />
        {exibirComentarios && (
          <BotaoComentario
            tipoOcorrencia={tipoOcorrencia.uuid}
            grupo={1}
            comentarios={comentarios}
            onComentar={onComentar}
            podeAdicionarComentario={podeAdicionarComentario}
          />
        )}
      </td>
    </tr>
  );
};
