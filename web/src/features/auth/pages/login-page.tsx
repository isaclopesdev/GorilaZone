import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowUpRight, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import coaching from '@/assets/home/gorilazone-coaching-editorial.webp'
import logo from '@/assets/logo_gorilazone.png'
import { normalizarErroApi } from '@/core/http/api-error'
import { useAuth } from '@/features/auth/context/auth.context'
import { loginSchema, type LoginFormData } from '@/features/auth/schemas/login.schema'
import styles from './login-page.module.css'
export function LoginPage() {
  const { entrar } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const convite = location.state as { email?: string; academiaSlug?: string; academiaNome?: string } | null
  const [showPassword, setShowPassword] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormData>({ resolver: zodResolver(loginSchema), defaultValues: { email: convite?.email ?? '', senha: '' } })
  async function submit(data: LoginFormData) {
    setApiError(null)
    try {
      await entrar({ ...data, academiaSlug: convite?.academiaSlug })
      navigate('/app', { replace: true })
    }
    catch (error) {
      setApiError(normalizarErroApi(error).message)
    }
  }
  return <main className={styles.page}>
    <section className={styles.visual} aria-label="GorilaZone, acompanhamento na academia">
      <img src={coaching} alt="Professora orientando um aluno durante o treino" width="1122" height="1402" />
      <div className={styles.shade} />
      <Link className={styles.brand} to="/">
        <img src={logo} alt="" width="42" height="42" />
        <span>GORILA<span>ZONE</span></span>
      </Link>
      <div className={styles.message}>
        <span>O SEU ESPAÇO DE EVOLUÇÃO.</span>
        <h1>CADA ALUNO.<br />CADA TREINO.<br /><em>MAIS PERTO.</em></h1>
      </div>
      <span className={styles.visualFooter}>GESTÃO PARA ACADEMIAS. ATENÇÃO PARA PESSOAS.</span>
    </section>
    <section className={styles.formPanel}>
      <Link className={styles.back} to="/"><ArrowLeft size={15} />Voltar ao site</Link>
      <div className={styles.formContainer}>
        <span className={styles.eyebrow}>PORTAL DA ACADEMIA</span>
        <h2>Bom ter você<br /><span>por aqui.</span></h2>
        <p className={styles.intro}>Entre com sua conta para cuidar da operação<br className={styles.desktopBreak} /> e acompanhar seus alunos.</p>
        {convite?.academiaNome && <p>Entre para acessar {convite.academiaNome}.</p>}
        <form onSubmit={handleSubmit(submit)} noValidate>
          {apiError && <div role="alert" className={styles.apiError}>{apiError}</div>}
          <div className={styles.field}>
            <label htmlFor="email">E-mail</label>
            <input id="email" type="email" autoComplete="username" placeholder="voce@academia.com.br" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} {...register('email')} />
            {errors.email && <span id="email-error" className={styles.fieldError}>{errors.email.message}</span>}
          </div>
          <div className={styles.field}>
            <label htmlFor="senha">Senha</label>
            <div className={styles.password}>
              <input id="senha" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Sua senha de acesso" aria-invalid={Boolean(errors.senha)} aria-describedby={errors.senha ? 'senha-error' : undefined} {...register('senha')} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
            {errors.senha && <span id="senha-error" className={styles.fieldError}>{errors.senha.message}</span>}
          </div>
          <details className={styles.help}>
            <summary>Precisa de ajuda para entrar?</summary>
            <p>Confirme o e-mail e a senha com o responsável pela sua academia. A recuperação automática de senha ainda não está disponível.</p>
          </details>
          <button className={styles.submit} type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Entrando…' : 'Entrar na minha área'}
            <ArrowUpRight size={20} />
          </button>
        </form>
        <div className={styles.accessNote}>
          <LockKeyhole size={16} />
          <p>Painel exclusivo para a equipe da academia.<br />Alunos acompanham os treinos pelo aplicativo Android.</p>
        </div>
      </div>
      <footer>© {new Date().getFullYear()} GORILAZONE <span>GESTÃO. TREINO. CONTINUIDADE.</span></footer>
    </section>
  </main>
}
