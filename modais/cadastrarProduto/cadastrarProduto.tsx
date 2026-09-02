import { useState } from "react"
import { NumericFormat } from 'react-number-format';
import Swal from "sweetalert2";
import { api } from "../../axios";
import type { Produto } from "../../types";
import Loading from "../../componentes/loading/loading";

type CadastrarProdutosProps = {
    sair: () => void
    atualizarProduto: (p: Produto) => void;
}

export default function CadastrarProduto({ sair, atualizarProduto }: CadastrarProdutosProps) {

    const [loading, setLoading] = useState(false)

    const [nomeProduto, setNomeProduto] = useState('')
    const [custoProduto, setCustoProduto] = useState<number | undefined>()
    const [valorProduto, setValorProduto] = useState<number | undefined>()
    const [obsProduto, setObsProduto] = useState('')
    const [descricaoProduto, setDescricaoProduto] = useState('')

    const cadastrar = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!nomeProduto || !custoProduto || !valorProduto) {
            Swal.fire('Opa...', 'Todos os campos são obrigatórios!!', 'warning')
            return
        }

        setLoading(true)

        try {
            const res = await api.post('/produtos', {
                nome: nomeProduto,
                valor: valorProduto,
                custo: custoProduto,
                obs: obsProduto || undefined,
                descricao: descricaoProduto || undefined
            })

            Swal.fire('Boa!', 'Produto cadastrado com sucesso!', 'success')

            atualizarProduto(res.data.data)


            setNomeProduto('')
            setCustoProduto(undefined)
            setValorProduto(undefined)
            setObsProduto('')
            setDescricaoProduto('')

            sair()

        } catch (error: any) {
            const mensagem = error.response?.data?.error || 'Erro ao salvar produto.'
            Swal.fire('Erro!', mensagem, 'error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="Cortina" onClick={sair}>

            <Loading loading={loading} />

            <div className="Container" onClick={(e) => e.stopPropagation()}>
                <button onClick={sair} className="sair">X</button>
                <h3 className="TituloModal">Cadastrar produto</h3>

                <form className="FormModal" onSubmit={cadastrar}>
                    <label>Nome do produto
                        <input
                            value={nomeProduto}
                            onChange={(e) => setNomeProduto(e.target.value)}
                            type="text" />
                    </label>

                    <label>Custo aprox.
                        <NumericFormat
                            value={custoProduto}
                            onValueChange={(values) => setCustoProduto(values.floatValue)}
                            thousandSeparator="."
                            decimalSeparator=","
                            prefix="R$ "
                            decimalScale={2}
                            fixedDecimalScale
                            allowNegative={false}
                        />
                    </label>

                    <label>Preço de venda
                        <NumericFormat
                            value={valorProduto}
                            onValueChange={(values) => setValorProduto(values.floatValue)}
                            thousandSeparator="."
                            decimalSeparator=","
                            prefix="R$ "
                            decimalScale={2}
                            fixedDecimalScale
                            allowNegative={false}
                        />
                    </label>

                    <label>Observação
                        <input
                            value={obsProduto}
                            onChange={(e) => setObsProduto(e.target.value)}
                            type="text"
                            placeholder="Opcional... (selo exibido sobre a foto)" />
                    </label>

                    <label>Descrição
                        <textarea
                            value={descricaoProduto}
                            onChange={(e) => setDescricaoProduto(e.target.value)}
                            placeholder="Opcional... (texto exibido no catálogo do site)" />
                    </label>

                    <button type="submit">Cadastrar!</button>
                </form>
            </div>
        </div>
    )
}