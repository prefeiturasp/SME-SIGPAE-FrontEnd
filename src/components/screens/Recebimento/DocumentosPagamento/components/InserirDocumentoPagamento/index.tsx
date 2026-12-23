import React from "react";
import { Field } from "react-final-form";
import InputFile from "src/components/Shareable/Input/InputFile";
import { TextArea } from "src/components/Shareable/TextArea/TextArea";
import { DEZ_MB } from "src/constants/shared";
import { textAreaRequired } from "src/helpers/fieldValidators";
import { ArquivoForm } from "src/interfaces/pre_recebimento.interface";
import {
  MENSAGEM_ANEXO_SUCESSO,
  OUTROS_DOCUMENTOS_PAGAMENTO_OPTIONS,
} from "../../constants";

interface Props {
  tipoDocumento: string;
  setFiles(_files: Array<ArquivoForm>): void;
  removeFile: (_index: number) => void;
  resetKey?: number;
}

export const InserirDocumentoPagamento: React.FC<Props> = ({
  tipoDocumento,
  setFiles,
  removeFile,
  resetKey = 0,
}) => {
  const titulo = OUTROS_DOCUMENTOS_PAGAMENTO_OPTIONS.find(
    (obj) => obj.value === tipoDocumento,
  )?.label;

  return (
    <div
      className="bloco-outro-documento mt-3"
      data-testid={`bloco-documento-${tipoDocumento}`}
    >
      {titulo && (
        <div className="row" data-testid="documento-titulo-section">
          <div className="col">
            <div className="subtitulo mb-1" data-testid="documento-titulo">
              <span className="asterisco">* </span>
              {titulo}
            </div>
          </div>
        </div>
      )}

      {tipoDocumento === "OUTROS" && (
        <div className="mt-1 mb-2" data-testid="descricao-documento-section">
          <Field
            component={TextArea}
            label="Descrição dos Documentos"
            name="descricao_documento"
            dataTestId="descricao-documentos"
            placeholder="Informe a descrição dos documentos."
            required
            validate={textAreaRequired}
          />
        </div>
      )}

      <div className="row" data-testid="upload-section">
        <Field
          key={`${tipoDocumento}-${resetKey}`}
          component={InputFile}
          className="inputfile"
          dataTestId={`input-file-${tipoDocumento}`}
          texto="Anexar Documentos"
          name={`files_${tipoDocumento}`}
          accept=".pdf,.png,.jpg,.jpeg"
          setFiles={setFiles}
          removeFile={removeFile}
          toastSuccess={MENSAGEM_ANEXO_SUCESSO}
          alignLeft
          multiple={true}
          limiteTamanho={DEZ_MB}
          concatenarNovosArquivos={true}
        />

        <label className="col-12 label-imagem" data-testid="label-arquivo">
          <span className="red">*Campo Obrigatório: </span>
          Envie um ou mais arquivos nos formatos: PDF, PNG, JPG ou JPEG, com até
          10 MB por arquivo.
        </label>
      </div>
    </div>
  );
};

export default InserirDocumentoPagamento;
