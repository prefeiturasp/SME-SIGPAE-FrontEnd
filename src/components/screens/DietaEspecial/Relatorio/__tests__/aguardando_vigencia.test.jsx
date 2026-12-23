import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import Relatorio from "../";
import {
  respostaApiCancelamentoporDataTermino,
  alergiasIntolerantes,
  motivosNegacao,
  classificacoesDieta,
  listaProtocolosLiberados,
  alimentos,
  solicitacoesDietaEspecial,
  protocoloPadraoDietaEspecial,
  solicitacoesDietaEspecialDoAluno,
} from "../dados";
import { API_URL } from "src/constants/config";
import mock from "src/services/_mock";
import { VISAO, PERFIL } from "src/constants/shared";
import { MemoryRouter } from "react-router-dom";

const payload = {
  ...respostaApiCancelamentoporDataTermino(),
  status_solicitacao: "CODAE_AUTORIZADO",
  tipo_solicitacao: "ALTERACAO_UE",
};

const server = setupServer(
  http.get(`${API_URL}/solicitacoes-dieta-especial/${payload.uuid}/`, () => {
    return HttpResponse.json(payload);
  }),
  http.get(`${API_URL}/motivos-negacao/`, () => {
    return HttpResponse.json(motivosNegacao());
  }),
  http.get(`${API_URL}/alergias-intolerancias/`, () => {
    return HttpResponse.json(alergiasIntolerantes());
  }),
  http.get(`${API_URL}/classificacoes-dieta/`, () => {
    return HttpResponse.json(classificacoesDieta());
  }),
  http.get(
    `${API_URL}/protocolo-padrao-dieta-especial/lista-protocolos-liberados/`,
    () => {
      return HttpResponse.json(listaProtocolosLiberados());
    },
  ),
  http.get(`${API_URL}/alimentos/`, () => {
    return HttpResponse.json(alimentos());
  }),
  http.get(`${API_URL}/solicitacoes-dieta-especial/`, () => {
    return HttpResponse.json(solicitacoesDietaEspecial());
  }),
  http.get(
    `${API_URL}/protocolo-padrao-dieta-especial/${payload.protocolo_padrao}/`,
    () => {
      return HttpResponse.json(protocoloPadraoDietaEspecial());
    },
  ),
);

beforeAll(() => server.listen());
beforeEach(() => {
  mock
    .onGet(`${API_URL}/solicitacoes-dieta-especial/${payload.uuid}/`)
    .reply(200, payload);
  mock
    .onGet(
      `${API_URL}/solicitacoes-dieta-especial/solicitacoes-aluno/${payload.aluno.codigo_eol}/`,
    )
    .reply(200, solicitacoesDietaEspecialDoAluno());
});
afterEach(() => server.resetHandlers());
afterAll(() => {
  server.close();
  return new Promise((resolve) => setTimeout(resolve, 0));
});

test("Relatório Aguardando Vigência -  visão Terceirizada", async () => {
  const search = `?uuid=${payload.uuid}&ehInclusaoContinua=false&card=aguardando-inicio-vigencia`;
  window.history.pushState({}, "", search);

  const mockPdfBlob = new Blob(["mocked PDF content"], {
    type: "application/pdf",
  });
  global.URL.createObjectURL = jest.fn(() => "mock-url");
  mock
    .onGet(/\/solicitacoes-dieta-especial\/[^/]+\/protocolo\//)
    .reply(200, mockPdfBlob);

  mock
    .onGet(`/protocolo-padrao-dieta-especial/${payload.protocolo_padrao}/`)
    .reply(200, protocoloPadraoDietaEspecial());

  render(
    <MemoryRouter
      initialEntries={[{ pathname: "/", search: search }]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Relatorio visao={VISAO.TERCEIRIZADA} />
    </MemoryRouter>,
  );
  localStorage.setItem("tipo_perfil", PERFIL.ADMINISTRADOR_EMPRESA);
  await waitFor(() => {
    expect(
      screen.getByText(/dieta especial - Autorizada/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /histórico/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Motivo")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Justificativa da Negação"),
    ).not.toBeInTheDocument();

    expect(screen.getByText(/dados do aluno/i)).toBeInTheDocument();
    expect(screen.getByText(/código eol do aluno/i)).toBeInTheDocument();
    expect(screen.getByText(/data de nascimento/i)).toBeInTheDocument();
    expect(screen.getByText(/nome completo do aluno/i)).toBeInTheDocument();
    expect(screen.getByText(/Dados da Escola de Destino/i)).toBeInTheDocument();
    expect(
      screen.getByText(/dados da escola solicitante/i),
    ).toBeInTheDocument();

    expect(screen.getAllByText("Nome")).toHaveLength(2);
    expect(screen.getAllByText("Telefone")).toHaveLength(2);
    expect(screen.getAllByText("E-mail")).toHaveLength(2);
    expect(screen.getAllByText("DRE")).toHaveLength(2);
    expect(screen.getAllByText("Lote")).toHaveLength(2);
    expect(screen.getAllByText("Tipo de Gestão")).toHaveLength(2);

    expect(screen.getAllByText(/Observações/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Motivo da alteração")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("Dieta Especial - Recreio nas Férias"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("observação").length).toBeGreaterThan(0);

    const textoProtocolo = screen.getAllByText("Gerar Protocolo");
    const buttonGerarProtocolo = textoProtocolo[0].closest("button");
    expect(textoProtocolo).toHaveLength(1);
    expect(buttonGerarProtocolo).toBeInTheDocument();
    fireEvent.click(buttonGerarProtocolo);

    const textoConferencia = screen.getAllByText("Marcar Conferência");
    const buttonMarcarConferencia = textoConferencia[0].closest("button");
    expect(textoConferencia).toHaveLength(1);
    expect(buttonMarcarConferencia).toBeInTheDocument();
    fireEvent.click(buttonMarcarConferencia);
  });
});
