import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { ListenBrainzClient, ListenBrainzError } from '../api/listenbrainz'
import { queryClient } from '../api/queryClient'
import { USER_AGENT } from '../config'
import { sessionStorage, takeLegacyValue } from '../storage'

interface AuthState {
  token?: string
  userName?: string
  /** Checks the token with ListenBrainz, then saves it. Throws a `SignInError` with a user-readable message. */
  signIn: (token: string) => Promise<void>
  signOut: () => void
}

export class SignInError extends Error {}

/** The ListenBrainz session, saved to the encrypted MMKV store. Restored at launch without a network call. */
export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: undefined,
      userName: undefined,

      signIn: async (rawToken) => {
        const token = rawToken.trim()
        if (!token) throw new SignInError('Paste your user token to continue.')

        let result
        try {
          result = await new ListenBrainzClient({ userAgent: USER_AGENT }).validateToken(token)
        } catch (error) {
          if (error instanceof ListenBrainzError) {
            throw new SignInError(`ListenBrainz returned an error (${error.status}). Try again in a moment.`)
          }
          throw new SignInError("Couldn't reach ListenBrainz. Check your connection and try again.")
        }
        if (!result.valid || !result.user_name) {
          throw new SignInError("That token wasn't accepted. Copy it again from your ListenBrainz settings.")
        }
        set({ token, userName: result.user_name })
      },

      signOut: () => {
        queryClient.clear()
        set({ token: undefined, userName: undefined })
      },
    }),
    {
      name: 'auth',
      version: 1,
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ token, userName }) => ({ token, userName }),
    },
  ),
)

const legacyToken = takeLegacyValue('listenbrainz.token')
const legacyUserName = takeLegacyValue('listenbrainz.userName')
if (legacyToken && legacyUserName && !useAuth.getState().token) {
  useAuth.setState({ token: legacyToken, userName: legacyUserName })
}

export interface Session {
  userName: string
  client: ListenBrainzClient
}

// One client per token, so its request queue and rate-limit state are shared across screens.
let cachedClient: { token: string; client: ListenBrainzClient } | undefined

function clientFor(token: string): ListenBrainzClient {
  if (cachedClient?.token !== token) {
    cachedClient = { token, client: new ListenBrainzClient({ token, userAgent: USER_AGENT }) }
  }
  return cachedClient.client
}

/** For screens that only render while signed in. */
export function useSession(): Session {
  const token = useAuth((state) => state.token)
  const userName = useAuth((state) => state.userName)
  if (!token || !userName) throw new Error('useSession requires a signed-in user.')
  return { userName, client: clientFor(token) }
}
