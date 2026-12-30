import React from "react";
import { Field } from "react-final-form";
import "./style.scss";

interface CheckboxPeriodoProps {
  name: string;
  nomePeriodo: string;
  onAlternar: () => void;
}

export const CheckboxPeriodo = ({
  name,
  nomePeriodo,
  onAlternar,
}: CheckboxPeriodoProps) => {
  const alternarComEnter = (event: React.KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onAlternar();
    }
  };

  return (
    <label htmlFor={name} className="checkbox-periodo">
      <Field
        component="input"
        type="checkbox"
        id={name}
        name={name}
        aria-label={nomePeriodo}
        onChange={onAlternar}
        onKeyDown={alternarComEnter}
      />
      <span className="checkbox-custom" data-cy={`checkbox-${nomePeriodo}`} />
    </label>
  );
};
