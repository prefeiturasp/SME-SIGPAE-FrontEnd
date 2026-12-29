import React from "react";
import { Field } from "react-final-form";
import { InputText } from "src/components/Shareable/Input/InputText";
import { required } from "src/helpers/fieldValidators";

type CampoNumericoType = {
  titulo: string;
  name: string;
  somenteLeitura: boolean;
  erroQuantidade?: string;
};

export const CampoNumerico = ({ ...props }: CampoNumericoType) => {
  const { titulo, name, somenteLeitura, erroQuantidade } = props;

  return (
    <>
      <Field
        component={InputText}
        label={titulo}
        name={name}
        type="number"
        min={0}
        required
        validate={required}
        disabled={somenteLeitura}
        className={erroQuantidade ? "invalid-field" : undefined}
      />
      {erroQuantidade && (
        <div className="error-or-warning-message">
          <div className="error-message">{erroQuantidade}</div>
        </div>
      )}
    </>
  );
};
