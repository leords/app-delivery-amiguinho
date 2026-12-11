# 📘 Guia de Padrões e Arquitetura — Delivery Amiguinho

Este documento define os padrões de arquitetura, desenvolvimento, design system, nomenclatura e boas práticas adotados no aplicativo **Delivery Amiguinho** (`app-delivery-amiguinho`). Todas as novas funcionalidades, refatorações e manutenções devem seguir rigorosamente estas diretrizes.

---

## 📌 1. Visão Geral e Contexto da Aplicação

O **Delivery Amiguinho** é um aplicativo mobile desenvolvido com **React Native + Expo SDK 58** voltado para os entregadores da **Distribuidora Amigão**.

### 🎯 Objetivos Principais:
- Permitir que entregadores visualizem e confiram pedidos atribuídos às suas rotas.
- Acompanhar o ciclo de vida da entrega desde o carregamento até a conclusão no cliente.
- Registrar metadados automáticos e obrigatórios na finalização:
  - **Localização GPS** (`latitude`, `longitude`, `precisão`)
  - **Horário da entrega**
  - **Forma de pagamento confirmada**
  - **Status final** (`entregue` ou `cancelado`)
- Comunicação em tempo real via **WebSockets (Socket.io)** para envio de localização sob demanda para o painel administrativo.

### 🔄 Ciclo de Vida do Pedido no App:
1. **A Conferir (`pendente`)**: Pedidos digitados no dia para o setor delivery. O entregador confere os itens e aciona **"Confirmar Carregamento"** (`PATCH /carregar-pedido-delivery/{uuid}`).
2. **Em Rota (`carregado`)**: Pedidos em trânsito. O entregador abre o pedido, clica em **"Finalizar Pedido"**, confirma a forma de pagamento, seleciona o status (`entregue` ou `cancelado`), e o app captura a localização GPS antes do envio (`PATCH /finalizar-pedido-delivery/{uuid}`).
3. **Concluídas / Histórico (`entregue` | `cancelado`)**: Histórico de pedidos finalizados na data.

---

## 🛠️ 2. Stack Tecnológica e Versões

| Tecnologia / Biblioteca | Versão / Padrão | Utilidade no Projeto |
| :--- | :--- | :--- |
| **Expo** | `^58.0.0` (SDK 58) | Core framework do app mobile |
| **React Native** | `0.88.2` / React `19.3.0` | Framework mobile e runtime |
| **React Navigation** | `^7.3.3` (Native Stack `^7.17.5`) | Navegação em pilha (Auth e Private) |
| **Axios & Axios-Retry** | `^1.18.0` / `^4.5.0` | Cliente HTTP com retry automático |
| **Socket.io Client** | `^4.8.3` | Comunicação WebSocket em tempo real |
| **Expo Location** | `~58.0.24` | Captura de coordenadas GPS de alta precisão |
| **AsyncStorage** | `2.2.0` | Persistência local (token JWT, sessão) |
| **date-fns** | `^4.4.0` (`pt-BR`) | Manipulação e formatação de datas |
| **Expo Vector Icons** | FontAwesome, FontAwesome6, Feather, etc. | Ícones visuais em telas e cards |

> ⚠️ **Nota Expo SDK 58**: Consulte sempre a documentação oficial da versão `v58.0.0` (https://docs.expo.dev/versions/v58.0.0/) ao utilizar módulos nativos ou novos plugins.

---

## 📂 3. Estrutura de Pastas e Responsabilidades

```text
app-delivery-amiguinho/
├── API/                          # Camada de integração com serviços HTTP externos
│   ├── pedido/                   # Endpoints do domínio de Pedidos e Autenticação
│   └── produtos/                 # Endpoints de Produtos e Formas de Pagamento
├── assets/                       # Ícones e imagens públicas do Expo (splash, adaptive-icon)
├── src/
│   ├── assets/                   # Imagens e logos internas da aplicação
│   ├── components/               # Componentes visuais reutilizáveis
│   ├── context/                  # Estados globais (React Context API)
│   ├── hook/                     # Custom hooks reutilizáveis
│   ├── navigation/               # Configuração das rotas e Stacks
│   ├── screens/                  # Telas completas da aplicação
│   └── utils/                    # Utilitários, formatações e instâncias de clientes (Axios)
├── App.js                        # Ponto de entrada com Providers globais
├── app.json                      # Configurações do Expo (permissões, plugins, build)
└── package.json                  # Dependências e scripts
```

### Regras de Localização de Arquivos:
- **`API/`**: Cada domínio de negócio possui sua pasta (ex: `API/pedido/`, `API/produtos/`). Cada arquivo exporta funções assíncronas dedicadas.
- **`src/screens/`**: Telas completas que correspondem a visualizações inteiras ou abas.
- **`src/components/`**: Componentes modulares reutilizáveis (botões, cards, cabeçalhos, títulos de páginas).
- **`src/context/`**: Provedores de contexto para dados globais ou compartilhados por várias telas.
- **`src/hook/`**: Hooks com regras de efeitos colaterais e integrações (ex: WebSockets).
- **`src/utils/`**: Funções puras de formatação, helpers e instâncias de bibliotecas.

---

## 🏷️ 4. Convenções de Nomenclatura e Idioma

### 🇧🇷 Idioma
- **Predominantemente Português (PT-BR)** para:
  - Nomes de arquivos de componentes, telas e serviços.
  - Funções de regras de negócio (`buscarPedidosCarregados`, `finalizarPedido`, `formatarMoeda`).
  - Variáveis e estados (`pedidos`, `carregando`, `erro`, `atualizando`, `usuario`).
  - Nomes de contexts e hooks (`usarAuth`, `usarProdutos`, `FormaPagamentosContext`).

### 📝 Padrões de Nomes de Arquivos
- **Telas e Componentes (PascalCase)**: `Login.js`, `Entregas.js`, `CardPedidos.js`, `TituloPagina.js`.
- **Contexts (PascalCase + Context)**: `AuthContext.js`, `ProdutosContext.js`, `FormaPagamentosContext.js`.
- **Hooks (camelCase começando com use/usar)**: `useEntregadorSocket.js`.
- **Utils e APIs (camelCase)**: `conexaoAxios.js`, `formatarData.js`, `buscarPedidoCarregados.js`, `carregarPedido.js`.

---

## 🌐 5. Padrão da Camada de Serviços (API & Axios)

Todas as requisições utilizam a instância `api` centralizada em [conexaoAxios.js](file:///c:/Users/L%C3%A9o/Desktop/projetos/amigao/app-delivery-amiguinho/src/utils/conexaoAxios.js).

### 🔧 Características da Instância Axios:
- Base URL obtida via `process.env.EXPO_PUBLIC_API_URL`.
- Timeout padrão configurado (15 segundos).
- **Retry Automático**: 2 tentativas automáticas com delay exponencial em erros de rede.
- **Interceptor Global 401**: No [AuthContext.js](file:///c:/Users/L%C3%A9o/Desktop/projetos/amigao/app-delivery-amiguinho/src/context/AuthContext.js), qualquer resposta `401 Unauthorized` executa `sair()` deslogando o usuário.

### 📋 Template para Novos Serviços de API:
```javascript
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "../../src/utils/conexaoAxios";

export const meuNovoServico = async (params = {}) => {
  const token = await AsyncStorage.getItem("token");

  try {
    const resposta = await api.get("/meu-endpoint", {
      params,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return resposta.data;
  } catch (error) {
    console.log("Erro em meuNovoServico:", error);
    if (error.response) {
      throw new Error(error.response.data.mensagem || "Erro na requisição");
    }
    if (error.request) {
      throw new Error("Servidor não respondeu, tente novamente");
    }
    throw new Error(error.message);
  }
};
```

---

## 📱 6. Padrão de Telas (Screens) e Estados

As telas de listagem e consulta seguem um ciclo de vida e estrutura visual padronizados.

### 🔄 Atualização de Dados em Telas
1. **Foco da Tela**: Uso de `useFocusEffect` com `useCallback` para recarregar dados quando a tela entra em foco.
2. **Pull-to-Refresh**: `RefreshControl` vinculado a uma função `aoAtualizar` com indicador de carregamento discreto.
3. **Botão de Atualização com Animação**: Utilização do componente [TituloPagina.js](file:///c:/Users/L%C3%A9o/Desktop/projetos/amigao/app-delivery-amiguinho/src/components/TituloPagina.js) que executa rotação animada ao disparar `onAtualizar`.

### 📊 Os 4 Estados Obrigatórios de uma Tela:
1. **Carregando (`carregando === true`)**: `ActivityIndicator` centralizado na cor temática.
2. **Erro (`erro !== ""`)**: Caixa de erro `erroCaixa` com ícone de alerta e fundo avermelhado suave.
3. **Vazio (`dados.length === 0`)**: Ícone `check-circle` em cinza claro com título e mensagem explicativa.
4. **Preenchido**: `FlatList` com `CardPedido` (ou componente específico), `showsVerticalScrollIndicator={false}` e `contentContainerStyle`.

### 📋 Estrutura Base de uma Tela:
```javascript
import { useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import TituloLista from "../components/TituloPagina";

export default function MinhaNovaTela() {
  const [dados, setDados] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");

  const navegacao = useNavigation();

  async function carregarDados() {
    try {
      setErro("");
      const resultado = await buscarMeusDados();
      setDados(resultado);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      carregarDados();
    }, [])
  );

  const aoAtualizar = useCallback(() => {
    setAtualizando(true);
    carregarDados();
  }, []);

  return (
    <SafeAreaView style={estilos.container}>
      <TituloLista
        icone={<FontAwesome name="list" size={20} color="#ffffff" />}
        titulo="TÍTULO DA ABA"
        subtitulo="Descrição da tela"
        onAtualizar={aoAtualizar}
      />

      {carregando ? (
        <View style={estilos.centro}>
          <ActivityIndicator size="large" color="#ff8c00" />
        </View>
      ) : erro ? (
        <View style={estilos.centro}>
          <View style={estilos.erroCaixa}>
            <FontAwesome name="exclamation-circle" size={20} color="#c92a2a" />
            <Text style={estilos.erroTexto}>{erro}</Text>
          </View>
        </View>
      ) : dados.length === 0 ? (
        <View style={estilos.centro}>
          <FontAwesome name="check-circle" size={40} color="#dee2e6" />
          <Text style={estilos.vazioTitulo}>Nenhum registro encontrado</Text>
          <Text style={estilos.vazioTexto}>Não há dados para exibir no momento</Text>
        </View>
      ) : (
        <FlatList
          data={dados}
          keyExtractor={(item) => String(item.id || item.uuid)}
          renderItem={({ item }) => <MeuItem item={item} />}
          contentContainerStyle={estilos.lista}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={aoAtualizar}
              colors={["#ff8c00"]}
              tintColor="#ff8c00"
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
```

---

## 🎨 7. Design System & Estilização

### 🎨 Paleta de Cores Oficial

```javascript
const cores = {
  // Primária / Ação Principal / A Conferir
  orange: "#ff8c00",
  orangeLight: "#fff3e0",
  orangeMid: "#ffd699",

  // Em Rota / Ações Secundárias / Informação
  blue: "#1565c0",      // ou #2b5cb8
  blueLight: "#e3f2fd", // ou #c1d4f8
  blueMid: "#90caf9",   // ou #577bbe

  // Concluído / Entregue / Sucesso
  green: "#1f8825",     // ou #2e7d32
  greenLight: "#d1fad3",// ou #e8f5e9
  greenMid: "#66aa69",  // ou #a5d6a7

  // Erros / Cancelado / Sair
  red: "#c92a2a",       // ou #c62828 / #e41212
  redLight: "#fff5f5",  // ou #ffebee
  redMid: "#ef9a9a",    // ou #ca5454

  // Neutros e Superfícies
  gray900: "#1a1f2e",   // Textos principais, títulos
  gray700: "#495057",   // Textos secundários, descrições
  gray500: "#868e96",   // Ícones neutros, legendas
  gray300: "#dee2e6",   // Bordas suaves, ícones desabilitados
  gray100: "#f8f9fa",   // Fundo principal de telas (#f2f4f7)
  white: "#ffffff",     // Fundo de cards, botões com destaque
  border: "#eaecef",    // Borda padrão de cards e divisores
};
```

### 🏷️ Padrão de Badges de Status

| Status | Label | Cor Texto / Borda | Cor Fundo |
| :--- | :--- | :--- | :--- |
| `pendente` | `A CONFERIR` / `PENDENTE` | `cores.orange` | `cores.orangeLight` |
| `carregado` | `EM ROTA` / `CARREGADO` | `cores.blue` | `cores.blueLight` |
| `entregue` | `ENTREGUE` / `FINALIZADO` | `cores.green` | `cores.greenLight` |
| `cancelado` | `CANCELADO` | `cores.red` | `cores.redLight` |

### 📐 Dimensões, Formas e Sombras
- **Raio de Borda de Cards e Botões**: `borderRadius: 14` (para cards principais), `borderRadius: 8` a `10` (para botões/inputs).
- **Sombras em Cards**:
  ```javascript
  borderWidth: 1,
  borderColor: cores.border,
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 8,
  elevation: 2,
  ```
- **Hierarquia de Textos**:
  - **Título Principal**: `fontSize: 18` a `24`, `fontWeight: "800"`, `color: cores.gray900`, `letterSpacing: -0.3`.
  - **Subtítulo / Tag**: `fontSize: 10` a `11`, `fontWeight: "700"`, `textTransform: "uppercase"`, `letterSpacing: 1.2`.
  - **Corpo / Endereço / Itens**: `fontSize: 13` a `14`, `fontWeight: "500"` a `"600"`, `color: cores.gray700`.
  - **Valores Totais**: `fontSize: 18`, `fontWeight: "800"`, colorizado de acordo com o status.

---

## 🧭 8. Fluxo de Navegação e Contextos

### 🔀 Estrutura de Navegação:
```mermaid
graph TD
    App[App.js] --> AuthProv[AuthProvider]
    AuthProv --> SockProv[SocketProvider]
    SockProv --> AppNav[AppNavigator]
    AppNav -->|Sem Usuario| AuthStack[AuthStack: Login]
    AppNav -->|Com Usuario| PrivStack[PrivateStack]
    PrivStack --> ProdProv[ProdutosProvider]
    ProdProv --> FormaProv[FormaPagamentosProvider]
    FormaProv --> Menu[Menu Screen]
    FormaProv --> Entregas[Entregas Screen: Abas Conferir, Rota, Concluídas]
    FormaProv --> PedidoCompleto[CardPedidoCompleto Modal/Screen]
```

### 🧠 Gerenciamento de Estado Global:
1. **[AuthContext.js](file:///c:/Users/L%C3%A9o/Desktop/projetos/amigao/app-delivery-amiguinho/src/context/AuthContext.js)**:
   - Fornece: `{ usuario, login, sair }`.
   - Inicializa checando `AsyncStorage` (token, nome, id, nível de acesso).
   - Hook: `usarAuth()`.
2. **[SocketContext.js](file:///c:/Users/L%C3%A9o/Desktop/projetos/amigao/app-delivery-amiguinho/src/context/SocketContext.js)**:
   - Conecta apenas se o usuário for `EXTERNO` ou `ENTREGADOR`.
   - Hook: `useSocket()`.
3. **[ProdutosContext.js](file:///c:/Users/L%C3%A9o/Desktop/projetos/amigao/app-delivery-amiguinho/src/context/ProdutosContext.js)**:
   - Carrega o catálogo de produtos e armazena em formato de dicionário `produtosMap[id]` para consulta instantânea `O(1)` nos cards de detalhes.
   - Hook: `usarProdutos()`.
4. **[FormaPagamentosContext.js](file:///c:/Users/L%C3%A9o/Desktop/projetos/amigao/app-delivery-amiguinho/src/context/FormaPagamentosContext.js)**:
   - Carrega as formas de pagamento disponíveis para seleção na finalização.
   - Hook: `usarFormasPagamento()`.

---

## ✅ 9. Checklist Obrigatório para Novas Alterações

Antes de concluir qualquer implementação ou alteração no código, certifique-se de:

- [ ] **Compatibilidade Expo 54**: Não utilizar APIs descontinuadas do Expo ou React Native.
- [ ] **Tratamento de Exceções**: Todo serviço em `API/` trata `error.response`, `error.request` e mensagens personalizadas.
- [ ] **Feedback de Carregamento**: Todas as ações assíncronas (botões de envio, carregamento de listas) exibem feedback visual (`ActivityIndicator`, botões desabilitados).
- [ ] **Consistência Visual**: Uso das cores do design system (`cores.orange`, `cores.blue`, `cores.green`, `cores.red`, `cores.gray*`).
- [ ] **Segurança de Localização**: Na captura de GPS, verificar permissões (`Location.requestForegroundPermissionsAsync()`) e tratar casos de recusa.
- [ ] **Persistência e Sessão**: Utilizar `AsyncStorage` com chaves bem definidas e manter o token atualizado nas requisições.
- [ ] **Formatação**: Utilizar `formatarData` e `formatarMoeda` já existentes em `src/utils/` para exibir valores aos usuários.
