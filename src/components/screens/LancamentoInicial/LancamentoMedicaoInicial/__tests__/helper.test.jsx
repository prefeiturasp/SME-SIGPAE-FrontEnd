import {
  avisoContratoMedicaoDividida,
  diaDentroDoPeriodoApontamento,
  editalMedicaoDividida,
  ehIMRDaMedicao,
  ehMedicaoDividida,
  filtrarPorPeriodoApontamento,
  ordenarPorInicioApontamento,
  parseDataApontamento,
  podeFinalizarMedicaoDividida,
  rotuloComEmpresa,
} from "../helper";

describe("parseDataApontamento", () => {
  it("aceita somente o formato da API (DD/MM/AAAA)", () => {
    expect(parseDataApontamento("11/10/2026")).toEqual(new Date(2026, 9, 11));
    expect(parseDataApontamento("2026-10-11")).toBeNull();
    expect(parseDataApontamento("data inválida")).toBeNull();
    expect(parseDataApontamento(null)).toBeNull();
  });
});

const medicaoEmpresaX = {
  uuid: "uuid-x",
  mes: "10",
  ano: "2026",
  eh_medicao_dividida: true,
  terceirizada_responsavel: { uuid: "t-x", nome_fantasia: "EMPRESA X" },
  data_inicio_apontamento: "01/10/2026",
  data_fim_apontamento: "10/10/2026",
};

const medicaoEmpresaY = {
  ...medicaoEmpresaX,
  uuid: "uuid-y",
  terceirizada_responsavel: { uuid: "t-y", nome_fantasia: "EMPRESA Y" },
  data_inicio_apontamento: "11/10/2026",
  data_fim_apontamento: "31/10/2026",
};

const medicaoNormal = {
  uuid: "uuid-normal",
  mes: "10",
  ano: "2026",
  eh_medicao_dividida: false,
  terceirizada_responsavel: null,
  data_inicio_apontamento: "01/10/2026",
  data_fim_apontamento: "31/10/2026",
};

describe("helpers de Medição Inicial dividida", () => {
  it("identifica medição dividida apenas quando a flag é true", () => {
    expect(ehMedicaoDividida(medicaoEmpresaX)).toBe(true);
    expect(ehMedicaoDividida(medicaoNormal)).toBe(false);
    expect(ehMedicaoDividida(null)).toBe(false);
  });

  it("acrescenta o nome fantasia da empresa somente em medição dividida", () => {
    expect(rotuloComEmpresa("Outubro / 2026", medicaoEmpresaX)).toBe(
      "Outubro / 2026 (EMPRESA X)",
    );
    expect(rotuloComEmpresa("Outubro / 2026", medicaoNormal)).toBe(
      "Outubro / 2026",
    );
  });

  it("restringe os dias ao período de apontamento", () => {
    expect(diaDentroDoPeriodoApontamento(medicaoEmpresaX, 1)).toBe(true);
    expect(diaDentroDoPeriodoApontamento(medicaoEmpresaX, "10")).toBe(true);
    expect(diaDentroDoPeriodoApontamento(medicaoEmpresaX, 11)).toBe(false);
    expect(diaDentroDoPeriodoApontamento(medicaoEmpresaY, 10)).toBe(false);
    expect(diaDentroDoPeriodoApontamento(medicaoEmpresaY, "11")).toBe(true);
    expect(diaDentroDoPeriodoApontamento(medicaoEmpresaY, 31)).toBe(true);
  });

  it("não restringe nenhum dia em medição normal", () => {
    expect(diaDentroDoPeriodoApontamento(medicaoNormal, 15)).toBe(true);
    expect(diaDentroDoPeriodoApontamento(undefined, 15)).toBe(true);
  });

  it("libera finalização apenas a partir do dia seguinte ao fim do período", () => {
    expect(
      podeFinalizarMedicaoDividida(
        medicaoEmpresaX,
        new Date(2026, 9, 10, 23, 0),
      ),
    ).toBe(false);
    expect(
      podeFinalizarMedicaoDividida(
        medicaoEmpresaX,
        new Date(2026, 9, 11, 0, 1),
      ),
    ).toBe(true);
    expect(
      podeFinalizarMedicaoDividida(medicaoEmpresaY, new Date(2026, 9, 20)),
    ).toBe(false);
  });

  it("filtra solicitações pelo dia somente em medição dividida", () => {
    const itens = [{ dia: "05" }, { dia: "15" }];
    expect(filtrarPorPeriodoApontamento(itens, medicaoEmpresaX)).toEqual([
      { dia: "05" },
    ]);
    expect(filtrarPorPeriodoApontamento(itens, medicaoEmpresaY)).toEqual([
      { dia: "15" },
    ]);
    expect(filtrarPorPeriodoApontamento(itens, medicaoNormal)).toBe(itens);
  });

  it("ordena as medições pela data de início do apontamento", () => {
    expect(
      ordenarPorInicioApontamento([medicaoEmpresaY, medicaoEmpresaX]).map(
        (m) => m.uuid,
      ),
    ).toEqual(["uuid-x", "uuid-y"]);
  });

  it("monta o aviso de contrato iniciado ou encerrado só em medição dividida", () => {
    const comContrato = (medicao) => ({
      ...medicao,
      terceirizada_responsavel: {
        ...medicao.terceirizada_responsavel,
        numero_contrato: "ABCD1234/2026",
      },
    });

    expect(avisoContratoMedicaoDividida(comContrato(medicaoEmpresaY))).toBe(
      "Contrato ABCD1234/2026 com a empresa EMPRESA Y foi iniciado dia 11/10/2026.",
    );
    expect(avisoContratoMedicaoDividida(comContrato(medicaoEmpresaX))).toBe(
      "Contrato ABCD1234/2026 com a empresa EMPRESA X foi encerrado dia 10/10/2026.",
    );
    expect(avisoContratoMedicaoDividida(medicaoEmpresaY)).toBe(
      "Contrato com a empresa EMPRESA Y foi iniciado dia 11/10/2026.",
    );
    expect(avisoContratoMedicaoDividida(medicaoNormal)).toBeNull();
  });
});

describe("edital e IMR da medição dividida", () => {
  const medicaoDividida = (terceirizada) => ({
    eh_medicao_dividida: true,
    terceirizada_responsavel: {
      uuid: "t-1",
      nome_fantasia: "EMPRESA X",
      numero_contrato: "001/2026",
      ...terceirizada,
    },
  });

  it("usa o edital da empresa da medição dividida quando preenchido", () => {
    const medicao = medicaoDividida({ edital_uuid: "edital-x", eh_imr: true });

    expect(editalMedicaoDividida(medicao)).toBe("edital-x");
    expect(ehIMRDaMedicao(medicao, false)).toBe(true);
    expect(
      ehIMRDaMedicao(
        medicaoDividida({ edital_uuid: "edital-x", eh_imr: false }),
        true,
      ),
    ).toBe(false);
  });

  it("mantém a regra do lote sem edital_uuid ou em medição não dividida", () => {
    const semEdital = medicaoDividida({ edital_uuid: null, eh_imr: false });
    const naoDividida = {
      eh_medicao_dividida: false,
      terceirizada_responsavel: { edital_uuid: "edital-x", eh_imr: false },
    };

    expect(editalMedicaoDividida(semEdital)).toBeNull();
    expect(editalMedicaoDividida(naoDividida)).toBeNull();
    expect(ehIMRDaMedicao(semEdital, true)).toBe(true);
    expect(ehIMRDaMedicao(naoDividida, true)).toBe(true);
  });
});
