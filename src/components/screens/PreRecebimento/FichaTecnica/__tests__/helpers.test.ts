import { buscaCEP } from "../helpers";

describe("buscaCEP (FichaTecnica/helpers)", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("preenche o endereço e desabilita o campo de forma imutável quando o CEP é válido", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      json: async () => ({
        bairro: "Centro",
        localidade: "São Paulo",
        logradouro: "Praça da Sé",
        uf: "SP",
      }),
    });

    const values: Record<string, any> = {};
    let estadoAtual = [false, false];
    const setDesabilitaEndereco = jest.fn((atualizador: any) => {
      estadoAtual =
        typeof atualizador === "function"
          ? atualizador(estadoAtual)
          : atualizador;
    });
    const estadoInicial = estadoAtual;

    await buscaCEP("01001-000", values, setDesabilitaEndereco, "1");

    expect(global.fetch).toHaveBeenCalledWith(
      "https://viacep.com.br/ws/01001-000/json/",
    );
    expect(values.bairro_fabricante_1).toBe("Centro");
    expect(values.cidade_fabricante_1).toBe("São Paulo");
    expect(values.endereco_fabricante_1).toBe("Praça da Sé");
    expect(values.estado_fabricante_1).toBe("SP");
    expect(estadoAtual).toEqual([false, true]);
    expect(estadoAtual).not.toBe(estadoInicial);
    expect(estadoInicial).toEqual([false, false]);
  });

  it("mantém o campo habilitado quando a API do CEP retorna erro lógico", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      json: async () => ({ erro: true }),
    });

    const values: Record<string, any> = {};
    let estadoAtual = [true];
    const setDesabilitaEndereco = jest.fn((atualizador: any) => {
      estadoAtual =
        typeof atualizador === "function"
          ? atualizador(estadoAtual)
          : atualizador;
    });

    await buscaCEP("99999-999", values, setDesabilitaEndereco, "0");

    expect(values.endereco_fabricante_0).toBeUndefined();
    expect(estadoAtual).toEqual([false]);
  });

  it("mantém o campo habilitado quando ocorre falha de rede na busca do CEP", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("Falha de rede"));

    const values: Record<string, any> = {};
    let estadoAtual = [true];
    const setDesabilitaEndereco = jest.fn((atualizador: any) => {
      estadoAtual =
        typeof atualizador === "function"
          ? atualizador(estadoAtual)
          : atualizador;
    });

    await buscaCEP("01001-000", values, setDesabilitaEndereco, "0");

    expect(values.endereco_fabricante_0).toBeUndefined();
    expect(estadoAtual).toEqual([false]);
  });
});
