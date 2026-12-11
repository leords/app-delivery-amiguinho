// src/logistica/services/locationTaskService.js
import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import { GPS_TASK_NAME, GPS_CONFIG, STATUS_SYNC } from '../config/constants';
import * as sqliteService from '../database/sqliteService';
import { gerarUUID } from '../utils/uuid';

/**
 * DEFINIÇÃO GLOBAL DA TASK DE RASTREAMENTO NO ESCOPO RAIZ.
 * Essencial: deve ser executado no carregamento inicial do módulo para que o
 * TaskManager do Expo/Android consiga invocar mesmo quando o app estiver minimizado,
 * em background ou com a tela bloqueada.
 */
if (!TaskManager.isTaskDefined(GPS_TASK_NAME)) {
  TaskManager.defineTask(GPS_TASK_NAME, async ({ data, error }) => {
    if (error) {
      console.warn(`[${GPS_TASK_NAME}] Erro capturado na execução da task:`, error.message);
      return;
    }

    if (!data || !Array.isArray(data.locations) || data.locations.length === 0) {
      return;
    }

    try {
      // Regra obrigatória: só grava localizações se houver jornada com status 'EM_ANDAMENTO'
      const jornadaAtiva = await sqliteService.obterJornadaAtiva();
      if (!jornadaAtiva) {
        // Se a jornada foi encerrada ou ainda não começou, descarta silenciosamente
        return;
      }

      // Processa e persiste cada ponto de telemetria capturado pelo hardware de GPS
      for (const loc of data.locations) {
        const { coords, timestamp } = loc;
        const idLocalizacao = gerarUUID();
        const dataHoraIso = new Date(timestamp || Date.now()).toISOString();

        await sqliteService.inserirLocalizacao({
          id: idLocalizacao,
          jornadaId: jornadaAtiva.id,
          latitude: coords.latitude,
          longitude: coords.longitude,
          precisao: coords.accuracy || 0,
          velocidade: coords.speed || 0,
          dataHora: dataHoraIso,
          statusSync: STATUS_SYNC.PENDENTE
        });
      }
    } catch (err) {
      console.error(`[${GPS_TASK_NAME}] Falha ao gravar coordenadas no SQLite:`, err);
    }
  });
}

/**
 * Solicita as permissões necessárias de Foreground e Background Location.
 */
export const solicitarPermissoesLocalizacao = async () => {
  try {
    // 1. Permissão em Primeiro Plano (Foreground)
    const { status: statusForeground } = await Location.requestForegroundPermissionsAsync();
    if (statusForeground !== 'granted') {
      return {
        concedida: false,
        foreground: false,
        background: false,
        mensagem: 'Permissão de localização em primeiro plano foi negada pelo usuário.'
      };
    }

    // 2. Permissão em Segundo Plano (Background / Always)
    const { status: statusBackground } = await Location.requestBackgroundPermissionsAsync();
    if (statusBackground !== 'granted') {
      return {
        concedida: false,
        foreground: true,
        background: false,
        mensagem: 'Permissão de localização em segundo plano necessária para rastreamento de rota durante o expediente.'
      };
    }

    return {
      concedida: true,
      foreground: true,
      background: true
    };
  } catch (error) {
    console.error('[locationTaskService] Erro ao solicitar permissões de GPS:', error);
    return {
      concedida: false,
      foreground: false,
      background: false,
      mensagem: error.message
    };
  }
};

/**
 * Inicia o rastreamento GPS contínuo em segundo plano usando o TaskManager do Expo.
 */
export const iniciarRastreamentoGps = async () => {
  try {
    // 1. Garante que as permissões estejam ativas
    const permissao = await solicitarPermissoesLocalizacao();
    if (!permissao.concedida) {
      throw new Error(permissao.mensagem || 'Permissões de GPS não concedidas.');
    }

    // 2. Verifica se o rastreador já está em execução
    const jaIniciado = await Location.hasStartedLocationUpdatesAsync(GPS_TASK_NAME);
    if (jaIniciado) {
      console.log(`[${GPS_TASK_NAME}] Rastreamento já estava ativo.`);
      return true;
    }

    // 3. Inicia o serviço contínuo de localização com Foreground Service no Android
    await Location.startLocationUpdatesAsync(GPS_TASK_NAME, {
      accuracy: Location.Accuracy.High,
      timeInterval: GPS_CONFIG.TIME_INTERVAL_MS,
      distanceInterval: GPS_CONFIG.DISTANCE_INTERVAL_M,
      deferredUpdatesInterval: GPS_CONFIG.TIME_INTERVAL_MS,
      deferredUpdatesDistance: GPS_CONFIG.DISTANCE_INTERVAL_M,
      showsBackgroundLocationIndicator: true,
      pausesLocationUpdatesAutomatically: false,
      foregroundService: {
        notificationTitle: GPS_CONFIG.ANDROID_NOTIFICATION.TITLE,
        notificationBody: GPS_CONFIG.ANDROID_NOTIFICATION.BODY,
        notificationColor: GPS_CONFIG.ANDROID_NOTIFICATION.COLOR
      }
    });

    console.log(`[${GPS_TASK_NAME}] Rastreamento de alta precisão iniciado com sucesso.`);
    return true;
  } catch (error) {
    console.error('[locationTaskService] Erro ao iniciar rastreamento GPS:', error);
    throw error;
  }
};

/**
 * Interrompe a coleta contínua de GPS em background e remove a notificação do Android.
 */
export const pararRastreamentoGps = async () => {
  try {
    const jaIniciado = await Location.hasStartedLocationUpdatesAsync(GPS_TASK_NAME);
    if (jaIniciado) {
      await Location.stopLocationUpdatesAsync(GPS_TASK_NAME);
      console.log(`[${GPS_TASK_NAME}] Rastreamento GPS interrompido.`);
    }
    return true;
  } catch (error) {
    console.error('[locationTaskService] Erro ao parar rastreamento GPS:', error);
    return false;
  }
};

/**
 * Verifica se a task de localização está ativa no momento.
 */
export const verificarRastreamentoAtivo = async () => {
  try {
    return await Location.hasStartedLocationUpdatesAsync(GPS_TASK_NAME);
  } catch (err) {
    return false;
  }
};

/**
 * Captura a posição instantânea com precisão máxima para operações pontuais (ex: baixa de entregas).
 */
export const capturarPosicaoInstantanea = async () => {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted') {
      const req = await Location.requestForegroundPermissionsAsync();
      if (req.status !== 'granted') {
        throw new Error('Permissão de GPS necessária para confirmar a entrega.');
      }
    }

    const posicao = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High
    });

    return {
      latitude: posicao.coords.latitude,
      longitude: posicao.coords.longitude,
      precisao: posicao.coords.accuracy || 0,
      velocidade: Math.max(0, posicao.coords.speed || 0),
      timestamp: posicao.timestamp || Date.now()
    };
  } catch (error) {
    console.warn('[locationTaskService] Não foi possível obter posição instantânea em alta precisão:', error.message);
    // Tenta fallback com última posição conhecida caso o sinal esteja temporariamente instável
    try {
      const ultima = await Location.getLastKnownPositionAsync();
      if (ultima) {
        return {
          latitude: ultima.coords.latitude,
          longitude: ultima.coords.longitude,
          precisao: ultima.coords.accuracy || 50,
          velocidade: 0,
          timestamp: ultima.timestamp || Date.now()
        };
      }
    } catch (_) {}

    throw error;
  }
};
