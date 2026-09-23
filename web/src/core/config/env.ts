const apiUrl = import.meta.env.VITE_API_URL?.trim()

if (!apiUrl) {
  throw new Error('A variável VITE_API_URL não foi configurada.')
}

export const env = Object.freeze({
  apiUrl: apiUrl.replace(/\/+$/, ''),
})