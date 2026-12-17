import { Field } from "react-final-form";
import InputText from "src/components/Shareable/Input/InputText";
import {
  maxLength,
  minLength,
  numericInteger,
  required,
} from "src/helpers/fieldValidators";
import { composeValidators } from "src/helpers/utilities";

const minLength6 = minLength(6);
const validarNomePrescritor = composeValidators(required, minLength6);
const validarRegistroFuncional = composeValidators(
  required,
  numericInteger,
  maxLength(7),
  minLength(4),
);
export default ({ pertence_a_escola }) => {
  return (
    <section className="row">
      <div className="col-7">
        <Field
          component={InputText}
          label="Nome do Prescritor do laudo (médico, nutricionista, fonoaudiólogo)"
          name="nome_completo_pescritor"
          dataTestId="input-nome-prescritor"
          placeholder="Insira o Nome do Prescritor"
          className="form-control"
          required
          validate={validarNomePrescritor}
          helpText={"Mínimo 6 caracteres"}
          tabindex="2"
          disabled={pertence_a_escola !== true}
        />
      </div>
      <div className="col-5">
        <Field
          component={InputText}
          label="CRM/CRN/CRFa/RMS"
          name="registro_funcional_pescritor"
          dataTestId="input-registro-funcional-prescritor"
          required
          className="form-control"
          helpText={"Tamanho: 4 a 7 caracteres"}
          disabled={pertence_a_escola !== true}
          validate={validarRegistroFuncional}
        />
      </div>
    </section>
  );
};
