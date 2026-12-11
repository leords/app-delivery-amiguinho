import { api } from "../../src/utils/conexaoAxios";

export const authLogin = async (credenciais) => {
  try {
    const resposta = await api.post("/login", credenciais);
    return resposta.data;
  } catch (error) {
    if (error.response) {
      throw new Error(
        error.response.data?.erro?.mensagem ||
          error.response.data?.mensagem ||
          "Usuário ou senha inválidos"
      );
    }

    if (error.request) {
      throw new Error("Servidor não respondeu. Verifique sua conexão.");
    }

    throw new Error(error.message || "Erro ao realizar login");
  }
};
