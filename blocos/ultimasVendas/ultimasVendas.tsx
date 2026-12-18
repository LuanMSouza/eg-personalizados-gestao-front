import './ultimasVendas.css'
import { useEffect, useState } from 'react';
import { api } from '../../axios';
import type { Venda } from '../../types';
import { Truck, CircleUser, Target, Banknote, Download, ChevronDown, Search } from 'lucide-react';
import Loading from '../../componentes/loading/loading';
import { SwalRosa } from '../../utils/swal';

function formatarValor(valor: number) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(valor);
}

function formatarData(data?: string | Date) {
    if (!data) return ''
    const d = new Date(data)
    if (isNaN(d.getTime())) return ''
    return d.toLocaleDateString('pt-BR')
}

function normalizarTexto(texto: string) {
    return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

const LABEL_STATUS: Record<string, string> = {
    pendente: 'Pendente',
    producao: 'Em produção',
    finalizado: 'Finalizado',
}

type CartaoVendaProps = {
    venda: Venda
    mostrarPagamento: boolean
    onAlterarStatus: (id: number, statusAtual?: string) => void
    onAlterarPagamento: (id: number, pagoAtual?: boolean) => void
    onGerarDocumento: (venda: Venda) => void
}

function CartaoVenda({ venda: v, mostrarPagamento, onAlterarStatus, onAlterarPagamento, onGerarDocumento }: CartaoVendaProps) {
    const concluido = mostrarPagamento && v.status === 'finalizado' && v.pago
    const dataVenda = formatarData(v.created_at)

    return (
        <div className='cartaoVenda' style={{ opacity: concluido ? .6 : 1 }}>
            <div className='infoCartao'>
                <span className='idCliente'>
                    <span className='idVenda'>#{v.id}</span>
                    <span className='nomeCliente'>{v.cliente}</span>
                    {dataVenda && <span className='dataVenda'>{dataVenda}</span>}
                </span>

                <span className='selosCartao'>
                    {v.endereco && <span title='Tem entrega'><Truck size={14} /></span>}
                    {v.contato && <span title='Tem contato'><CircleUser size={14} /></span>}
                    {v.obs && <span title='Tem observação'><Target size={14} /></span>}
                </span>

                <span className='valorVenda'>{formatarValor(v.valor_total)}</span>
            </div>

            <div className='acoesCartao'>
                <button
                    className={`badgeStatus ${v.status}`}
                    onClick={() => onAlterarStatus(v.id, v.status)}
                >
                    {LABEL_STATUS[v.status || ''] || v.status}
                    <ChevronDown size={13} />
                </button>

                {mostrarPagamento && (
                    <button
                        className={`btnPagamento ${v.pago ? 'pago' : 'pendente'}`}
                        onClick={() => onAlterarPagamento(v.id, v.pago)}
                        title={v.pago ? 'Pago' : 'Marcar como pago'}
                    >
                        <Banknote size={16} />
                        {v.pago ? 'Pago' : 'Pagar'}
                    </button>
                )}

                <button className='btnDocumento' onClick={() => onGerarDocumento(v)} title='Gerar documento'>
                    <Download size={16} />
                    Documento
                </button>
            </div>
        </div>
    )
}

export default function UltimasVendas() {

    const [vendas, setVendas] = useState<Venda[]>([])

    const [loading, setLoading] = useState(false)

    const [busca, setBusca] = useState('')
    const [limiteVendas, setLimiteVendas] = useState(10)
    const [limiteOrcamentos, setLimiteOrcamentos] = useState(10)

    const pegarVendas = async () => {
        try {
            const res = await api.get('/vendas')
            setVendas(res.data.data)
        } catch {
            SwalRosa.fire('Opa...', 'ocorreu um erro!!', 'error')
        }

    }

    useEffect(() => {
        pegarVendas()
    }, [])

    // Um toque só: marca/desmarca o pagamento direto, sem confirmação
    const alterarPagamento = async (id: number, pagoAtual?: boolean) => {
        const novoStatusPago = !pagoAtual;

        try {
            await api.put(`/vendas/${id}`, { pago: novoStatusPago });

            setVendas((prev) =>
                prev.map((v) =>
                    v.id === id ? { ...v, pago: novoStatusPago } : v
                )
            );

            SwalRosa.fire({ title: novoStatusPago ? 'Marcado como pago!' : 'Marcado como pendente', icon: 'success', timer: 1200, showConfirmButton: false });
        } catch (error) {
            console.error(error);
            SwalRosa.fire('Erro', 'Não foi possível alterar o pagamento.', 'error');
        }
    };

    const alterarStatus = (id: number, statusAtual?: string) => {
        SwalRosa.fire({
            title: 'Atualizar Status',
            text: 'Selecione o novo status do pedido:',
            icon: 'info',
            input: 'select',
            inputOptions: {
                'pendente': 'Pendente',
                'producao': 'Em Produção',
                'finalizado': 'Finalizado'
            },
            inputValue: statusAtual,
            showCancelButton: true,
            confirmButtonText: 'Atualizar',
            cancelButtonText: 'Cancelar',
            inputValidator: (value) => {
                if (!value) {
                    return 'Você precisa selecionar um status!';
                }
            }
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    const novoStatus = result.value;

                    await api.put(`/vendas/${id}`, { status: novoStatus });

                    setVendas((prev) =>
                        prev.map((v) =>
                            v.id === id ? { ...v, status: novoStatus } : v
                        )
                    );

                    SwalRosa.fire({ title: 'Status atualizado!', text: `Pedido agora está em: ${LABEL_STATUS[novoStatus] || novoStatus}`, icon: 'success', timer: 1200, showConfirmButton: false });
                } catch (error) {
                    console.error(error);
                    SwalRosa.fire('Erro', 'Não foi possível atualizar o status.', 'error');
                }
            }
        });
    };

    const gerarPrint = async (v: Venda) => {

        setLoading(true)

        try {
            const res = await api.post('/vendas/gerarArquivo', v);
            const base64Data = res.data.image;

            const link = document.createElement('a');

            const nomeArquivo = `${v.orcamento ? 'orcamento' : 'venda'}_${v.id || 'novo'}.png`;

            link.href = base64Data;
            link.download = nomeArquivo;

            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            SwalRosa.fire({ title: 'Imagem baixada!', icon: 'success', timer: 1200, showConfirmButton: false });

        } catch (error) {
            console.error(error);
            SwalRosa.fire('Erro', 'Não foi possível gerar a imagem para download.', 'error');
        } finally {
            setLoading(false)
        }
    }

    const termoBusca = normalizarTexto(busca.trim())
    const combinaBusca = (v: Venda) => !termoBusca || normalizarTexto(v.cliente || '').includes(termoBusca)

    // Vendas e orçamentos vêm da mesma lista (a flag separa) e a busca/limite
    // são aplicados por seção, para um nunca roubar o lugar do outro
    const vendasFiltradas = vendas.filter((v) => !v.orcamento && combinaBusca(v))
    const orcamentosFiltrados = vendas.filter((v) => v.orcamento && combinaBusca(v))

    const vendasVisiveis = vendasFiltradas.slice(0, limiteVendas)
    const orcamentosVisiveis = orcamentosFiltrados.slice(0, limiteOrcamentos)

    return <div className='ultimasVendas'>

        <Loading loading={loading} />

        <div className='buscaVendas'>
            <Search size={18} />
            <input
                type="text"
                placeholder='Buscar por nome da cliente...'
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
            />
        </div>

        <h2>Últimas vendas</h2>

        <div className="tabelaUltimasVendas">
            {vendasFiltradas.length === 0 && <p className='vazioVendas'>{termoBusca ? 'Nenhuma venda encontrada para essa busca.' : 'Nenhuma venda registrada ainda.'}</p>}

            {vendasVisiveis.map((v) => (
                <CartaoVenda
                    key={v.id}
                    venda={v}
                    mostrarPagamento
                    onAlterarStatus={alterarStatus}
                    onAlterarPagamento={alterarPagamento}
                    onGerarDocumento={gerarPrint}
                />
            ))}
        </div>

        {vendasFiltradas.length > limiteVendas && (
            <button className='btnVerMais' onClick={() => setLimiteVendas((l) => l + 10)}>Ver mais vendas</button>
        )}

        <h2>Últimos orçamentos</h2>

        <div className="tabelaUltimosOrcamentos">
            {orcamentosFiltrados.length === 0 && <p className='vazioVendas'>{termoBusca ? 'Nenhum orçamento encontrado para essa busca.' : 'Nenhum orçamento registrado ainda.'}</p>}

            {orcamentosVisiveis.map((v) => (
                <CartaoVenda
                    key={v.id}
                    venda={v}
                    mostrarPagamento={false}
                    onAlterarStatus={alterarStatus}
                    onAlterarPagamento={alterarPagamento}
                    onGerarDocumento={gerarPrint}
                />
            ))}
        </div>

        {orcamentosFiltrados.length > limiteOrcamentos && (
            <button className='btnVerMais' onClick={() => setLimiteOrcamentos((l) => l + 10)}>Ver mais orçamentos</button>
        )}

    </div>
}
