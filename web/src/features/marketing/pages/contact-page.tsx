import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  Send,
} from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'

import logoGorilaZone from '@/assets/logo_gorilazone.png'
import {
  contatoComercialSchema,
  type FormularioContatoComercial,
} from '@/features/marketing/schemas/contato.schema'
import {
  enviarSolicitacaoComercial,
  type ConfirmacaoSolicitacaoComercial,
} from '@/features/marketing/services/contato.service'

import styles from './contact-page.module.css'

type RespostaErroApi = {
  error?: {
    code?: string
    message?: string
  }
}

function obterMensagemErro(error: unknown): string {
  if (isAxiosError<RespostaErroApi>(error)) {
    if (!error.response) {
      return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'
    }

    return (
      error.response.data?.error?.message ??
      'Não foi possível enviar sua solicitação.'
    )
  }

  return 'Ocorreu um erro inesperado. Tente novamente.'
}

export function ContactPage() {
  const [confirmacao, setConfirmacao] =
    useState<ConfirmacaoSolicitacaoComercial | null>(null)

  const [erroEnvio, setErroEnvio] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormularioContatoComercial>({
    resolver: zodResolver(contatoComercialSchema),
    defaultValues: {
      nomeResponsavel: '',
      email: '',
      telefone: '',
      nomeAcademia: '',
      quantidadeAlunos: '',
      cidade: '',
      estado: '',
      mensagem: '',
      consentimentoContato: false,
    },
  })

  async function enviarFormulario(
    dados: FormularioContatoComercial,
  ): Promise<void> {
    setErroEnvio(null)

    try {
      const resposta = await enviarSolicitacaoComercial(dados)

      setConfirmacao(resposta.data)
      reset()
    } catch (error) {
      setErroEnvio(obterMensagemErro(error))
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <Link
            to="/"
            className={styles.brand}
            aria-label="Página inicial da GorilaZone"
          >
            <img
              src={logoGorilaZone}
              alt=""
              className={styles.logo}
            />

            <span>GORILAZONE</span>
          </Link>

          <Link to="/" className={styles.backLink}>
            <ArrowLeft size={18} aria-hidden="true" />
            Voltar ao início
          </Link>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.presentation}>
          <span className={styles.eyebrow}>
            Demonstração da plataforma
          </span>

          <h1>
            Descubra como a GorilaZone pode fortalecer sua academia.
          </h1>

          <p className={styles.presentationText}>
            Conte um pouco sobre sua operação. A equipe GzSquad
            analisará as informações e entrará em contato pelos dados
            informados.
          </p>

          <div className={styles.benefits}>
            <article className={styles.benefit}>
              <Building2 aria-hidden="true" />

              <div>
                <strong>Atendimento direcionado</strong>
                <span>
                  A demonstração será preparada considerando o perfil
                  da sua academia.
                </span>
              </div>
            </article>

            <article className={styles.benefit}>
              <Clock3 aria-hidden="true" />

              <div>
                <strong>Apresentação objetiva</strong>
                <span>
                  Conheça os recursos de gestão, acompanhamento e
                  retenção de alunos.
                </span>
              </div>
            </article>

            <article className={styles.benefit}>
              <LockKeyhole aria-hidden="true" />

              <div>
                <strong>Dados protegidos</strong>
                <span>
                  Suas informações serão utilizadas exclusivamente para
                  o retorno comercial solicitado.
                </span>
              </div>
            </article>
          </div>
        </section>

        {confirmacao ? (
          <section
            className={styles.successCard}
            aria-live="polite"
          >
            <div className={styles.successIcon}>
              <CheckCircle2 size={42} aria-hidden="true" />
            </div>

            <span className={styles.successLabel}>
              Solicitação enviada
            </span>

            <h2>Recebemos seu interesse na GorilaZone.</h2>

            <p>
              Seus dados foram registrados com segurança. A equipe
              GzSquad poderá entrar em contato para apresentar a
              plataforma.
            </p>

            <div className={styles.protocol}>
              <span>Protocolo</span>
              <strong>{confirmacao.protocolo}</strong>
            </div>

            <Link to="/" className={styles.returnButton}>
              Voltar para a página inicial
            </Link>
          </section>
        ) : (
          <section className={styles.formCard}>
            <div className={styles.formHeading}>
              <span>Solicite uma demonstração</span>
              <h2>Vamos conhecer sua academia</h2>
              <p>
                Os campos marcados com asterisco são obrigatórios.
              </p>
            </div>

            <form
              className={styles.form}
              onSubmit={handleSubmit(enviarFormulario)}
              noValidate
            >
              <div className={styles.fieldGrid}>
                <div className={styles.field}>
                  <label htmlFor="nomeResponsavel">
                    Nome do responsável *
                  </label>

                  <input
                    id="nomeResponsavel"
                    type="text"
                    autoComplete="name"
                    maxLength={160}
                    aria-invalid={Boolean(errors.nomeResponsavel)}
                    {...register('nomeResponsavel')}
                  />

                  {errors.nomeResponsavel && (
                    <span className={styles.fieldError}>
                      {errors.nomeResponsavel.message}
                    </span>
                  )}
                </div>

                <div className={styles.field}>
                  <label htmlFor="email">E-mail profissional *</label>

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    aria-invalid={Boolean(errors.email)}
                    {...register('email')}
                  />

                  {errors.email && (
                    <span className={styles.fieldError}>
                      {errors.email.message}
                    </span>
                  )}
                </div>

                <div className={styles.field}>
                  <label htmlFor="telefone">Telefone com DDD *</label>

                  <input
                    id="telefone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="(11) 99999-9999"
                    maxLength={30}
                    aria-invalid={Boolean(errors.telefone)}
                    {...register('telefone')}
                  />

                  {errors.telefone && (
                    <span className={styles.fieldError}>
                      {errors.telefone.message}
                    </span>
                  )}
                </div>

                <div className={styles.field}>
                  <label htmlFor="nomeAcademia">
                    Nome da academia *
                  </label>

                  <input
                    id="nomeAcademia"
                    type="text"
                    autoComplete="organization"
                    maxLength={160}
                    aria-invalid={Boolean(errors.nomeAcademia)}
                    {...register('nomeAcademia')}
                  />

                  {errors.nomeAcademia && (
                    <span className={styles.fieldError}>
                      {errors.nomeAcademia.message}
                    </span>
                  )}
                </div>

                <div className={styles.field}>
                  <label htmlFor="quantidadeAlunos">
                    Quantidade aproximada de alunos
                  </label>

                  <input
                    id="quantidadeAlunos"
                    type="text"
                    inputMode="numeric"
                    placeholder="Ex.: 250"
                    aria-invalid={Boolean(errors.quantidadeAlunos)}
                    {...register('quantidadeAlunos')}
                  />

                  {errors.quantidadeAlunos && (
                    <span className={styles.fieldError}>
                      {errors.quantidadeAlunos.message}
                    </span>
                  )}
                </div>

                <div className={styles.locationGrid}>
                  <div className={styles.field}>
                    <label htmlFor="cidade">Cidade</label>

                    <input
                      id="cidade"
                      type="text"
                      autoComplete="address-level2"
                      maxLength={120}
                      aria-invalid={Boolean(errors.cidade)}
                      {...register('cidade')}
                    />

                    {errors.cidade && (
                      <span className={styles.fieldError}>
                        {errors.cidade.message}
                      </span>
                    )}
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="estado">UF</label>

                    <input
                      id="estado"
                      type="text"
                      autoComplete="address-level1"
                      placeholder="SP"
                      maxLength={2}
                      aria-invalid={Boolean(errors.estado)}
                      {...register('estado')}
                    />

                    {errors.estado && (
                      <span className={styles.fieldError}>
                        {errors.estado.message}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="mensagem">
                  O que você deseja melhorar na gestão?
                </label>

                <textarea
                  id="mensagem"
                  rows={5}
                  maxLength={2000}
                  placeholder="Conte brevemente sobre os principais desafios da sua academia."
                  aria-invalid={Boolean(errors.mensagem)}
                  {...register('mensagem')}
                />

                {errors.mensagem && (
                  <span className={styles.fieldError}>
                    {errors.mensagem.message}
                  </span>
                )}
              </div>

              <div className={styles.consentArea}>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    {...register('consentimentoContato')}
                  />

                  <span>
                    Autorizo a GzSquad a utilizar os dados informados
                    exclusivamente para entrar em contato sobre a
                    plataforma GorilaZone.
                  </span>
                </label>

                {errors.consentimentoContato && (
                  <span className={styles.fieldError}>
                    {errors.consentimentoContato.message}
                  </span>
                )}
              </div>

              {erroEnvio && (
                <div
                  className={styles.submitError}
                  role="alert"
                >
                  {erroEnvio}
                </div>
              )}

              <button
                type="submit"
                className={styles.submitButton}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  'Enviando solicitação...'
                ) : (
                  <>
                    <Send size={19} aria-hidden="true" />
                    Solicitar demonstração
                  </>
                )}
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  )
}