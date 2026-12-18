import { Link } from 'react-router-dom';

// Página 404 da gestão: nada de erro técnico do React Router.
// Quem cair numa rota errada vê uma tela da marca e é mandado
// para o site normal (vitrine) ou de volta para a gestão.
export default function NaoEncontrada() {
    return (
        <div style={{
            minHeight: '100vh',
            background: '#FDF2F5',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '2rem 1.25rem',
            fontFamily: '"Quicksand", sans-serif',
            color: '#26232A',
        }}>
            <p style={{ fontWeight: 700, fontSize: '1.3rem', color: '#D94685', margin: 0 }}>
                Érika Golegã
            </p>
            <p style={{
                fontSize: 'clamp(4rem, 14vw, 7rem)',
                fontWeight: 700,
                lineHeight: 1,
                color: '#B8386F',
                margin: '1rem 0 0.5rem',
            }}>
                404
            </p>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 0.6rem' }}>
                Essa página não existe por aqui
            </h1>
            <p style={{ color: '#4A4750', maxWidth: 420, margin: '0 0 1.8rem', lineHeight: 1.55 }}>
                O endereço pode estar errado ou a página mudou de lugar.
                Se você é cliente, o que você procura está no site normal:
            </p>
            <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <a
                    href="https://egpersonalizados.com.br"
                    style={{
                        background: '#D94685',
                        color: '#fff',
                        fontWeight: 700,
                        textDecoration: 'none',
                        padding: '0.85rem 1.6rem',
                        borderRadius: 999,
                    }}
                >
                    Ir para o site
                </a>
                <Link
                    to="/"
                    style={{
                        background: '#fff',
                        color: '#B8386F',
                        fontWeight: 700,
                        textDecoration: 'none',
                        padding: '0.85rem 1.6rem',
                        borderRadius: 999,
                        border: '1px solid #F0C3D2',
                    }}
                >
                    Voltar para a gestão
                </Link>
            </div>
        </div>
    );
}
