import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { User } from '@/types/auth.types'

interface AuthState {
    user: User | null
    setUser: (user: User) => void
    clearUser: () => void

    isAuthenticated: boolean
    isOwner: boolean
    isAdmin: boolean
    isAgent: boolean
    isViewer: boolean
    canManage: boolean

    hasHydrated: boolean
    setHasHydrated: (value: boolean) => void
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,

            isAuthenticated: false,
            isOwner: false,
            isAdmin: false,
            isAgent: false,
            isViewer: false,
            canManage: false,

            hasHydrated: false,
            setHasHydrated: (value) =>
                set({ hasHydrated: value }),

            setUser: (user) =>
                set({
                    user,
                    isAuthenticated: true,
                    isOwner: user.role === 'Owner',
                    isAdmin: user.role === 'Admin',
                    isAgent: user.role === 'Agent',
                    isViewer: user.role === 'Viewer',
                    canManage: ['Owner', 'Admin'].includes(user.role),
                }),

            clearUser: () =>
                set({
                    user: null,
                    isAuthenticated: false,
                    isOwner: false,
                    isAdmin: false,
                    isAgent: false,
                    isViewer: false,
                    canManage: false,
                }),
        }),
        {
            name: 'auth-storage',
            // Never persist authentication tokens.
            partialize: (state) => ({ user: state.user }),

            onRehydrateStorage: () => (state) => {
                if (state?.user) {
                    // Restore UI state from the persisted user.
                    state.setUser(state.user)
                }

                state?.setHasHydrated(true)
            },
        }
    )
)