# 🚚 Delivery Amiguinho

Aplicativo mobile desenvolvido em **React Native + Expo (SDK 58)** para os entregadores da **Distribuidora Amigão**, integrado ao sistema central **Amiguinho**.

O app permite conferir pedidos antes do carregamento, acompanhar entregas em rota e finalizar entregas no cliente com registro automático de **localização GPS**, **horário** e **forma de pagamento confirmada**.

---

## 📋 Funcionalidades Principais

- **Autenticação Híbrida e Renovação em Segundo Plano**:
  - Login integrado à API do sistema Amiguinho (`POST /login`) com **Access Token (JWT)** e **Refresh Token**.
  - Renovação transparente de token no erro `401` com fila de requisições concorrentes (`conexaoAxios.js`), evitando race conditions e preservando a sessão local em quedas momentâneas de sinal.
  - Sincronização de sessão ao retornar ao primeiro plano (`AppState`) e revogação do refresh token no logout (`POST /logout`).
- **Ciclo de Vida dos Pedidos**:
  - **A Conferir (`pendente`)**: visualização dos itens do pedido e confirmação de carregamento (`PATCH /carregar-pedido-delivery/{uuid}`).
  - **Em Rota (`carregado`)**: acompanhamento dos pedidos carregados e finalização no cliente (`PATCH /finalizar-pedido-delivery/{uuid}`) com seleção de forma de pagamento, status (`entregue` ou `cancelado`) e captura de coordenadas GPS (`latitude`, `longitude`, `precisão`).
  - **Concluídas**: histórico de entregas finalizadas e canceladas na data.
- **Comunicação em Tempo Real (WebSocket)**:
  - Conexão via `socket.io-client` para usuários `ENTREGADOR` e `EXTERNO`, respondendo a solicitações de localização sob demanda do painel administrativo.

---

## 🛠️ Stack Tecnológica

| Tecnologia | Versão / Padrão | Finalidade |
| :--- | :--- | :--- |
| **Expo** | `^58.0.0` (SDK 58) | Framework mobile |
| **React Native** | `0.88.2` | Runtime mobile |
| **React** | `19.3.0` | Biblioteca de interface |
| **React Navigation** | `^7.3.3` (Native Stack `^7.17.5`) | Navegação entre rotas públicas e privadas |
| **Axios & Axios-Retry** | `^1.18.0` / `^4.5.0` | Cliente HTTP com retentativa e fila de refresh token |
| **Socket.io Client** | `^4.8.3` | WebSocket em tempo real |
| **Expo Location** | `~58.0.24` | Captura de geolocalização GPS |
| **AsyncStorage** | `2.2.0` | Persistência local de sessão e tokens |
| **date-fns** | `^4.4.0` | Formatação e manipulação de datas (`pt-BR`) |

---

## 📂 Estrutura do Projeto

```text
app-delivery-amiguinho/
├── API/                    # Serviços HTTP por domínio (pedido, produtos)
├── assets/                 # Ícones, splash e favicon do Expo
├── src/
│   ├── assets/             # Logos e imagens internas do app
│   ├── components/         # Componentes reutilizáveis (cards, cabeçalho, títulos)
│   ├── context/            # Contextos globais (Auth, Socket, Produtos, Formas de Pagamento)
│   ├── hook/               # Hooks customizados (useEntregadorSocket)
│   ├── navigation/         # AppNavigator, AuthStack e PrivateStack
│   ├── screens/            # Telas (Login, Menu, Entregas e abas de status)
│   └── utils/              # Instância Axios com refresh em background e formatadores
├── App.js                  # Ponto de entrada com Providers globais
├── app.json                # Configurações do Expo (ícones, splash, permissões)
├── PADROES_PROJETO.md      # Guia oficial de padrões e arquitetura do projeto
└── package.json            # Dependências e scripts
```

---

## 🚀 Como Executar Localmente

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto com a URL da API:

```env
EXPO_PUBLIC_API_URL=https://sua-api-aqui.com.br
```

### 3. Iniciar o servidor Expo

```bash
npx expo start
```

Atalhos disponíveis:

```bash
npm run android   # Abrir no emulador/dispositivo Android
npm run ios       # Abrir no simulador/dispositivo iOS (Expo Go SDK 58)
npm run web       # Abrir no navegador
```

Para validar a compatibilidade das dependências com o SDK 58:

```bash
npx expo install --check
```

---

## 📘 Padrões e Arquitetura

Consulte [PADROES_PROJETO.md](./PADROES_PROJETO.md) para detalhes sobre design system, convenções de nomenclatura, estrutura de telas e camada de serviços.
