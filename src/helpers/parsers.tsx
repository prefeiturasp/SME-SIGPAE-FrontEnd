export const stringToBoolean = (str: string): boolean => {
  if (str === "1") return true;
  if (str === "0") return false;
  return undefined;
};

export const booleanToString = (str: boolean): string => {
  if (str === true) return "1";
  if (str === false) return "0";
  return undefined;
};

export const numberToStringDecimal = (num: number) =>
  num?.toString().replace(".", ",");

export const numberToStringDecimalMonetario = (num: number) =>
  num?.toFixed(2).replace(".", ",");

export const stringDecimalToNumber = (str: string) => {
  if (str === "0") return Number(str);
  if (str) return Number(str?.replaceAll(".", "").replace(",", "."));
  return null;
};

export const stringNaoVaziaOuUndefined = (value: string) => {
  let valor = value ? value.toString() : undefined;
  return valor && valor.length > 0 ? valor : undefined;
};
