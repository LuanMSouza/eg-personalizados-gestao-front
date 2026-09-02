import './navbar.css'
import imagem from '../../src/assets/newLogo.webp'
import { useNavigate } from 'react-router-dom'

export default function NavBar() {

    const nav = useNavigate()

    const sair = () => {
        localStorage.clear()
        nav('/')
    }


    return (
        <nav>
            <div className="marca">
                <img src={imagem} alt="Logo" />
                <div className="textoMarca">
                    <strong>EG Personalizados</strong>
                    <span>Painel de gestão</span>
                </div>
            </div>

            <button
                onClick={sair}
            >
                Sair
            </button>

        </nav>
    )
}