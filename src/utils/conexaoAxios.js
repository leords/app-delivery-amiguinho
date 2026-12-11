import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axiosRetry from "axios-retry";

function getBaseURL() {
  const servidor = process.env.EXPO_PUBLIC_API_URL;
  return (servidor || "https://api.amigaodistribuidora.com.br").replace(/\/+$/, "");
}

export const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Retentativa automática para quedas momentâneas de rede na rua
axiosRetry(api, {
  retries: 2,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) =>
    axiosRetry.isNetworkError(error) || axiosRetry.isRetryableError(error),
});

// Helper compatível com AxiosHeaders (Axios v1+) e objetos comuns
const aplicarTokenNoHeader = (headers, token) => {
  if (!headers) return;
  if (typeof headers.set === "function") {
    headers.set("Authorization", `Bearer ${token}`);
  } else {
    headers["Authorization"] = `Bearer ${token}`;
  }
};

// Chaves utilizadas no AsyncStorage
export const AUTH_KEYS = [
  "token",
  "refreshToken",
  "nomeUsuario",
  "idUsuario",
  "nivelAcesso",
];

// ==========================================
// 1. INTERCEPTOR DE REQUEST (Injeta o Token)
// ==========================================
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem("token");
    if (token) {
      if (!config.headers) {
        config.headers = {};
      }
      aplicarTokenNoHeader(config.headers, token);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ==========================================
// 2. INTERCEPTOR DE RESPONSE (Refresh em Background)
// ==========================================
let isRefreshing = false;
let filaRequisicoes = [];

const processarFila = (erro, token = null) => {
  filaRequisicoes.forEach((promessa) => {
    if (erro) {
      promessa.reject(erro);
    } else {
      promessa.resolve(token);
    }
  });
  filaRequisicoes = [];
};

// Callback registrado pelo AuthContext para redirecionar ao Login se o refresh expirar
let onSessaoExpirada = () => {};
export const definirCallbackSessaoExpirada = (callback) => {
  onSessaoExpirada = callback;
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Erro de rede / timeout (sem response do servidor): preserva sessão e repassa erro
    if (!error.response || !originalRequest) {
      return Promise.reject(error);
    }

    const statusInvalido = error.response.status === 401;
    const jaTentouRenovar = originalRequest._retryAuth;
    const ehRotaDeAuth =
      originalRequest.url?.includes("/login") ||
      originalRequest.url?.includes("/refresh-token") ||
      originalRequest.url?.includes("/logout");

    if (statusInvalido && !jaTentouRenovar && !ehRotaDeAuth) {
      originalRequest._retryAuth = true;

      // Se já existe um refresh acontecendo, coloca esta requisição na fila
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          filaRequisicoes.push({ resolve, reject });
        })
          .then((novoToken) => {
            aplicarTokenNoHeader(originalRequest.headers, novoToken);
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      isRefreshing = true;

      try {
        const storedRefreshToken = await AsyncStorage.getItem("refreshToken");
        if (!storedRefreshToken) {
          const erroSemRefresh = new Error("Refresh token não encontrado no dispositivo");
          erroSemRefresh.response = { status: 401 };
          throw erroSemRefresh;
        }

        // Usa axios puro para não passar pelos interceptors da instância `api`
        const { data } = await axios.post(
          `${getBaseURL()}/refresh-token`,
          { refreshToken: storedRefreshToken },
          { timeout: 15000 }
        );

        if (!data?.token) {
          throw new Error("Novo token não retornado pelo servidor");
        }

        const novoAccessToken = data.token;

        // Atualiza APENAS o Access Token; mantém o refreshToken original (7 dias)
        await AsyncStorage.setItem("token", novoAccessToken);

        // Libera e reexecuta todas as requisições que estavam na fila
        processarFila(null, novoAccessToken);

        // Reexecuta a requisição original com o novo token
        aplicarTokenNoHeader(originalRequest.headers, novoAccessToken);
        return api(originalRequest);
      } catch (refreshError) {
        processarFila(refreshError, null);

        // Só desloga se o servidor rejeitar explicitamente (401/403) ou não houver refreshToken.
        // Se for falha de rede/timeout (!refreshError.response), mantém a sessão local!
        const statusErro = refreshError.response?.status;
        const sessaoRealmenteInvalida = statusErro === 401 || statusErro === 403;

        if (sessaoRealmenteInvalida) {
          await AsyncStorage.multiRemove(AUTH_KEYS);
          if (typeof onSessaoExpirada === "function") {
            onSessaoExpirada();
          }
        }

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
