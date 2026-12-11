import { createContext, useContext, useEffect, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  api,
  AUTH_KEYS,
  definirCallbackSessaoExpirada,
} from "../utils/conexaoAxios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [carregandoSessao, setCarregandoSessao] = useState(true);

  // Função de Logout (revoga o refreshToken no backend quando possível e limpa o dispositivo)
  const sair = async (forcarLocal = false) => {
    const ehForcadoLocal = forcarLocal === true;

    if (!ehForcadoLocal) {
      try {
        const refreshToken = await AsyncStorage.getItem("refreshToken");
        if (refreshToken) {
          await api.post("/logout", { refreshToken });
        }
      } catch {
        // Se estiver sem internet, prossegue com a limpeza local normalmente
      }
    }

    await AsyncStorage.multiRemove(AUTH_KEYS);
    setUsuario(null);
  };

  // Carrega a sessão salva localmente ao abrir o app ou voltar ao primeiro plano
  const carregarSessaoLocal = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const nome = await AsyncStorage.getItem("nomeUsuario");
      const id = await AsyncStorage.getItem("idUsuario");
      const nivelAcesso = await AsyncStorage.getItem("nivelAcesso");

      if (token && id) {
        setUsuario({
          id: Number(id),
          nome,
          nivelAcesso,
          token,
        });
      } else {
        setUsuario(null);
      }
    } catch (e) {
      console.error("Erro ao restaurar sessão do storage:", e);
    } finally {
      setCarregandoSessao(false);
    }
  };

  useEffect(() => {
    carregarSessaoLocal();

    // Registra callback global caso o refresh token de 7 dias expire ou seja revogado
    definirCallbackSessaoExpirada(() => sair(true));

    // Sincroniza estado caso uma tarefa em background tenha atualizado/limpado o token
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active") {
        carregarSessaoLocal();
      }
    });

    return () => subscription.remove();
  }, []);

  // Salva os dados retornados por POST /login
  const login = async (credenciais) => {
    const token = credenciais?.token;
    const refreshToken =
      credenciais?.refreshToken || credenciais?.refresh_token;
    const dadosUsuario = credenciais?.usuario || {};

    if (token) await AsyncStorage.setItem("token", token);
    if (refreshToken) await AsyncStorage.setItem("refreshToken", refreshToken);
    if (dadosUsuario.nome)
      await AsyncStorage.setItem("nomeUsuario", dadosUsuario.nome);
    if (dadosUsuario.id)
      await AsyncStorage.setItem("idUsuario", String(dadosUsuario.id));
    if (dadosUsuario.nivelAcesso)
      await AsyncStorage.setItem("nivelAcesso", dadosUsuario.nivelAcesso);

    setUsuario({
      id: dadosUsuario.id,
      nome: dadosUsuario.nome,
      nivelAcesso: dadosUsuario.nivelAcesso,
      token,
    });
  };

  return (
    <AuthContext.Provider
      value={{ usuario, carregandoSessao, login, sair }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const usarAuth = () => useContext(AuthContext);
