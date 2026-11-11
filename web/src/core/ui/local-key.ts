let proximaChave = 0
/** Identificador de linha do formulário; não é um ID de segurança ou de banco. */
export function criarChaveFormulario(): string {
  proximaChave += 1
  return 'linha-formulario-' + proximaChave
}
