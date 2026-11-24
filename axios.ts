import axios from 'axios';

const CHAVE_TOKEN = '@eg-personalizados:token';

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem(CHAVE_TOKEN);

    if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// O login vale 7 dias. Quando vence, a API responde 401 e antes a tela só
// mostrava "ocorreu um erro" em tudo. Agora volta pro login sozinha.
api.interceptors.response.use(
    (res) => res,
    (error) => {
        const ehLogin = String(error.config?.url ?? '').includes('/login');

        if (error.response?.status === 401 && !ehLogin) {
            localStorage.removeItem(CHAVE_TOKEN);
            if (window.location.pathname !== '/') {
                window.location.href = '/?expirou=1';
            }
        }

        return Promise.reject(error);
    }
);
