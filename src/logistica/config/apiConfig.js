// src/logistica/config/apiConfig.js
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Módulo de configuração e autenticação para as duas APIs do ecossistema:
 * 1. API_PRINCIPAL_URL: Cargas do dia, baixas comerciais e atualização de GPS de clientes.
 * 2. API_LOGISTICA_URL: Telemetria de rotas, ingestão de GPS em lotes e eventos de entrega.
 */

// URLs padrão configuráveis via variáveis de ambiente Expo (EXPO_PUBLIC_*)
let customApiPrincipalUrl = null;
let customApiLogisticaUrl = null;

export const setApiUrls = ({ principalUrl, logisticaUrl }) => {
  if (principalUrl) customApiPrincipalUrl = principalUrl;
  if (logisticaUrl) customApiLogisticaUrl = logisticaUrl;
};

export const getApiPrincipalUrl = () => {
  if (customApiPrincipalUrl) return customApiPrincipalUrl;
  return (
    process.env.EXPO_PUBLIC_API_PRINCIPAL_URL ||
    process.env.EXPO_PUBLIC_API_URL ||
    'https://api.amigaodistribuidora.com.br'
  );
};

export const getApiLogisticaUrl = () => {
  if (customApiLogisticaUrl) return customApiLogisticaUrl;
  return (
    process.env.EXPO_PUBLIC_API_LOGISTICA_URL ||
    'http://localhost:3334'
  );
};

/**
 * Recupera o token JWT do usuário atualmente autenticado no dispositivo.
 * Busca preferencialmente no AsyncStorage ('token'), com fallback para SecureStore se disponível.
 */
export const obterToken = async () => {
  try {
    // 1. Tenta recuperar do AsyncStorage (padrão do app Amiguinho)
    const token = await AsyncStorage.getItem('token');
    if (token && typeof token === 'string' && token.trim().length > 0) {
      return token.trim();
    }

    // 2. Fallback para SecureStore caso o app utilize em ambientes seguros
    try {
      const SecureStore = await import('expo-secure-store');
      if (SecureStore && SecureStore.getItemAsync) {
        const secureToken = await SecureStore.getItemAsync('token');
        if (secureToken) return secureToken.trim();
      }
    } catch (_) {
      // SecureStore não instalado ou não disponível; segue normalmente
    }

    return null;
  } catch (error) {
    console.warn('[apiConfig] Erro ao obter token de autenticação:', error.message);
    return null;
  }
};

/**
 * Monta o cabeçalho HTTP padrão autenticado com Bearer Token.
 */
export const montarHeadersAutenticados = async (headersExtras = {}) => {
  const token = await obterToken();
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...headersExtras
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};
