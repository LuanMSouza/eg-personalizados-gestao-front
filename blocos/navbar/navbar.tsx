import './navbar.css'
import imagem from '../../src/assets/newLogo.webp'
import { NavLink, useNavigate } from 'react-router-dom'
import { SwalRosa } from '../../utils/swal'

export default function NavBar() {

    const nav = useNavigate()

    const sair = async () => {
        const r = await SwalRosa.fire({
            title: 'Sair da gestão?',
            text: 'Você vai precisar entrar de novo para continuar.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, sair',
            cancelButtonText: 'Continuar aqui',
        })
        if (!r.isConfirmed) return

        localStorage.clear()
        nav('/')
    }

    const classeLink = ({ isActive }: { isActive: boolean }) => isActive ? 'linkNav ativo' : 'linkNav'

    return (
        <nav>
            <div className="marca">
                <img src={imagem} alt="Logo" />
                <div className="textoMarca">
                    <strong>EG Personalizados</strong>
                    <span>Painel de gestão</span>
                </div>
            </div>

            <div className="linksNav">
                <NavLink to="/dashboard" className={classeLink}>Início</NavLink>
                <NavLink to="/produtos" className={classeLink}>Produtos</NavLink>
                <NavLink to="/relatorios" className={classeLink}>Relatórios</NavLink>
            </div>

            <button
                onClick={sair}
            >
                Sair
            </button>

        </nav>
    )
}
