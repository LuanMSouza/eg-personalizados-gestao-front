// Foto de celular chega com 4-8MB. Antes de mandar pro servidor, reduz pra no
// máximo 1600px no lado maior e salva como JPEG. O catálogo fica mais leve e o
// upload termina rápido mesmo no 4G.

const LADO_MAXIMO = 1600
const QUALIDADE = 0.85

export async function reduzirImagem(arquivo: File): Promise<File> {
    // GIF/SVG ou arquivo que o navegador não consegue desenhar: manda como veio
    if (!arquivo.type.startsWith('image/') || arquivo.type === 'image/gif' || arquivo.type === 'image/svg+xml') {
        return arquivo
    }

    try {
        const bitmap = await createImageBitmap(arquivo)
        const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height))

        // Já é pequena e leve: não mexe
        if (escala === 1 && arquivo.size < 800 * 1024) {
            bitmap.close()
            return arquivo
        }

        const canvas = document.createElement('canvas')
        canvas.width = Math.round(bitmap.width * escala)
        canvas.height = Math.round(bitmap.height * escala)
        const ctx = canvas.getContext('2d')
        if (!ctx) return arquivo

        // Fundo branco pra PNG com transparência não virar preto no JPEG
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        bitmap.close()

        const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', QUALIDADE))
        if (!blob || blob.size >= arquivo.size) return arquivo

        const nome = arquivo.name.replace(/\.[^.]+$/, '') + '.jpg'
        return new File([blob], nome, { type: 'image/jpeg' })
    } catch {
        return arquivo
    }
}
