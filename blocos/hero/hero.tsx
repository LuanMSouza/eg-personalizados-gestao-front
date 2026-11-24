import './hero.css'

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../axios'
import Swal from 'sweetalert2'
import type { Produto, Venda } from '../../types'
import { FileText, ShoppingCart, Package, Clock, Wallet, ClipboardList, BarChart3 } from 'lucide-react'
import GerarOrcamento from '../../modais/gerarOrcamento/gerarOrcamento'
import GerarVenda from '../../modais/gerarVenda/gerarVenda'

function formatarValor(valor: number) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(valor)
}

export default function Hero() {

    const nav = useNavigate()

    const [modalGerarOrcamento, setModalGerarOrcamento] = useState(false)
    const [modalGerarVenda, setModalGerarVenda] = useState(false)

    const [produtos, setProdutos] = useState<Produto[]>([]);
    const [vendas, setVendas] = useState<Venda[]>([]);

    const pegarProdutos = async () => {
        try {
            const res = await api.get('/produtos')
            setProdutos(res.data.data)

        } catch {
            Swal.fire('Opa...', 'ocorreu um erro!!', 'error')
        }
    }

    const pegarVendas = async () => {
        try {
            const res = await api.get('/vendas')
            setVendas(res.data.data)
        } catch {
            // silencioso: os KPIs só não aparecem, o resto da tela segue normal
        }
    }

    useEffect(() => {
        pegarProdutos()
        pegarVendas()
    }, [])

    const pedidosPendentes = vendas.filter((v) => !v.orcamento && v.status !== 'finalizado').length
    const valorAReceber = vendas
        .filter((v) => !v.orcamento && !v.pago)
        .reduce((acc, v) => acc + Number(v.valor_total || 0), 0)
    const orcamentosAbertos = vendas.filter((v) => v.orcamento).length

    return (
        <section className='hero'>

            <h1>Bem vinda Érika!!</h1>
            <h2>Aqui está o resumo do seu negócio hoje</h2>

            <div className='kpis'>
                <div className='kpiCard'>
                    <Clock size={26} />
                    <div>
                        <strong>{pedidosPendentes}</strong>
                        <span>Pedidos em andamento</span>
                    </div>
                </div>

                <div className='kpiCard'>
                    <Wallet size={26} />
                    <div>
                        <strong>{formatarValor(valorAReceber)}</strong>
                        <span>A receber</span>
                    </div>
                </div>

                <div className='kpiCard'>
                    <ClipboardList size={26} />
                    <div>
                        <strong>{orcamentosAbertos}</strong>
                        <span>Orçamentos em aberto</span>
                    </div>
                </div>
            </div>

            <h3 className='tituloAcoes'>O que você quer fazer?</h3>

            <div className='btns'>
                <button className='acaoCard destaque' onClick={() => setModalGerarOrcamento(true)}>
                    <FileText size={28} />
                    Gerar orçamento
                </button>

                <button className='acaoCard destaque' onClick={() => setModalGerarVenda(true)}>
                    <ShoppingCart size={28} />
                    Gerar venda
                </button>

                <button className='acaoCard' onClick={() => nav('/produtos')}>
                    <Package size={28} />
                    Produtos e fotos
                </button>

                <button className='acaoCard' onClick={() => nav('/relatorios')}>
                    <BarChart3 size={28} />
                    Relatórios
                </button>
            </div>

            {modalGerarOrcamento &&
                <GerarOrcamento
                    sair={() => setModalGerarOrcamento(false)}
                    produtos={produtos} />}

            {modalGerarVenda &&
                <GerarVenda
                    sair={() => setModalGerarVenda(false)}
                    produtos={produtos} />}

        </section>
    )
}
