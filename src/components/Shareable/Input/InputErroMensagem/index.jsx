import "./style.scss";

export const InputErroMensagem = (props) => {
  const { meta, visitedError, dirtyValidation } = props;

  const campoFoiAlterado = () => {
    if (visitedError) return meta.visited;
    if (dirtyValidation) return meta.dirty || meta.touched;
    return meta.touched;
  };
  return (
    <div className="error-or-warning-message">
      {meta &&
        campoFoiAlterado() &&
        ((meta.error && <div className="error-message">{meta.error}</div>) ||
          (meta.warning && (
            <div className="warning-message">{meta.warning}</div>
          )))}
    </div>
  );
};

export default InputErroMensagem;
