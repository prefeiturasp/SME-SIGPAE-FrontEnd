import React from "react";
import "../style.scss";
import { Tooltip } from "antd";

/**
 * @typedef {Object} TooltipIconeProps
 * @property {string} [tooltipText]
 * @property {string} [icone]
 */

/**
 * @param {TooltipIconeProps} props
 */
export const TooltipIcone = (props) => {
  const { tooltipText = "", icone = "fa-question-circle" } = props;
  const iconeClass = "fas " + icone;
  return (
    <Tooltip title={tooltipText}>
      &nbsp;
      <i className={iconeClass} />
    </Tooltip>
  );
};

export default TooltipIcone;
