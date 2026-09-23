import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../../lib/app-error.js'
import { criarLeadComercialSchema } from './comercial.schema.js'
import { criarLeadComercial } from './comercial.service.js'

export async function criarLeadComercialController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const resultadoValidacao = criarLeadComercialSchema.safeParse(
      request.body,
    )

    if (!resultadoValidacao.success) {
      const detalhes = resultadoValidacao.error.issues.map((erro) => {
        const campo = erro.path.join('.')

        if (campo) {
          return {
            campo,
            mensagem: erro.message,
          }
        }

        return {
          mensagem: erro.message,
        }
      })

      throw new AppError(
        'Os dados da solicitação são inválidos.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const lead = await criarLeadComercial(resultadoValidacao.data)

    response.status(201).json({
      message:
        'Solicitação recebida com sucesso. Nossa equipe entrará em contato.',
      data: {
        protocolo: lead.id,
        status: lead.status,
        enviadoEm: lead.criadoEm,
      },
    })
  } catch (error) {
    next(error)
  }
}