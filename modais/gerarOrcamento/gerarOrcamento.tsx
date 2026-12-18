import './gerarOrcamento.css'
import type { Produto } from "../../types"
import { useState } from 'react'
import { api } from '../../axios'
import Loading from '../../componentes/loading/loading'
import { SwalRosa } from '../../utils/swal'
import { mascararTelefone, digitosTelefone } from '../../utils/mascaras'

type GerarOrcamentoProps = {
    sair: () => void
    produtos: Produto[]
}

export default function GerarOrcamento({ sair, produtos }: GerarOrcamentoProps) {

    const [loading, setLoading] = useState(false)

    const hoje = new Date()
    const dataFutura = new Date()
    dataFutura.setDate(hoje.getDate() + 7)
    const formatar = (d: Date) => d.toISOString().split('T')[0]
    const validadeInicial = formatar(dataFutura)


    // Dados clientes
    const [nome, setNome] = useState('')
    const [whatsapp, setWhatsapp] = useState('')
    const [endereco, setEndereco] = useState('')
    const [entrega, setEntrega] = useState(false)
    const [validade, setValidade] = useState(validadeInicial)

    // Produtos
    const [produtoEmCadastro, setProdutoEmCadastro] = useState<string | number>('')
    const [quantidade, setQuantidade] = useState<number | string>('')
    const [valorUnt, setValorUnt] = useState<number | string>('')

    const [produtosAdicionados, setProdutosAdicionados] = useState<any[]>([])

    // Dados adcionais
    const totalItens = produtosAdicionados.reduce((acc, p) => acc + p.valorTotal, 0)
    const [desconto, setDesconto] = useState(0)
    const [txEntrga, setTxEntrega] = useState(0)
    const [observacao, setObservacao] = useState('')

    const formularioLimpo = !nome && !whatsapp && !endereco && !entrega && validade === validadeInicial
        && produtosAdicionados.length === 0 && !produtoEmCadastro && !quantidade && !valorUnt
        && desconto === 0 && txEntrga === 0 && !observacao

    const limparFormulario = () => {
        setNome('')
        setWhatsapp('')
        setEndereco('')
        setEntrega(false)
        setValidade(validadeInicial)
        setProdutoEmCadastro('')
        setQuantidade('')
        setValorUnt('')
        setProdutosAdicionados([])
        setDesconto(0)
        setTxEntrega(0)
        setObservacao('')
    }

    // Fechar com dados preenchidos pede confirmação, igual ao painel de produto
    const fechar = async () => {
        if (!formularioLimpo) {
            const r = await SwalRosa.fire({
                title: 'Sair sem salvar?',
                text: 'As informações que você preencheu vão se perder.',
                icon: 'warning',
                showDenyButton: true,
                confirmButtonText: 'Sair mesmo assim',
                denyButtonText: 'Continuar preenchendo',
                confirmButtonColor: '#85818C',
                denyButtonColor: '#D94685',
            })
            if (!r.isConfirmed) return
        }
        sair()
    }

    const selecionarProduto = (nomeProduto: string) => {
        setProdutoEmCadastro(nomeProduto)

        const produto = produtos.find((p) => p.nome === nomeProduto)
        if (produto) {
            setValorUnt(produto.preco_venda)
        }
    }

    const adicionarProduto = () => {
        if (!produtoEmCadastro || !quantidade || !valorUnt) {
            SwalRosa.fire('Opa...', 'Insira todos os campos antes de adicionar', 'warning')
            return
        }


        const produto = {
            nome: produtoEmCadastro,
            quantidade: quantidade,
            valor_unitario: valorUnt,
            valorTotal: Number(valorUnt) * Number(quantidade),
        }

        setProdutosAdicionados((prev) => [...prev, produto])

        setProdutoEmCadastro('')
        setQuantidade('')
        setValorUnt('')

    }

    const removerProduto = (nome: string) => {
        const novosProdutos = produtosAdicionados.filter((p) => p.nome !== nome)
        setProdutosAdicionados(novosProdutos)
    }

    function formatarValor(valor: number) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(valor);
    }

    const enviar = async () => {

        if (!nome || !validade || produtosAdicionados.length == 0 || entrega && !endereco) {
            SwalRosa.fire('Opa...', 'Estão faltando informações importantes!!', 'warning')
            return
        }

        setLoading(true)


        const dadosParaOBack = {
            nome,
            whatsapp,
            validade,
            itens: produtosAdicionados,
            total: totalItens,
            txEntrga,
            descontoValor: (totalItens / 100) * desconto,
            descontoPorcento: desconto,
            totalFinal: totalItens - ((totalItens / 100) * desconto) + txEntrga,
            obs: observacao,
            endereco
        }

        try {
            const res = await api.post('/gerar/orcamento', dadosParaOBack)

            const base64Image = res.data.image; // A string que você viu no log

            const link = document.createElement('a');

            link.href = base64Image;
            link.download = `orcamento_${Date.now()}.png`; // Nome que terá o arquivo

            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            await SwalRosa.fire({ title: 'Orçamento gerado!', icon: 'success', timer: 1400, showConfirmButton: false })

            limparFormulario()
            sair()

        } catch (error) {
            console.error(error)
            SwalRosa.fire('Não foi dessa vez', 'Aconteceu um problema e o orçamento NÃO foi salvo. Suas informações continuam aqui, é só tentar de novo.', 'error')
        } finally {
            setLoading(false)
        }


    }

    return <div className="Cortina" onClick={fechar}>

        <Loading loading={loading} />

        <div className="Container" onClick={(e) => e.stopPropagation()}>
            <button onClick={fechar} className="sair">X</button>
            <h3 className="TituloModal">Gerar Orçamentos!!</h3>

            <div className="orcamentoContainer">

                <section className="blocoForm">
                <h4>Dados dos clientes</h4>
                <div className='tabela'>
                    <label>Nome do cliente *
                        <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
                    </label>

                    <label>Whatsapp
                        <input type="text" inputMode="tel" placeholder="(00) 00000-0000" value={mascararTelefone(whatsapp)} onChange={(e) => setWhatsapp(digitosTelefone(e.target.value))} />
                    </label>

                    <label>
                        Entrega?
                        <div className='entrega'>
                            {entrega && (
                                <input type="text" value={endereco} onChange={(e) => setEndereco(e.target.value)} />
                            )}

                            <input
                                type="checkbox"
                                checked={entrega}
                                onChange={(e) => setEntrega(e.target.checked)}
                            />
                        </div>
                    </label>

                    <label>Válidade do orçamento *
                        <input type="date" value={validade} onChange={(e) => setValidade(e.target.value)} />
                    </label>

                </div>
                </section>

                <section className="blocoForm">
                <h4>Adicionar itens</h4>
                <div className="tabela">
                    <label>Produtos
                        <select onChange={(e) => selecionarProduto(e.target.value)} value={produtoEmCadastro}>
                            <option disabled value="">Selecione um produto...</option>

                            {produtos.map((p) => {
                                return <option key={p.id} value={p.nome}>
                                    {p.nome}
                                </option>

                            })}
                        </select>

                    </label>

                    <div className='qvt'>

                        <label>Quantidade
                            <input value={quantidade ? quantidade : ''} type="number" onChange={(e) => setQuantidade(e.target.value)} />
                        </label>
                        <label>Preço de cada um
                            <input type="number" value={valorUnt ? valorUnt : ''} onChange={(e) => setValorUnt(e.target.value)} />
                        </label>

                    </div>

                    <button onClick={adicionarProduto} className='adc-produto'>Adicionar Produto!!</button>

                    {/* Mostrando produtos */}
                    <div className='ProdutoExibir'>
                        {produtosAdicionados.length > 0 ?
                            produtosAdicionados.map((p) => {

                                return <div className='produto-adicionado'>
                                    <p>{p.nome}</p>
                                    <p>{Number(p.quantidade)} und</p>
                                    <p>X</p>
                                    <p>{formatarValor(p.valor_unitario)}</p>
                                    <p>=</p>
                                    <p>{formatarValor(p.valorTotal)}</p>
                                    <button onClick={() => removerProduto(p.nome)} className='btn-excluir'>X</button>
                                </div>
                            })
                            : null
                        }
                    </div>

                </div>
                </section>

                <section className="blocoForm">
                <h4>Dados adicionais</h4>
                <div className='tabela'>
                    <div className='Dados'>
                        <label>Total dos itens
                            <input type="text" disabled value={formatarValor(Number(totalItens))} />
                        </label>

                        <label>Desconto (%)
                            <input type="number" value={desconto} onChange={(e) => setDesconto(Number(e.target.value))} />
                        </label>
                    </div>

                    <div className='Dados'>
                        <label>Taxa de entrega
                            <input type="number" inputMode="decimal" disabled={!entrega} value={txEntrga} onChange={(e) => setTxEntrega(Number(e.target.value))} />
                        </label>

                        <label>Total
                            <input type="text" readOnly value={formatarValor(totalItens - ((totalItens / 100) * desconto) + txEntrga)} />
                        </label>
                    </div>

                    <label id='obs'>Observação
                        <textarea value={observacao} onChange={(e) => setObservacao(e.target.value)}>

                        </textarea>
                    </label>


                </div>
                </section>

                <button id='gerar' onClick={enviar}>
                    Gerar orçamento!!
                </button>

            </div>
        </div>

    </div>
}
