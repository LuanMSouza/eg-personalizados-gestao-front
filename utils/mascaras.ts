// Máscara de telefone brasileiro feita à mão (sem biblioteca):
// o estado guarda só os dígitos e a exibição formata (00) 00000-0000.
export function mascararTelefone(valor: string): string {
    const d = valor.replace(/\D/g, '').slice(0, 11)

    if (d.length === 0) return ''
    if (d.length <= 2) return `(${d}`
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export function digitosTelefone(valor: string): string {
    return valor.replace(/\D/g, '').slice(0, 11)
}
