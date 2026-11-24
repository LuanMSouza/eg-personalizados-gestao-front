import './produtoPainel.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { NumericFormat } from 'react-number-format'
import Swal from 'sweetalert2'
import { ImagePlus, Trash2, X, Star, ExternalLink } from 'lucide-react'
import { isAxiosError } from 'axios'
import { api } from '../../axios'
import type { Imagens, Produto } from '../../types'
import { reduzirImagem } from '../../utils/imagem'

type ProdutoPainelProps = {
    produto: Produto | null          // null = cadastrar um novo
    fotos: Imagens[]                 // fotos já salvas deste produto
    sair: () => void
    aoSalvar: (p: Produto) => void
    aoMudarFotos: (produtoId: number, fotos: Imagens[]) => void
}

type Pendente = { arquivo: File, preview: string }

const LIMITE_DESCRICAO = 1000
const LIMITE_SELO = 255

function formatarValor(valor: number) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor)
}

export default function ProdutoPainel({ produto, fotos, sair, aoSalvar, aoMudarFotos }: ProdutoPainelProps) {

    const [produtoId, setProdutoId] = useState<number | null>(produto?.id ? Number(produto.id) : null)
    const novo = produtoId === null

    const inicial = useMemo(() => ({
        nome: produto?.nome ?? '',
        preco_venda: produto ? Number(produto.preco_venda) : undefined as number | undefined,
        preco_custo: produto ? Number(produto.preco_custo) : undefined as number | undefined,
        obs: produto?.obs ?? '',
        descricao: produto?.descricao ?? '',
    }), [produto])

    const [form, setForm] = useState(inicial)
    const [salvo, setSalvo] = useState(inicial)
    const alterado = JSON.stringify(form) !== JSON.stringify(salvo)

    const [listaFotos, setListaFotos] = useState<Imagens[]>(fotos)
    const [pendentes, setPendentes] = useState<Pendente[]>([])   // só no cadastro novo
    const [fotoAtiva, setFotoAtiva] = useState(0)
    const [enviando, setEnviando] = useState(0)
    const [salvando, setSalvando] = useState(false)
    const inputFoto = useRef<HTMLInputElement>(null)

    // libera as prévias da memória quando fecha
    useEffect(() => () => pendentes.forEach((p) => URL.revokeObjectURL(p.preview)), [])  // eslint-disable-line react-hooks/exhaustive-deps

    // trava a rolagem da página de trás enquanto o painel está aberto
    useEffect(() => {
        const antes = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => { document.body.style.overflow = antes }
    }, [])

    const galeria: { url: string, id?: number }[] = novo
        ? pendentes.map((p) => ({ url: p.preview }))
        : listaFotos.map((f) => ({ url: f.img_url, id: f.id }))

    const ativa = galeria[Math.min(fotoAtiva, galeria.length - 1)]

    const lucro = (form.preco_venda ?? 0) - (form.preco_custo ?? 0)
    const margem = form.preco_venda ? Math.round((lucro / form.preco_venda) * 100) : 0

    const fechar = async () => {
        if (alterado || pendentes.length > 0) {
            const r = await Swal.fire({
                title: 'Sair sem salvar?',
                text: 'As alterações que você fez vão se perder.',
                icon: 'warning',
                showDenyButton: true,
                confirmButtonText: 'Sair mesmo assim',
                denyButtonText: 'Continuar editando',
                confirmButtonColor: '#85818C',
                denyButtonColor: '#D94685',
            })
            if (!r.isConfirmed) return
        }
        sair()
    }

    // ---------- fotos ----------

    const enviarFoto = async (arquivo: File, idProduto: number) => {
        const pronto = await reduzirImagem(arquivo)
        const formData = new FormData()
        formData.append('produto_id', String(idProduto))
        formData.append('imagem', pronto)
        const res = await api.post('/imagens/uppload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        })
        return res.data.data as Imagens
    }

    const escolherFotos = async (arquivos: FileList | null) => {
        if (!arquivos || arquivos.length === 0) return
        const lista = Array.from(arquivos)

        // cadastro novo: guarda e sobe junto quando salvar
        if (novo) {
            setPendentes((prev) => [...prev, ...lista.map((a) => ({ arquivo: a, preview: URL.createObjectURL(a) }))])
            setFotoAtiva(pendentes.length)
            return
        }

        // produto existente: sobe na hora
        setEnviando(lista.length)
        const novas: Imagens[] = []
        let falhas = 0
        for (const arquivo of lista) {
            try {
                const foto = await enviarFoto(arquivo, produtoId)
                novas.push({ ...foto, produto_id: produtoId, produtos: { nome: form.nome } })
            } catch {
                falhas++
            }
            setEnviando((n) => n - 1)
        }

        if (novas.length) {
            const atualizada = [...listaFotos, ...novas]
            setListaFotos(atualizada)
            setFotoAtiva(atualizada.length - 1)
            aoMudarFotos(produtoId, atualizada)
        }

        if (falhas) {
            Swal.fire('Opa...', falhas === 1 ? 'Uma foto não subiu. Tenta de novo?' : `${falhas} fotos não subiram. Tenta de novo?`, 'error')
        }
    }

    const excluirFoto = async (indice: number) => {
        if (novo) {
            setPendentes((prev) => {
                URL.revokeObjectURL(prev[indice].preview)
                return prev.filter((_, i) => i !== indice)
            })
            setFotoAtiva(0)
            return
        }

        const foto = listaFotos[indice]
        const r = await Swal.fire({
            title: 'Excluir esta foto?',
            text: 'Ela some do catálogo do site também.',
            imageUrl: foto.img_url,
            imageHeight: 160,
            showDenyButton: true,
            confirmButtonText: 'Excluir',
            denyButtonText: 'Cancelar',
            confirmButtonColor: '#d33',
            denyButtonColor: '#85818C',
        })
        if (!r.isConfirmed) return

        try {
            await api.delete(`/imagens/${foto.id}`)
            const atualizada = listaFotos.filter((f) => f.id !== foto.id)
            setListaFotos(atualizada)
            setFotoAtiva(0)
            aoMudarFotos(produtoId!, atualizada)
        } catch {
            Swal.fire('Opa...', 'Não consegui excluir a foto.', 'error')
        }
    }

    // ---------- salvar ----------

    const salvar = async (e?: React.FormEvent) => {
        e?.preventDefault()

        if (!form.nome.trim() || !form.preco_venda || !form.preco_custo) {
            Swal.fire('Falta pouco', 'Preencha nome, preço de venda e custo.', 'warning')
            return
        }

        const corpo = {
            nome: form.nome.trim(),
            valor: form.preco_venda,
            custo: form.preco_custo,
            obs: form.obs.trim() || undefined,
            descricao: form.descricao.trim() || undefined,
        }

        setSalvando(true)
        try {
            if (novo) {
                const res = await api.post('/produtos', corpo)
                const criado: Produto = res.data.data
                const id = Number(criado.id)
                aoSalvar(criado)

                // sobe as fotos escolhidas antes de salvar
                const subidas: Imagens[] = []
                let falhas = 0
                setEnviando(pendentes.length)
                for (const p of pendentes) {
                    try {
                        const foto = await enviarFoto(p.arquivo, id)
                        subidas.push({ ...foto, produto_id: id, produtos: { nome: corpo.nome } })
                    } catch {
                        falhas++
                    }
                    setEnviando((n) => n - 1)
                }
                pendentes.forEach((p) => URL.revokeObjectURL(p.preview))
                setPendentes([])
                if (subidas.length) aoMudarFotos(id, subidas)

                setProdutoId(id)
                setListaFotos(subidas)
                setFotoAtiva(0)
                setSalvo(form)

                if (falhas) {
                    Swal.fire('Produto salvo', `Mas ${falhas === 1 ? 'uma foto não subiu' : falhas + ' fotos não subiram'}. Adiciona de novo aqui no painel.`, 'warning')
                } else {
                    Swal.fire({ title: 'Produto cadastrado!', icon: 'success', timer: 1400, showConfirmButton: false })
                }
            } else {
                const res = await api.put('/produtos', { id: produtoId, ...corpo })
                aoSalvar(res.data.data)
                setSalvo(form)
                Swal.fire({ title: 'Salvo!', icon: 'success', timer: 1200, showConfirmButton: false })
            }
        } catch (error) {
            const msg = isAxiosError(error) ? error.response?.data?.error : undefined
            Swal.fire('Opa...', typeof msg === 'string' ? msg : 'Não consegui salvar. Tenta de novo?', 'error')
        } finally {
            setSalvando(false)
        }
    }

    return (
        <div className="Cortina painelCortina" onClick={fechar}>
            <div className="painelProduto" onClick={(e) => e.stopPropagation()}>

                <header className="painelTopo">
                    <div>
                        <span className="painelEtiqueta">{novo ? 'Novo produto' : 'Editar produto'}</span>
                        <h3>{form.nome.trim() || 'Sem nome'}</h3>
                    </div>
                    <button className="painelFechar" onClick={fechar} aria-label="Fechar"><X size={22} /></button>
                </header>

                <div className="painelCorpo">

                    {/* ---------- Fotos ---------- */}
                    <section className="painelFotos">
                        <div className="fotoGrande">
                            {ativa ? (
                                <>
                                    <img src={ativa.url} alt={form.nome} />
                                    {fotoAtiva === 0 && (
                                        <span className="seloCapa"><Star size={13} /> Capa no site</span>
                                    )}
                                    <button className="excluirFotoGrande" onClick={() => excluirFoto(Math.min(fotoAtiva, galeria.length - 1))}>
                                        <Trash2 size={16} /> Excluir
                                    </button>
                                </>
                            ) : (
                                <button className="semFotoGrande" onClick={() => inputFoto.current?.click()}>
                                    <ImagePlus size={36} />
                                    <strong>Adicionar fotos</strong>
                                    <span>Produto sem foto não aparece no catálogo do site</span>
                                </button>
                            )}
                        </div>

                        <div className="miniaturas">
                            {galeria.map((f, i) => (
                                <button
                                    key={f.id ?? f.url}
                                    className={`miniatura ${i === fotoAtiva ? 'ativa' : ''}`}
                                    onClick={() => setFotoAtiva(i)}
                                    aria-label={`Foto ${i + 1}`}
                                >
                                    <img src={f.url} alt="" />
                                </button>
                            ))}

                            {Array.from({ length: enviando }).map((_, i) => (
                                <div key={'env' + i} className="miniatura enviando"><span /></div>
                            ))}

                            <button className="miniatura adicionar" onClick={() => inputFoto.current?.click()} aria-label="Adicionar foto">
                                <ImagePlus size={22} />
                                <span>Adicionar</span>
                            </button>

                            <input
                                ref={inputFoto}
                                type="file"
                                accept="image/*"
                                multiple
                                hidden
                                onChange={(e) => {
                                    escolherFotos(e.target.files)
                                    e.target.value = ''
                                }}
                            />
                        </div>

                        {galeria.length > 1 && (
                            <p className="dicaFotos">A primeira foto é a capa no catálogo.</p>
                        )}
                        {novo && pendentes.length > 0 && (
                            <p className="dicaFotos">As fotos sobem quando você salvar o produto.</p>
                        )}
                    </section>

                    {/* ---------- Dados ---------- */}
                    <form className="painelDados" onSubmit={salvar} id="formProduto">

                        <label>Nome
                            <input
                                value={form.nome}
                                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                                placeholder="Ex.: Caixa Milk"
                                maxLength={255}
                                type="text" />
                        </label>

                        <div className="linhaPrecos">
                            <label>Preço de venda
                                <NumericFormat
                                    value={form.preco_venda ?? ''}
                                    onValueChange={(v) => setForm((f) => ({ ...f, preco_venda: v.floatValue }))}
                                    thousandSeparator="." decimalSeparator="," prefix="R$ "
                                    decimalScale={2} fixedDecimalScale allowNegative={false}
                                    inputMode="decimal"
                                    placeholder="R$ 0,00"
                                />
                            </label>

                            <label>Custo
                                <NumericFormat
                                    value={form.preco_custo ?? ''}
                                    onValueChange={(v) => setForm((f) => ({ ...f, preco_custo: v.floatValue }))}
                                    thousandSeparator="." decimalSeparator="," prefix="R$ "
                                    decimalScale={2} fixedDecimalScale allowNegative={false}
                                    inputMode="decimal"
                                    placeholder="R$ 0,00"
                                />
                            </label>
                        </div>

                        {!!form.preco_venda && !!form.preco_custo && (
                            <p className={`lucro ${lucro < 0 ? 'negativo' : ''}`}>
                                Lucro por unidade: <strong>{formatarValor(lucro)}</strong> ({margem}%)
                            </p>
                        )}

                        <label>Selo na foto <small>opcional</small>
                            <input
                                value={form.obs}
                                onChange={(e) => setForm({ ...form, obs: e.target.value })}
                                placeholder="Ex.: Mais vendido, Novidade, Mínimo 10 un."
                                maxLength={LIMITE_SELO}
                                type="text" />
                        </label>

                        <label>Descrição <small>opcional, aparece ao abrir o produto no site</small>
                            <textarea
                                value={form.descricao}
                                onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                                placeholder="Tamanho, material, o que vem no kit, prazo..."
                                maxLength={LIMITE_DESCRICAO}
                                rows={6} />
                            <span className="contador">{form.descricao.length}/{LIMITE_DESCRICAO}</span>
                        </label>

                        {!novo && (
                            <a className="verNoSite" href="https://egpersonalizados.com.br/catalogo" target="_blank" rel="noreferrer">
                                Ver o catálogo no site <ExternalLink size={14} />
                            </a>
                        )}
                    </form>
                </div>

                <footer className="painelRodape">
                    <span className={`statusSalvo ${alterado ? 'pendente' : ''}`}>
                        {salvando ? 'Salvando...' : enviando ? `Enviando ${enviando} foto${enviando > 1 ? 's' : ''}...` : alterado ? 'Alterações não salvas' : novo ? '' : 'Tudo salvo'}
                    </span>
                    <div className="painelBotoes">
                        <button type="button" className="btnSecundario" onClick={fechar}>Fechar</button>
                        <button
                            type="submit"
                            form="formProduto"
                            className="btnPrimario"
                            disabled={salvando || enviando > 0 || (!novo && !alterado)}
                        >
                            {novo ? 'Cadastrar produto' : 'Salvar'}
                        </button>
                    </div>
                </footer>

            </div>
        </div>
    )
}
