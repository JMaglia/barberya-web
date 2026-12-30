import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/space-grotesk/latin-700.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { AuthProvider } from './auth/AuthProvider'
import { ToastProvider } from './components/ui'
import { escucharAgregarAInicio } from './lib/agregarAInicio'
import { recargarAlNavegar, vigilarActualizaciones } from './lib/actualizacion'
import { esPlanInsuficiente } from './lib/errores'
import { router } from './routes/router'
import './styles/index.css'

// Los 3 reintentos por defecto, salvo si el plan no incluye la función: así el aviso aparece enseguida.
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: (fallos, error) => !esPlanInsuficiente(error) && fallos < 3 } },
})

// Antes de renderizar: el aviso del navegador puede llegar mientras todavía carga el panel.
escucharAgregarAInicio()

// Después de un deploy, la página abierta pasa a la versión nueva al navegar (nunca con un guardado en curso).
vigilarActualizaciones()
recargarAlNavegar(router, () => queryClient.isMutating() === 0)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
