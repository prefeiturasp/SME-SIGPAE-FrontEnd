import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ModalHistorico from "src/components/Shareable/ModalHistorico";
import {
  medicaoInicialExportarOcorrenciasPDF,
  medicaoInicialExportarOcorrenciasXLSX,
} from "src/services/relatorios";

jest.mock("src/services/relatorios", () => ({
  documentoAnaliseSensorial: jest.fn(),
  medicaoInicialExportarOcorrenciasPDF: jest.fn(),
  medicaoInicialExportarOcorrenciasXLSX: jest.fn(),
}));

const criarRegistro = (status: string, data: string, nome: string) => ({
  status_evento_explicacao: status,
  tipo_solicitacao_explicacao: "Solicitação de medição inicial",
  criado_em: data,
  justificativa: "",
  resposta_sim_nao: false,
  usuario: {
    nome: "Diretor de Teste",
    tipo_usuario: "escola",
    registro_funcional: "1234567",
  },
  anexos: [
    {
      nome: `${nome}.pdf`,
      arquivo_url: `http://localhost:8000/media/${nome}.pdf`,
    },
    {
      nome: `${nome}.xlsx`,
      arquivo_url: `http://localhost:8000/media/${nome}.xlsx`,
    },
  ],
});

describe("Anexos da medição no histórico", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each(["Corrigido para DRE", "Corrigido para CODAE"])(
    "consulta os anexos de cada registro após %s",
    (status) => {
      const envio = criarRegistro(
        "Enviado pela UE",
        "01/10/2026 10:00:00",
        "envio",
      );
      const correcao = criarRegistro(status, "05/10/2026 14:00:00", "correcao");
      const logs = [envio, correcao];

      render(
        <MemoryRouter>
          <ModalHistorico
            visible={true}
            onOk={jest.fn()}
            onCancel={jest.fn()}
            logs={logs}
            getHistorico={() => logs}
          />
        </MemoryRouter>,
      );

      fireEvent.click(screen.getByTestId("log-item-1"));
      fireEvent.click(screen.getByRole("button", { name: "Formulário PDF" }));
      fireEvent.click(screen.getByRole("button", { name: "Formulário Excel" }));

      expect(medicaoInicialExportarOcorrenciasPDF).toHaveBeenNthCalledWith(
        1,
        correcao.anexos[0].arquivo_url,
      );
      expect(medicaoInicialExportarOcorrenciasXLSX).toHaveBeenNthCalledWith(
        1,
        correcao.anexos[1].arquivo_url,
        correcao.anexos[1].nome,
      );

      fireEvent.click(screen.getByTestId("log-item-0"));
      fireEvent.click(screen.getByRole("button", { name: "Formulário PDF" }));
      fireEvent.click(screen.getByRole("button", { name: "Formulário Excel" }));

      expect(medicaoInicialExportarOcorrenciasPDF).toHaveBeenNthCalledWith(
        2,
        envio.anexos[0].arquivo_url,
      );
      expect(medicaoInicialExportarOcorrenciasXLSX).toHaveBeenNthCalledWith(
        2,
        envio.anexos[1].arquivo_url,
        envio.anexos[1].nome,
      );
    },
  );
});
