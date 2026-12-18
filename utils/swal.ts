import Swal from 'sweetalert2'

// Alertas com a cara do sistema (botão rosa), em vez do azul/vermelho padrão da biblioteca.
// Usar nos fluxos novos/alterados: SwalRosa.fire(...)
export const SwalRosa = Swal.mixin({
    confirmButtonColor: '#D94685',
    cancelButtonColor: '#85818C',
})
