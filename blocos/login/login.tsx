import './login.css'
import imagem from '../../src/assets/newLogo.webp'
import { useEffect, useState } from 'react'
import { api } from '../../axios'
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { SwalRosa } from '../../utils/swal';


export default function LoginBlock() {
    const navigate = useNavigate();

    // já logada: pula direto pro painel
    // veio de um login vencido: avisa por que caiu aqui
    useEffect(() => {
        if (localStorage.getItem('@eg-personalizados:token')) {
            navigate('/dashboard', { replace: true })
            return
        }
        if (new URLSearchParams(window.location.search).get('expirou')) {
            SwalRosa.fire('Entra de novo', 'Seu acesso venceu. É só fazer login outra vez.', 'info')
            window.history.replaceState(null, '', '/')
        }
    }, [navigate])


    const [login, setLogin] = useState('')
    const [senha, setSenha] = useState('')
    const [mostrarSenha, setMostrarSenha] = useState(false)
    const [enviando, setEnviando] = useState(false)


    const loginEnviar = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!login || !senha) {
            SwalRosa.fire('Atenção!!', 'Insira um login e uma senha para continuar', 'error')
            return
        }

        setEnviando(true)

        try {
            const res = await api.post('/auth/login', { usuario: login, senha });

            const token = res.data.token || res.data;
            localStorage.setItem('@eg-personalizados:token', token);

            navigate('/dashboard');

        } catch (error: any) {
            if (error.response?.status === 401) {
                SwalRosa.fire('Opa...', 'Usuário ou senha inválidos!!', 'warning');
            } else {
                SwalRosa.fire('Erro', 'Ocorreu um erro inesperado no servidor.', 'error');
            }
        } finally {
            setEnviando(false)
        }
    }

    return <div className='login'>

        <form onSubmit={loginEnviar}>
            <div className='logoContainer'>
                <div className='luzLogo' />
                <img src={imagem} alt="Logo" className='logo' />
            </div>

            <label>Login
                <input
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                    type="text"
                    autoComplete="username" />
            </label>

            <label>Senha
                <div className='campoSenha'>
                    <input
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        type={mostrarSenha ? 'text' : 'password'}
                        autoComplete="current-password" />
                    <button
                        type='button'
                        className='btnOlho'
                        onClick={() => setMostrarSenha((v) => !v)}
                        aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                        {mostrarSenha ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                </div>
            </label>

            <button type='submit' disabled={enviando}>{enviando ? 'Entrando...' : 'Entrar!!'}</button>
        </form>


    </div>
}
