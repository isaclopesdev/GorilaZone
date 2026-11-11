import { Spinner } from '@/components/ui/spinner'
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
import { useNavigate } from 'react-router-dom'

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
  const [ajudaSenha, setAjudaSenha] = useState(false)
  const navigate = useNavigate()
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
      email: '',
      senha: '',
    },
  })

  async function enviarFormulario(
    dados: LoginFormData,
  ): Promise<void> {
    setErroDaApi(null)

    try {
      await entrar(dados)

      navigate('/app/dashboard', {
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
                  aria-expanded={ajudaSenha}
                  aria-controls="ajuda-senha"
                  onClick={() => setAjudaSenha((atual) => !atual)}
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

            {ajudaSenha && <p id="ajuda-senha" className={styles.passwordHelp} role="status">Para recuperar seu acesso, entre em contato com o responsável pela sua academia.</p>}

            <button
              className={styles.submitButton}
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Spinner size={18} />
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
