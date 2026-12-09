/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base de la API. Vacío = mismo origen (proxy de Vite en desarrollo). */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
