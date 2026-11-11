import { zodResolver } from '@hookform/resolvers/zod'
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router-dom'

import atletaLogin from '@/assets/login_athlete.png'
import logoGorilaZone from '@/assets/logo_gorilazone.png'
import { normalizarErroApi } from '@/core/http/api-error'
import { useAuth } from '@/features/auth/context/auth.context'
import {
  loginSchema,
  type LoginFormData,
} from '@/features/auth/schemas/login.schema'

import styles from './login-page.module.css'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const convite = location.state as { email?: string; academiaSlug?: string; academiaNome?: string } | null
  const { entrar } = useAuth()

  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erroDaApi, setErroDaApi] = useState<string | null>(
    null,
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: convite?.email ?? '',
      senha: '',
    },
  })

  async function enviarFormulario(
    dados: LoginFormData,
  ): Promise<void> {
    setErroDaApi(null)

    try {
      await entrar({ ...dados, academiaSlug: convite?.academiaSlug })

      navigate('/app', {
        replace: true,
      })
    } catch (error) {
      const erro = normalizarErroApi(error)

      setErroDaApi(erro.message)
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <img
          className={styles.heroImage}
          src={atletaLogin}
          alt=""
        />

        <div className={styles.heroOverlay} />

        <div className={styles.heroContent}>
          <div className={styles.brand}>
            <img
              src={logoGorilaZone}
              alt="GorilaZone"
              className={styles.brandLogo}
            />

            <span>GORILAZONE</span>
          </div>

          <div className={styles.heroMessage}>
            <span className={styles.eyebrow}>
              Gestão inteligente
            </span>

            <h1>
              Sua academia.
              <br />
              Sua equipe.
              <br />
              <strong>Sua evolução.</strong>
            </h1>

            <p>
              Centralize alunos, treinos, frequência,
              pagamentos e comunicação em uma única
              plataforma.
            </p>

            <div className={styles.featureList}>
              <span>Gestão centralizada</span>
              <span>Engajamento de alunos</span>
              <span>Decisões com dados</span>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.formPanel}>
        <div className={styles.mobileBrand}>
          <img src={logoGorilaZone} alt="GorilaZone" />
          <span>GORILAZONE</span>
        </div>

        <div className={styles.formContainer}>
          <header className={styles.formHeader}>
            <span className={styles.formEyebrow}>
              Portal da academia
            </span>

            <h2>Bem-vindo de volta</h2>

            <p>
              Entre com sua conta para acessar o painel de
              gerenciamento.
            </p>
          </header>

          {convite?.academiaNome && <p>Entre para acessar {convite.academiaNome}.</p>}
          <form
            className={styles.form}
            onSubmit={handleSubmit(enviarFormulario)}
            noValidate
          >
            {erroDaApi && (
              <div className={styles.apiError} role="alert">
                {erroDaApi}
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor="email">E-mail</label>

              <div
                className={`${styles.fieldControl} ${
                  errors.email
                    ? styles.fieldControlError
                    : ''
                }`}
              >
                <Mail size={19} aria-hidden="true" />

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="seuemail@academia.com"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? 'email-error' : undefined
                  }
                  {...register('email')}
                />
              </div>

              {errors.email && (
                <span
                  id="email-error"
                  className={styles.fieldError}
                >
                  {errors.email.message}
                </span>
              )}
            </div>

            <div className={styles.field}>
              <div className={styles.labelRow}>
                <label htmlFor="senha">Senha</label>

                <button
                  className={styles.forgotButton}
                  type="button"
                >
                  Esqueci minha senha
                </button>
              </div>

              <div
                className={`${styles.fieldControl} ${
                  errors.senha
                    ? styles.fieldControlError
                    : ''
                }`}
              >
                <LockKeyhole
                  size={19}
                  aria-hidden="true"
                />

                <input
                  id="senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Digite sua senha"
                  aria-invalid={Boolean(errors.senha)}
                  aria-describedby={
                    errors.senha ? 'senha-error' : undefined
                  }
                  {...register('senha')}
                />

                <button
                  className={styles.passwordButton}
                  type="button"
                  aria-label={
                    mostrarSenha
                      ? 'Ocultar senha'
                      : 'Mostrar senha'
                  }
                  onClick={() =>
                    setMostrarSenha((estado) => !estado)
                  }
                >
                  {mostrarSenha ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {errors.senha && (
                <span
                  id="senha-error"
                  className={styles.fieldError}
                >
                  {errors.senha.message}
                </span>
              )}
            </div>

            <button
              className={styles.submitButton}
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className={styles.spinner} />
                  Entrando...
                </>
              ) : (
                'Entrar no painel'
              )}
            </button>
          </form>

          <div className={styles.security}>
            <ShieldCheck size={19} />

            <div>
              <strong>Acesso protegido</strong>
              <span>
                Sua sessão utiliza autenticação segura e
                criptografada.
              </span>
            </div>
          </div>
        </div>

        <footer className={styles.footer}>
          © {new Date().getFullYear()} GorilaZone — GZ Squad
        </footer>
      </section>
    </main>
  )
}