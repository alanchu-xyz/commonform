// Thin PostgREST client. The browser holds only the public publishable key and
// can call exactly four RPCs; the table itself is closed to it (see migration).
const BASE = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export class ApiError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.status = status
  }
}

export interface Certificate {
  id: string | null
  seq: number | null
  created_at: string
  name: string
  reason: number
  c1: number
  c2: number
  c3: number
  score: number
  verdict: 'A' | 'B' | 'C' | 'D' | 'E'
  total: number
  beaten: number
  unfiled?: boolean
}
export interface Stats {
  total: number
  avg_score: number
  avg_c1: number
  avg_c2: number
  avg_c3: number
  verdicts: Record<'A' | 'B' | 'C' | 'D' | 'E', number>
}
export interface LeaderRow {
  rank: number
  display_name: string
  score: number
  verdict: string
  seq: number
}

async function rpc<T>(fn: string, args: object = {}, timeoutMs = 9000): Promise<T> {
  if (!BASE || !KEY) throw new ApiError('The Department has not been connected to its register.')
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(`${BASE}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: ctl.signal,
    })
    if (!res.ok) {
      let msg = 'The register refused the request.'
      try {
        msg = (await res.json()).message || msg
      } catch {
        /* ignore */
      }
      throw new ApiError(msg, res.status)
    }
    return (await res.json()) as T
  } catch (e) {
    if (e instanceof ApiError) throw e
    const aborted = e instanceof DOMException && e.name === 'AbortError'
    throw new ApiError(aborted ? 'The register took too long to answer.' : 'The register could not be reached.')
  } finally {
    clearTimeout(timer)
  }
}

export const submitApplication = (a: {
  name: string
  isPublic: boolean
  reason: number
  c1: number
  c2: number
  c3: number
  requestId: string
}) =>
  rpc<Certificate>('submit_application', {
    p_request_id: a.requestId,
    p_name: a.name,
    p_public: a.isPublic,
    p_reason: a.reason,
    p_c1: a.c1,
    p_c2: a.c2,
    p_c3: a.c3,
  })

export const getCertificate = (id: string) => rpc<Certificate | null>('get_certificate', { p_id: id })
export const getStats = () => rpc<Stats>('get_stats')
export const getLeaderboard = (limit = 10) => rpc<LeaderRow[]>('get_leaderboard', { p_limit: limit })
