import '../App.css'
import './relatorios.css'
import NavBar from '../../blocos/navbar/navbar'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../axios'
import Swal from 'sweetalert2'
import type { Venda } from '../../types'
import Loading from '../../componentes/loading/loading'
import { TrendingUp, Package } from 'lucide-react'

function formatarValor(valor: number) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(valor)
}

function chaveMes(data: string | Date) {
    const d = new Date(data)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function nomeMes(chave: string) {
    const [ano, mes] = chave.split('-')
    const data = new Date(Number(ano), Number(mes) - 1, 1)
    const texto = data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export default function Relatorios() {
    const nav = useNavigate()

    const [vendas, setVendas] = useState<Venda[]>([])
    const [loading, setLoading] = useState(true)
    const [mesSelecionado, setMesSelecionado] = useState('')

    useEffect(() => {
        (async () => {
            try {
                const res = await api.get('/vendas')
                const apenasVendas = (res.data.data as Venda[]).filter((v) => !v.orcamento)
                setVendas(apenasVendas)
            } catch {
                Swal.fire('Opa...', 'Erro ao carregar os dados de vendas', 'error')
            } finally {
                setLoading(false)
            }
        })()
    }, [])

    const porMes = useMemo(() => {
        const mapa = new Map<string, { pedidos: number; faturado: number }>()
        vendas.forEach((v) => {
            if (!v.created_at) return
            const chave = chaveMes(v.created_at)
            const atual = mapa.get(chave) || { pedidos: 0, faturado: 0 }
            atual.pedidos += 1
            atual.faturado += Number(v.valor_total || 0)
            mapa.set(chave, atual)
        })
        return [...mapa.entries()].sort((a, b) => b[0].localeCompare(a[0]))
    }, [vendas])

    const vendasDoPeriodo = useMemo(() => {
        if (!mesSelecionado) return vendas
        return vendas.filter((v) => v.created_at && chaveMes(v.created_at) === mesSelecionado)
    }, [vendas, mesSelecionado])

    const porProduto = useMemo(() => {
        const mapa = new Map<string, { quantidade: number; faturado: number }>()
        vendasDoPeriodo.forEach((v) => {
            (v.venda_itens || []).forEach((item) => {
                const nome = item.produto || 'Sem nome'
                const atual = mapa.get(nome) || { quantidade: 0, faturado: 0 }
                atual.quantidade += Number(item.quantidade || 0)
                atual.faturado += Number(item.quantidade || 0) * Number(item.valor_unitario || 0)
                mapa.set(nome, atual)
            })
        })
        return [...mapa.entries()].sort((a, b) => b[1].quantidade - a[1].quantidade)
    }, [vendasDoPeriodo])

    const maiorQuantidade = porProduto[0]?.[1].quantidade || 1

    const totalFaturadoGeral = vendas.reduce((acc, v) => acc + Number(v.valor_total || 0), 0)

    return (
        <>
            <NavBar />

            <main className="pageRelatorios">
                <div className="headerRelatorios">
                    <div className="tituloVoltarRelatorios">
                        <button className="voltarBtn" onClick={() => nav('/dashboard')}>← Voltar</button>
                        <h1>Relatórios</h1>
                    </div>
                </div>

                <div className="resumoGeral">
                    <div className="resumoCard">
                        <TrendingUp size={22} />
                        <div>
                            <strong>{formatarValor(totalFaturadoGeral)}</strong>
                            <span>Faturamento total registrado</span>
                        </div>
                    </div>
                    <div className="resumoCard">
                        <Package size={22} />
                        <div>
                            <strong>{vendas.length}</strong>
                            <span>Vendas no histórico</span>
                        </div>
                    </div>
                </div>

                <div className="colunasRelatorios">

                    <section className="blocoRelatorio">
                        <h2>Vendas por mês</h2>
                        <p className="dicaBloco">Clique em um mês pra ver o ranking de produtos só daquele período.</p>

                        <div className="listaMeses">
                            {porMes.map(([chave, dados]) => (
                                <button
                                    key={chave}
                                    className={`linhaMes ${mesSelecionado === chave ? 'ativo' : ''}`}
                                    onClick={() => setMesSelecionado(mesSelecionado === chave ? '' : chave)}
                                >
                                    <span className="mes">{nomeMes(chave)}</span>
                                    <span className="pedidos">{dados.pedidos} pedido{dados.pedidos !== 1 ? 's' : ''}</span>
                                    <span className="faturado">{formatarValor(dados.faturado)}</span>
                                </button>
                            ))}
                            {porMes.length === 0 && !loading && (
                                <p className="vazioRelatorio">Nenhuma venda registrada ainda.</p>
                            )}
                        </div>
                    </section>

                    <section className="blocoRelatorio">
                        <h2>
                            Produtos mais vendidos
                            {mesSelecionado && <span className="filtroAtivo"> — {nomeMes(mesSelecionado)}</span>}
                        </h2>
                        {mesSelecionado && (
                            <button className="limparFiltro" onClick={() => setMesSelecionado('')}>
                                Ver todos os períodos
                            </button>
                        )}

                        <div className="listaProdutos">
                            {porProduto.map(([nome, dados], i) => (
                                <div key={nome} className="linhaProduto">
                                    <span className="posicao">{i + 1}º</span>
                                    <div className="infoProduto">
                                        <div className="topoProduto">
                                            <span className="nome">{nome}</span>
                                            <span className="faturado">{formatarValor(dados.faturado)}</span>
                                        </div>
                                        <div className="barraFundo">
                                            <div
                                                className="barraPreenchida"
                                                style={{ width: `${(dados.quantidade / maiorQuantidade) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                    <span className="quantidade">{dados.quantidade} und</span>
                                </div>
                            ))}
                            {porProduto.length === 0 && !loading && (
                                <p className="vazioRelatorio">Nenhum produto vendido nesse período.</p>
                            )}
                        </div>
                    </section>
                </div>
            </main>

            <Loading loading={loading} />
        </>
    )
}
