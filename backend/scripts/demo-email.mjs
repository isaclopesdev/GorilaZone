import { SMTPServer } from 'smtp-server'

// Caixa descartável de demonstração, restrita a endereços fictícios.
const servidor = new SMTPServer({
  authOptional: true,
  disabledCommands: ['AUTH', 'STARTTLS'],
  size: 16_384,
  onRcptTo(endereco, _sessao, concluir) {
    if (!/^[^@\s]+@example\.com$/i.test(endereco.address)) {
      return concluir(Object.assign(new Error('Use um endereço @example.com.'), { responseCode: 550 }))
    }
    concluir()
  },
  onData(fluxo, sessao, concluir) {
    let mensagem = ''
    fluxo.setEncoding('utf8')
    fluxo.on('data', (parte) => {
      if (mensagem.length <= 16_384) mensagem += parte
    })
    fluxo.once('error', concluir)
    fluxo.once('end', () => {
      if (fluxo.sizeExceeded) {
        return concluir(Object.assign(new Error('Mensagem acima do limite.'), { responseCode: 552 }))
      }
      const codigo = /\b(?:[A-F0-9]{4}-){4}[A-F0-9]{4}\b/.exec(mensagem)?.[0]
      if (codigo) {
        console.log('Código de demonstração para ' + sessao.envelope.rcptTo[0].address + ' — ' + codigo)
      }
      concluir()
    })
  },
})
servidor.on('error', (erro) => {
  console.error('Caixa local indisponível.', erro.message)
  process.exitCode = 1
})
servidor.listen(2526, '127.0.0.1', () => console.log('Caixa de demonstração em 127.0.0.1:2526.'))
