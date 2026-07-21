import { createContext, useContext } from "react";
import { useEntregadorSocket } from "../hook/useEntregadorSocket.js";
import { usarAuth } from "./AuthContext.js";


const SocketContext = createContext(null);

export function SocketProvider({ children }) {

    // Pega o usuário logado
    const { usuario } = usarAuth(); 

    // Só conecta o socket se for entregador ou externo logado
    const niveisAcesso = ['EXTERNO', 'ENTREGADOR']
    const socketRef = useEntregadorSocket(niveisAcesso.includes(usuario?.nivelAcesso) ? usuario.id : null);


    return (
        <SocketContext.Provider value={socketRef}>
            {children}
        </SocketContext.Provider>
    );
}

export function useSocket() {
    return useContext(SocketContext);
}
