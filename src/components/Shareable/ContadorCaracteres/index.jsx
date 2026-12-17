import React from "react";
import "./style.scss";

/**
 * @typedef {Object} ContadorCaracteresProps
 * @property {number} [max]
 * @property {number} [atual]
 */

/**
 * @param {ContadorCaracteresProps} props
 */
export const ContadorCaracteres = (props) => {
  const { max, atual } = props;
  return (
    <div className="contador">
      {atual} / {max}
    </div>
  );
};

export default ContadorCaracteres;
