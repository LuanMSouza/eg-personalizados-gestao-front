import './ultimasVendas.css'
import { useEffect, useState } from 'react';
import { api } from '../../axios';
import Swal from 'sweetalert2';
import type { Venda } from '../../types';
import { Truck, CircleUser, Target, Banknote, Download, ChevronDown } from 'lucide-react';
import Loading from '../../componentes/loading/loading';

function formatarValor(valor: number) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(valor);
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

    return (
        <div className='cartaoVenda' style={{ opacity: concluido ? .6 : 1 }}>
            <div className='infoCartao'>
                <span className='idCliente'>
                    <span className='idVenda'>#{v.id}</span>
                    <span className='nomeCliente'>{v.cliente}</span>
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
                        <Banknote size={15} />
                    </button>
                )}

                <button className='btnDocumento' onClick={() => onGerarDocumento(v)} title='Gerar documento'>
                    <Download size={15} />
                </button>
            </div>
        </div>
    )
}

export default function UltimasVendas() {

    const [vendas, setVendas] = useState<Venda[]>([])

    const [loading, setLoading] = useState(false)

    const pegarVendas = async () => {
        try {
            const res = await api.get('/vendas')
            setVendas(res.data.data)
        } catch {
            Swal.fire('Opa...', 'ocorreu um erro!!', 'error')
        }

    }

    useEffect(() => {
        pegarVendas()
    }, [])

    const alterarPagamento = (id: number, pagoAtual?: boolean) => {
        const novoStatusPago = !pagoAtual;

        Swal.fire({
            title: 'Tem certeza?',
            text: `Deseja alterar a situação desse pedido para ${novoStatusPago ? 'Pago' : 'Pendente'}?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Sim, alterar!',
            cancelButtonText: 'Cancelar'
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    await api.put(`/vendas/${id}`, { pago: novoStatusPago });

                    setVendas((prev) =>
                        prev.map((v) =>
                            v.id === id ? { ...v, pago: novoStatusPago } : v
                        )
                    );

                    Swal.fire('Sucesso!', 'Status de pagamento atualizado.', 'success');
                } catch (error) {
                    console.error(error);
                    Swal.fire('Erro', 'Não foi possível alterar o pagamento.', 'error');
                }
            }
        });
    };

    const alterarStatus = (id: number, statusAtual?: string) => {
        Swal.fire({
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

                    Swal.fire('Sucesso!', `Pedido agora está em: ${novoStatus}`, 'success');
                } catch (error) {
                    console.error(error);
                    Swal.fire('Erro', 'Não foi possível atualizar o status.', 'error');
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

            Swal.fire('Sucesso!', 'Imagem baixada com sucesso.', 'success');

        } catch (error) {
            console.error(error);
            Swal.fire('Erro', 'Não foi possível gerar a imagem para download.', 'error');
        } finally {
            setLoading(false)
        }
    }

    const vendasAtivas = vendas.filter((v) => !v.orcamento)
    const orcamentosAtivos = vendas.filter((v) => v.orcamento)

    return <div className='ultimasVendas'>

        <Loading loading={loading} />

        <h2>Últimas vendas</h2>

        <div className="tabelaUltimasVendas">
            {vendasAtivas.length === 0 && <p className='vazioVendas'>Nenhuma venda registrada ainda.</p>}

            {vendasAtivas.map((v) => (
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

        <h2>Últimos orçamentos</h2>

        <div className="tabelaUltimosOrcamentos">
            {orcamentosAtivos.length === 0 && <p className='vazioVendas'>Nenhum orçamento registrado ainda.</p>}

            {orcamentosAtivos.map((v) => (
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

    </div>
}
