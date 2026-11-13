import { BrowserRouter } from 'react-router-dom'

import { AuthProvider } from '@/features/auth/context/auth.provider'
import { AppRoutes } from '@/routes/app-routes'
import { SessionDataProvider } from './session-data-provider'

export function App() {
  return (
      <BrowserRouter>
        <AuthProvider>
          <SessionDataProvider><AppRoutes /></SessionDataProvider>
        </AuthProvider>
      </BrowserRouter>
  )
}
