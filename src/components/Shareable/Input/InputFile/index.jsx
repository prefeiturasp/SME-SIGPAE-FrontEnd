import React, {
  useState,
  useEffect,
  useRef,
  forwardRef,
  useImperativeHandle,
} from "react";
import { InputErroMensagem } from "../InputErroMensagem";
import { HelpText } from "../../../Shareable/HelpText";
import "./style.scss";
import Botao from "../../Botao";
import { BUTTON_STYLE, BUTTON_ICON, BUTTON_TYPE } from "../../Botao/constants";
import { readerFile, openFile } from "./helper";
import { toastSuccess, toastError } from "../../Toast/dialogs";
import { truncarString } from "../../../../helpers/utilities";
import { DEZ_MB, VINTE_CINCO_MB } from "../../../../constants/shared";

const EXTENSOES_PADRAO = [
  "doc",
  "docx",
  "png",
  "pdf",
  "jpg",
  "jpeg",
  "xlsx",
  "xls",
  "xlsm",
];
const EXTENSOES_PLANILHA = ["xls", "xlsx", "xlsm"];

const obterListaExtensoes = (accept) => {
  if (!accept) {
    return EXTENSOES_PADRAO;
  }
  const acceptLower = accept.toLowerCase();
  return EXTENSOES_PADRAO.filter((ext) => acceptLower.includes(ext));
};

const validarArquivoPlanilhaMedicao = (file, extensao, hasPDF, hasXLS) => {
  let valido = true;
  if (extensao === "pdf" && hasPDF) {
    toastError("Já existe um arquivo PDF anexado.");
    valido = false;
  } else if (EXTENSOES_PLANILHA.includes(extensao) && hasXLS) {
    toastError("Já existe uma planilha anexada.");
    valido = false;
  }
  if (!["xls", "xlsx", "xlsm", "pdf"].includes(extensao)) {
    toastError(`Extensão do arquivo não suportada: ${extensao}`);
    return false;
  }
  if (extensao === "pdf" && file.size > DEZ_MB) {
    toastError("Tamanho máximo: 10MB");
    return false;
  }
  if (EXTENSOES_PLANILHA.includes(extensao) && file.size > VINTE_CINCO_MB) {
    toastError("Tamanho máximo: 25MB");
    return false;
  }
  return valido;
};

const validarArquivoGenerico = (
  file,
  extensao,
  listaExtensoes,
  limiteTamanho,
) => {
  if (!listaExtensoes.includes(extensao)) {
    toastError(`Extensão do arquivo não suportada: ${extensao.toUpperCase()}`);
    return false;
  }
  if (limiteTamanho && file.size > limiteTamanho) {
    toastError(
      `Arquivo superior a ${Math.floor(
        limiteTamanho / 10 ** 6,
      )}MB, não é possível fazer o upload`,
    );
    return false;
  }
  if (extensao === "pdf" && file.size > DEZ_MB) {
    toastError("Arquivo PDF superior a 10MB, não é possível fazer o upload");
    return false;
  }
  if (EXTENSOES_PLANILHA.includes(extensao) && file.size > VINTE_CINCO_MB) {
    toastError(
      "Arquivo de planilha superior a 25MB, não é possível fazer o upload",
    );
    return false;
  }
  return true;
};

/**
 * @typedef {Object} InputFileProps
 * @property {string} [accept]
 * @property {boolean} [alignLeft]
 * @property {string} [className]
 * @property {string} [customHelpTextClassName]
 * @property {boolean} [concatenarNovosArquivos]
 * @property {number} [quantidadeMaximaArquivos]
 * @property {boolean} [permiteExcluir]
 * @property {Function} [onAbrirArquivo]
 * @property {string} [iconeRemover]
 * @property {boolean} [multiple]
 * @property {boolean} [disabled]
 * @property {boolean} [esconderAsterisco]
 * @property {string} [helpText]
 * @property {Object} [input]
 * @property {string} [label]
 * @property {string} [labelClassName]
 * @property {Object} [meta]
 * @property {string} [name]
 * @property {string} [nomeNovoArquivo]
 * @property {string} [placeholder]
 * @property {boolean} [required]
 * @property {string} [type]
 * @property {Object} [validationFile]
 */

/**
 * @param {InputFileProps} props
 */
const InputFile = forwardRef((props, ref) => {
  const [files, setFiles] = useState(props.arquivosPreCarregados || []);

  useEffect(() => {
    if (props.arquivosPreCarregados && props.arquivosPreCarregados.length > 0) {
      setFiles(props.arquivosPreCarregados);
    }
  }, [props.arquivosPreCarregados]);

  useImperativeHandle(ref, () => ({
    setFiles: (newFiles) => {
      setFiles(newFiles);
    },
    ...(ref?.current || {}),
  }));

  const inputRef = useRef(null);

  useEffect(() => {
    if (props.submitted) {
      setFiles([]);
    }
  }, [props.submitted]);

  const deleteFile = (index) => {
    if (props.permiteExcluir === false) {
      return;
    }

    let newFiles = [...files];
    newFiles.splice(index, 1);
    props.removeFile(index);
    setFiles(newFiles);
    inputRef.current.value = "";
  };

  const onInputChange = async (event) => {
    const lista_extensoes = obterListaExtensoes(props.accept);
    const arquivosSelecionados = Array.from(event.target.files || []);
    const QUANTIDADE_ARQUIVOS = arquivosSelecionados.length;

    if (!QUANTIDADE_ARQUIVOS) {
      return;
    }

    const quantidadeAtual = props.concatenarNovosArquivos ? files.length : 0;
    const quantidadeTotal = quantidadeAtual + QUANTIDADE_ARQUIVOS;

    if (
      props.quantidadeMaximaArquivos !== undefined &&
      quantidadeTotal > props.quantidadeMaximaArquivos
    ) {
      toastError(
        `Quantidade máxima de arquivos: ${props.quantidadeMaximaArquivos}`,
      );
      event.target.value = "";
      return;
    }

    const hasPDF = files.some((file) => file.nome.includes("pdf"));
    const hasXLS = files.some(
      (file) =>
        file.base64.includes("spreadsheetml") ||
        file.base64.includes("application/vnd.ms-excel"),
    );

    let arquivosParaLer = [];
    if (props.ehPlanilhaMedicaoInicial) {
      let valido = true;
      arquivosSelecionados.forEach((file) => {
        const nameParts = file.name.split(".");
        const extensao = nameParts[nameParts.length - 1].toLowerCase();
        if (!validarArquivoPlanilhaMedicao(file, extensao, hasPDF, hasXLS)) {
          valido = false;
        }
      });
      if (valido) {
        arquivosParaLer = arquivosSelecionados;
      }
    } else {
      arquivosParaLer = arquivosSelecionados.filter((file) => {
        const nameParts = file.name.split(".");
        const extensao = nameParts[nameParts.length - 1].toLowerCase();
        return validarArquivoGenerico(
          file,
          extensao,
          lista_extensoes,
          props.limiteTamanho,
        );
      });
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }

    if (arquivosParaLer.length > 0) {
      let localFiles = [];
      arquivosParaLer.forEach((file) => {
        readerFile(file)
          .then((anexo) => {
            localFiles.push({
              nome: props.nomeNovoArquivo || file.name,
              arquivo: anexo.arquivo,
              base64: anexo.arquivo,
            });
          })
          .then(() => {
            if (localFiles.length === arquivosParaLer.length) {
              toastSuccess(
                props.toastSuccess || "Laudo(s) incluso(s) com sucesso",
              );
              const arquivosFinais = props.concatenarNovosArquivos
                ? [...files, ...localFiles]
                : localFiles;
              props.setFiles(arquivosFinais);
              setFiles(arquivosFinais);
            }
          });
      });
    }
  };

  const {
    accept = "",
    alignLeft,
    className = "",
    customHelpTextClassName = "",
    disabled = false,
    permiteExcluir = true,
    onAbrirArquivo = openFile,
    iconeRemover,
    multiple,
    helpText = "",
    icone,
    input = {},
    meta = {},
    name = "",
    required = false,
    title,
    texto,
    ehPlanilhaMedicaoInicial,
    validationFile = { touched: false },
    dataTestId,
  } = props;

  return (
    <>
      <div
        className={`${
          ehPlanilhaMedicaoInicial ? "mt-3 ms-3 col-4" : "col-12"
        } input input-file ${alignLeft && "align-left"} ${icone && "icon"}`}
      >
        <Botao
          className="upload-button"
          onClick={() => inputRef.current && inputRef.current.click()}
          htmlFor={name}
          texto={texto}
          style={
            ehPlanilhaMedicaoInicial
              ? BUTTON_STYLE.GREEN
              : BUTTON_STYLE.GREEN_OUTLINE
          }
          icon={
            ehPlanilhaMedicaoInicial
              ? BUTTON_ICON.PAPER_CLIP
              : BUTTON_ICON.ATTACH
          }
          type={BUTTON_TYPE.BUTTON}
          disabled={disabled}
        />
        <InputErroMensagem meta={meta} />
        {ehPlanilhaMedicaoInicial &&
          validationFile.touched &&
          !validationFile.xls && (
            <div className="error-or-warning-message">
              <div className="error-message">
                Falta anexar o arquivo em Excel
              </div>
            </div>
          )}
        {ehPlanilhaMedicaoInicial &&
          validationFile.touched &&
          !validationFile.pdf && (
            <div className="error-or-warning-message">
              <div className="error-message">Falta anexar o arquivo em PDF</div>
            </div>
          )}
      </div>
      <div
        className={`${
          ehPlanilhaMedicaoInicial ? "mt-3 col-7" : "col-12"
        } input input-file ${alignLeft && "align-left"} ${icone && "icon"}`}
      >
        <HelpText
          helpText={helpText}
          customHelpTextClassName={customHelpTextClassName}
        />
      </div>
      <div
        className={`col-12 input input-file ${alignLeft && "align-left"} ${
          icone && "icon"
        }`}
      >
        {files.map((file, key) => {
          return (
            <div className="file-div" key={key}>
              <div className="file-name-container">
                <i className="fas fa-paperclip" />
                <span
                  onClick={() => onAbrirArquivo(file)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onAbrirArquivo(file);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Abrir anexo ${file.nome}`}
                  className="file-name"
                >
                  {truncarString(file.nome, 40)}
                </span>
                {permiteExcluir && (
                  <i
                    onClick={() => deleteFile(key)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        deleteFile(key);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Remover anexo ${file.nome}`}
                    data-testid={`delete-file-${key}`}
                    className={`fas ${
                      iconeRemover ||
                      (ehPlanilhaMedicaoInicial ? "fa-times" : "fa-trash-alt")
                    } exclude-icon`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div
        className={`col-12 input input-file ${alignLeft && "align-left"} ${
          icone && "icon"
        }`}
      >
        <input
          {...input}
          accept={accept}
          ref={inputRef}
          className={`form-control ${className} ${
            meta &&
            meta.touched &&
            (meta.error || meta.warning) &&
            "invalid-field"
          }`}
          data-testid={dataTestId}
          disabled={disabled}
          name={name}
          onChange={(event) => onInputChange(event)}
          data-cy={input.name}
          required={required}
          type="file"
          multiple={
            ehPlanilhaMedicaoInicial ? true : (multiple ?? input.multiple)
          }
          title={title}
        />
      </div>
    </>
  );
});

InputFile.defaultProps = {
  accept: "",
  className: "",
  customHelpTextClassName: "",
  concatenarNovosArquivos: false,
  disabled: false,
  esconderAsterisco: false,
  helpText: "",
  input: {},
  label: "",
  labelClassName: "",
  meta: {},
  name: "",
  placeholder: "",
  required: false,
  type: "text",
  validationFile: { touched: false },
};

export default InputFile;
