import { QueryClientProvider } from '@tanstack/react-query'
import { NavigationContainer } from 'nitro-ui-navigation'
import { queryClient } from './api/queryClient'
import { MainTabs } from './screens/MainTabs'
import { SignInScreen } from './screens/SignInScreen'
import { useAuth } from './state/auth'

function Root() {
  const userName = useAuth((state) => (state.token ? state.userName : undefined))
  if (!userName) return <SignInScreen />
  return (
    // Keyed by user so navigation state resets after signing out and back in.
    <NavigationContainer key={userName}>
      <MainTabs />
    </NavigationContainer>
  )
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Root />
    </QueryClientProvider>
  )
}
