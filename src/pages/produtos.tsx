import '../App.css'
import './produtos.css'
import NavBar from '../../blocos/navbar/navbar'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../axios'
import Swal from 'sweetalert2'
import { ImageOff, Plus, Search } from 'lucide-react'
import type { Imagens, Produto } from '../../types'
import ProdutoPainel from '../../modais/produtoPainel/produtoPainel'

type Filtro = 'todos' | 'semFoto' | 'semDescricao'

function formatarValor(valor: number) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor)
}

// tira acento pra busca achar "piramide" em "Pirâmide"
function normalizar(t: string) {
    return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export default function Produtos() {
    const nav = useNavigate()
    const [params, setParams] = useSearchParams()

    const [produtos, setProdutos] = useState<Produto[]>([])
    const [imagens, setImagens] = useState<Imagens[]>([])
    const [carregando, setCarregando] = useState(true)
    const [busca, setBusca] = useState('')

    const filtroUrl = params.get('filtro')
    const filtro: Filtro = filtroUrl === 'semFoto' || filtroUrl === 'semDescricao' ? filtroUrl : 'todos'
    const trocarFiltro = (f: Filtro) => setParams(f === 'todos' ? {} : { filtro: f }, { replace: true })

    // painel aberto: undefined = fechado, null = cadastro novo, Produto = editando
    const [aberto, setAberto] = useState<Produto | null | undefined>(undefined)

    useEffect(() => {
        const carregar = async () => {
            try {
                const [p, i] = await Promise.all([api.get('/produtos'), api.get('/imagens')])
                setProdutos(p.data.data)
                setImagens(i.data)
            } catch {
                Swal.fire('Opa...', 'Não consegui carregar os produtos. Atualiza a página?', 'error')
            } finally {
                setCarregando(false)
            }
        }
        carregar()
    }, [])

    const fotosPorProduto = useMemo(() => {
        const mapa = new Map<number, Imagens[]>()
        for (const img of imagens) {
            if (img.produto_id == null) continue
            const lista = mapa.get(img.produto_id) ?? []
            lista.push(img)
            mapa.set(img.produto_id, lista)
        }
        return mapa
    }, [imagens])

    const fotosDe = (p: Produto) => fotosPorProduto.get(Number(p.id)) ?? []

    const contagem = useMemo(() => ({
        todos: produtos.length,
        semFoto: produtos.filter((p) => !fotosPorProduto.has(Number(p.id))).length,
        semDescricao: produtos.filter((p) => !p.descricao?.trim()).length,
    }), [produtos, fotosPorProduto])

    const visiveis = useMemo(() => {
        const termo = normalizar(busca.trim())
        return produtos
            .filter((p) => !termo || normalizar(p.nome).includes(termo))
            .filter((p) => {
                if (filtro === 'semFoto') return !fotosPorProduto.has(Number(p.id))
                if (filtro === 'semDescricao') return !p.descricao?.trim()
                return true
            })
            .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    }, [produtos, busca, filtro, fotosPorProduto])

    const aoSalvar = (salvo: Produto) => {
        setProdutos((prev) => {
            const existe = prev.some((p) => Number(p.id) === Number(salvo.id))
            return existe
                ? prev.map((p) => (Number(p.id) === Number(salvo.id) ? salvo : p))
                : [...prev, salvo]
        })
    }

    const aoMudarFotos = (produtoId: number, fotos: Imagens[]) => {
        setImagens((prev) => [...prev.filter((i) => i.produto_id !== produtoId), ...fotos])
    }

    const chips: { id: Filtro, texto: string }[] = [
        { id: 'todos', texto: 'Todos' },
        { id: 'semFoto', texto: 'Sem foto' },
        { id: 'semDescricao', texto: 'Sem descrição' },
    ]

    return (
        <>
            <NavBar />

            <main className='pageProdutos'>

                <div className='headerProdutos'>
                    <div className='tituloVoltarProdutos'>
                        <button className='voltarBtn' onClick={() => nav('/dashboard')}>← Voltar</button>
                        <div>
                            <h1>Produtos</h1>
                            <p className='subtituloProdutos'>Toque num produto pra mexer nas fotos, preço e descrição</p>
                        </div>
                    </div>
                    <button className='novoProdutoBtn' onClick={() => setAberto(null)}>
                        <Plus size={18} /> Novo produto
                    </button>
                </div>

                <div className='barraFiltros'>
                    <label className='buscaProdutos'>
                        <Search size={18} />
                        <input
                            value={busca}
                            onChange={(e) => setBusca(e.target.value)}
                            type='search'
                            placeholder='Buscar produto...'
                        />
                    </label>

                    <div className='chipsFiltro'>
                        {chips.map((c) => (
                            <button
                                key={c.id}
                                className={`chip ${filtro === c.id ? 'ativo' : ''} ${c.id !== 'todos' && contagem[c.id] > 0 ? 'alerta' : ''}`}
                                onClick={() => trocarFiltro(c.id)}
                            >
                                {c.texto} <span>{contagem[c.id]}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {filtro === 'semFoto' && contagem.semFoto > 0 && (
                    <p className='avisoFiltro'>Esses produtos não aparecem no catálogo do site até ganharem uma foto.</p>
                )}

                {carregando ? (
                    <div className='gradeProdutos'>
                        {Array.from({ length: 8 }).map((_, i) => <div key={i} className='cardProduto esqueleto' />)}
                    </div>
                ) : visiveis.length === 0 ? (
                    <p className='vazioProdutos'>
                        {busca ? `Nenhum produto com "${busca}".` : filtro === 'todos' ? 'Nenhum produto cadastrado ainda.' : 'Tudo certo por aqui!!'}
                    </p>
                ) : (
                    <div className='gradeProdutos'>
                        {visiveis.map((p) => {
                            const fotos = fotosDe(p)
                            return (
                                <button className='cardProduto' key={p.id} onClick={() => setAberto(p)}>
                                    <div className='cardFoto'>
                                        {fotos[0] ? (
                                            <img src={fotos[0].img_url} alt={p.nome} loading='lazy' />
                                        ) : (
                                            <div className='cardSemFoto'>
                                                <ImageOff size={26} />
                                                <span>Sem foto</span>
                                            </div>
                                        )}
                                        {fotos.length > 1 && <span className='qtdFotos'>{fotos.length} fotos</span>}
                                        {p.obs && <span className='seloCard'>{p.obs}</span>}
                                    </div>
                                    <div className='cardInfo'>
                                        <strong>{p.nome}</strong>
                                        <span className='precoCard'>{formatarValor(Number(p.preco_venda))}</span>
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                )}

            </main>

            {aberto !== undefined && (
                <ProdutoPainel
                    key={aberto?.id ?? 'novo'}
                    produto={aberto}
                    fotos={aberto ? fotosDe(aberto) : []}
                    sair={() => setAberto(undefined)}
                    aoSalvar={aoSalvar}
                    aoMudarFotos={aoMudarFotos}
                />
            )}
        </>
    )
}
