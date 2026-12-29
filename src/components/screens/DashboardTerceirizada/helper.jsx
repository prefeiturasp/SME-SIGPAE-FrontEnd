import {
  parseDataHoraBrToMoment,
  comparaObjetosMoment,
} from "src/helpers/utilities";

export const ordenaPorDate = (a, b) => {
  const data_a = parseDataHoraBrToMoment(a.date);
  const data_b = parseDataHoraBrToMoment(b.date);
  return comparaObjetosMoment(data_b, data_a);
};

export const extrairStatusDaSolicitacaoURL = (urlParaSeparar) => {
  let arrayDeStrings = urlParaSeparar.split("/");
  return arrayDeStrings[arrayDeStrings.length - 1];
};
