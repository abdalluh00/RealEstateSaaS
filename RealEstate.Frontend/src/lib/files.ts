const API = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5171').replace(/\/$/, '')

// uploads live on the API host; absolute URLs (a future Azure Blob) pass through untouched
export const fileUrl = (path: string) =>
    /^https?:\/\//i.test(path) ? path : `${API}${path}`