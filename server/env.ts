export interface Env {
  DB: D1Database
  MEDIA: R2Bucket
  ADMIN_PASSWORD_HASH: string
  SESSION_SECRET: string
}

export type AppContext = { Bindings: Env }
