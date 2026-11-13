import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { AppRoutes } from '@/routes/app-routes'
const {auth}=vi.hoisted(() => ({auth:{estaAutenticado:false,carregandoSessao:false,erroInicializacao:null,sessao:null as null|{academiaAtual:{papel:string}}}}))
vi.mock('@/features/auth/context/auth.context', () => ({useAuth:()=>auth}))
vi.mock('@/features/alunos/pages/alunos-page', () => ({AlunosPage:()=> <h1>Student screen</h1>}))
vi.mock('@/features/auth/pages/login-page', () => ({LoginPage:()=> <h1>Login screen</h1>}))
vi.mock('@/features/dashboard/pages/dashboard-page', () => ({DashboardPage:()=> <h1>Dashboard screen</h1>}))
vi.mock('@/features/marketing/pages/home-page', () => ({HomePage:()=> null}))
vi.mock('@/features/marketing/pages/contact-page', () => ({ContactPage:()=> null}))
vi.mock('@/layouts/admin-layout', async () => { const {Outlet}=await import('react-router-dom'); return {AdminLayout:()=> <Outlet />}})
beforeEach(() => { auth.estaAutenticado=false;auth.sessao=null })
function page(path:string) { return render(<MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter>) }
it.each(['/alunos','/app/alunos'])('requires authentication for %s', async path => {
  page(path);expect(await screen.findByText('Login screen')).toBeTruthy();expect(screen.queryByText('Student screen')).toBeNull()
})
it('blocks staff roles without student-management permission', async () => {
  auth.estaAutenticado=true;auth.sessao={academiaAtual:{papel:'PROFESSOR'}}
  page('/app/alunos');expect(await screen.findByText('Acesso restrito ao seu perfil')).toBeTruthy();expect(screen.queryByText('Student screen')).toBeNull()
})
it('allows authorized receptionists', async () => {
  auth.estaAutenticado=true;auth.sessao={academiaAtual:{papel:'RECEPCIONISTA'}}
  page('/alunos');expect(await screen.findByText('Student screen')).toBeTruthy()
})
it('opens the dashboard at the app root', async () => {
  auth.estaAutenticado=true;auth.sessao={academiaAtual:{papel:'PROPRIETARIO'}}
  page('/app');expect(await screen.findByText('Dashboard screen')).toBeTruthy()
})
