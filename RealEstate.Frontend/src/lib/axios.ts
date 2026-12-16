import axios, { AxiosError } from 'axios'

const api = axios.create({
    baseURL:         process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5171',
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json'
    }
})

let isRefreshing  = false
let failedQueue: Array<{
    resolve: (value: unknown) => void
    reject:  (error: unknown) => void
}> = []

const processQueue = (error: unknown) => {
    failedQueue.forEach(({ resolve, reject }) =>
        error ? reject(error) : resolve(null))
    failedQueue = []
}

api.interceptors.response.use(
    (response) => response,

    async (error: AxiosError) => {
        const original = error.config as typeof error.config & {
            _retry?: boolean
        }
const url = original?.url ?? ''
const isAuthCall = url.includes('/api/auth/login') ||
                   url.includes('/api/auth/refresh')

if (error.response?.status === 401 && !original?._retry && !isAuthCall)
        {
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject })
                })
                .then(() => api(original!))
                .catch((err) => Promise.reject(err))
            }

            original!._retry = true
            isRefreshing      = true

            try {
                await api.post('/api/auth/refresh')
                processQueue(null)
                return api(original!)
            }
            catch (refreshError) {
                processQueue(refreshError)
                // Clear user and redirect
                if (typeof window !== 'undefined')
                    window.location.href = '/login'
                return Promise.reject(refreshError)
            }
            finally {
                isRefreshing = false
            }
        }

        return Promise.reject(error)
    }
)

export default api