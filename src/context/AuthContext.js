import { setStatusBarTranslucent } from "expo-status-bar";
import { createContext, useContext, useEffect, useState } from "react"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { api } from "../utils/conexaoAxios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [usuario, setUsuario] = useState(null)
    const [carregando, setCarregando] = useState(false)


    useEffect(() => {
        const checkUsuario = async () => {
        const token = await AsyncStorage.getItem("token")
        const nome = await AsyncStorage.getItem("nomeUsuario")
        const id = await AsyncStorage.getItem("idUsuario")
        const nivelAcesso = await AsyncStorage.getItem("nivelAcesso")

        if(token) {
            setUsuario({
                id: Number(id),
                nome, 
                nivelAcesso,
                token
            });
        }
    };

    checkUsuario()

    }, []);
    
    // Função logar
    const login = (credenciais) => {
        // Armazenando os dados do usuário e token no Storaged.
        AsyncStorage.setItem("token", credenciais.token);
        AsyncStorage.setItem("nomeUsuario", credenciais.usuario.nome);
        AsyncStorage.setItem("idUsuario", String(credenciais.usuario.id));
        AsyncStorage.setItem("nivelAcesso", credenciais.usuario.nivelAcesso);

        setUsuario({
        id: credenciais.usuario.id,
        nome: credenciais.usuario.nome,
        nivelAcesso: credenciais.usuario.nivelAcesso,
        token: credenciais.token
        });
    }

    // Função deslogar
    const sair = () => {
        AsyncStorage.removeItem("token");
        AsyncStorage.removeItem("nomeUsuario");
        AsyncStorage.removeItem("idUsuario");
        AsyncStorage.removeItem("nivelAcesso");
        setUsuario(null);

    };
    

    // Garanto que o retorno de qualquer requisição não seja 401
    useEffect(() => {
        // intercpetors vai interceptar todas as response.
        const interceptador = api.interceptors.response.use(
            response => response,
            async error => {
                if (error.response?.status === 401) {
                await sair();
                }

                return Promise.reject(error);
            }
        );

        return () => {
            api.interceptors.response.eject(interceptador)
        }

    }, [])



    return (
        <AuthContext.Provider
            value={{ usuario, login, sair }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export const usarAuth = () => useContext(AuthContext)