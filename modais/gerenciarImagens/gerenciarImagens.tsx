import { useEffect, useMemo, useState } from 'react'
import type { Imagens, Produto } from '../../types'
import './gerenciarImagens.css'
import { api } from '../../axios'
import Swal from 'sweetalert2'
import Loading from '../../componentes/loading/loading'
import { UploadCloud, Trash2, ImageOff } from 'lucide-react'

type gerenciarImagensProps = {
    sair: () => void
    produtos: Produto[]
}

export default function GerenciarImagens({ sair, produtos }: gerenciarImagensProps) {

    const [loading, setLoading] = useState(false)

    const [produto, setProduto] = useState('')
    const [imagem, setImagem] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const [imagensNoBanco, setImagensNoBanco] = useState<Imagens[]>([])
    const [filtro, setFiltro] = useState('')

    const pegarImagens = async () => {
        const res = await api.get('/imagens')
        setImagensNoBanco(res.data)
    }

    const excluirImagem = (i: Imagens) => {
        Swal.fire({
            title: 'Tem certeza?',
            text: `Deseja excluir a imagem do produto ${i.produtos?.nome}? Essa ação não pode ser desfeita!!`,
            icon: 'warning',
            showDenyButton: true,
            confirmButtonText: 'Excluir!!',
            denyButtonText: 'Cancelar!',
            confirmButtonColor: '#d33',
            denyButtonColor: '#3085d6',
        }).then(async (result) => {
            if (result.isConfirmed) {
                const res = await api.delete(`/imagens/${i.id}`)
                if (res.data.ok) {
                    setImagensNoBanco(prev => prev.filter(item => item.id !== i.id));
                }
                Swal.fire('Deletado!', '', 'success');
            }
        });
    }

    useEffect(() => {
        pegarImagens()
    }, [])

    useEffect(() => {
        if (!imagem) {
            setPreviewUrl(null)
            return
        }
        const url = URL.createObjectURL(imagem)
        setPreviewUrl(url)
        return () => URL.revokeObjectURL(url)
    }, [imagem])

    const uparImagem = async () => {

        if (!produto || !imagem) {
            Swal.fire('Opa...', 'Selecione um produto e uma imagem antes de enviar', 'warning')
            return
        }

        setLoading(true)

        try {
            const formData = new FormData();

            formData.append('produto_id', String(produto));
            formData.append('imagem', imagem);

            const res = await api.post('/imagens/uppload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            if (res.data.data) {
                setImagensNoBanco(prev => [...prev, res.data.data])
            }

            Swal.fire('Sucesso!', 'Imagem salva.', 'success');
            setProduto('')
            setImagem(null)

        } catch {
            Swal.fire('Erro', 'Falha no upload', 'error');
        } finally {
            setLoading(false)
        }
    }

    const imagensFiltradas = useMemo(() => {
        if (!filtro) return imagensNoBanco
        return imagensNoBanco.filter((i) =>
            i.produtos?.nome?.toLowerCase().includes(filtro.toLowerCase())
        )
    }, [imagensNoBanco, filtro])

    return <div className="Cortina">

        <Loading loading={loading} />

        <div className="Container containerImagens">
            <button onClick={sair} className="sair">X</button>

            <div className="scrollImagens">

                <h3 className="TituloModal">Gestão de imagens</h3>
                <p className="subtituloModal">Envie novas fotos dos produtos ou remova as que não usa mais.</p>

                {/* adicionar Imagem */}
                <div className="adicionarImagem">
                    <div className="camposUpload">
                        <label>Produto
                            <select value={produto} onChange={(e) => setProduto(e.target.value)}>
                                <option disabled value="">Selecione um produto...</option>

                                {produtos.map((p) => (
                                    <option value={p.id} key={p.id}>
                                        {p.nome}
                                    </option>
                                ))}

                            </select>
                        </label>

                        <label className='imagem'>Imagem
                            <input
                                onChange={(e) => {
                                    const arquivo = e.target.files?.[0];
                                    if (arquivo) {
                                        setImagem(arquivo);
                                    }
                                }}
                                type="file"
                                accept="image/*"
                            />
                        </label>

                        <button id='uparImg' onClick={uparImagem}>
                            <UploadCloud size={20} />
                            Enviar imagem
                        </button>
                    </div>

                    <div className="previewUpload">
                        {previewUrl ? (
                            <img src={previewUrl} alt="Pré-visualização" />
                        ) : (
                            <div className="previewVazio">
                                <ImageOff size={28} />
                                <span>Pré-visualização</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className='divisor'>
                    <div />
                    <p>Imagens cadastradas ({imagensNoBanco.length})</p>
                </div>

                <label className="filtroImagens">
                    <input
                        type="text"
                        placeholder="Filtrar por produto..."
                        value={filtro}
                        onChange={(e) => setFiltro(e.target.value)}
                    />
                </label>

                {/* Gerenciar imagens */}
                <div className='imagensNoBanco'>

                    {imagensFiltradas.length === 0 && (
                        <p className="vazioImagens">Nenhuma imagem encontrada.</p>
                    )}

                    {imagensFiltradas.map((i) => (
                        <div key={i.id} className="card">
                            <img src={i.img_url} alt={i.produtos?.nome} />
                            <button
                                className="btnExcluirImagem"
                                onClick={() => excluirImagem(i)}
                                aria-label="Excluir imagem"
                                title="Excluir imagem"
                            >
                                <Trash2 size={16} />
                            </button>
                            <p>{i.produtos?.nome}</p>
                        </div>
                    ))}

                </div>
            </div>


        </div>
    </div >
}
