import { createBottomTabNavigator } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
// Material Symbols, Rounded (Apache 2.0, see assets/icons/MATERIAL_SYMBOLS_LICENSE.txt), on both platforms.
import historyIcon from '../assets/icons/history.svg'
import profileIcon from '../assets/icons/profile.svg'
import statsIcon from '../assets/icons/stats.svg'
import { useListenCount } from '../api/queries'
import { useAuth, useSession } from '../state/auth'
import { AppText } from '../components/AppText'
import { Button } from '../components/Button'
import { useTheme } from '../theme'
import { fonts } from '../theme/fonts'

const Tab = createBottomTabNavigator()

function Placeholder({ title, detail }: { title: string; detail: string }) {
  const { theme } = useTheme()
  return (
    <View style={{ background: theme.background }} layout={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
      <AppText fontSize={22} fontWeight="semibold" color={theme.text}>
        {title}
      </AppText>
      <AppText fontSize={15} color={theme.secondaryText} textAlign="center" layout={{ marginTop: 8 }}>
        {detail}
      </AppText>
    </View>
  )
}

function HistoryScreen() {
  const { userName } = useSession()
  // A first live query, so signing in proves the token, client and cache work end to end.
  const listenCount = useListenCount()
  const detail = listenCount.isPending
    ? 'Loading…'
    : listenCount.isError
      ? "Couldn't load your listens."
      : `${listenCount.data.toLocaleString()} listens for ${userName}. The full history list is next.`
  return <Placeholder title="History" detail={detail} />
}

function StatsScreen() {
  return <Placeholder title="Stats" detail="Top artists, albums and tracks will appear here." />
}

function ProfileScreen() {
  const { theme } = useTheme()
  const { userName } = useSession()
  const signOut = useAuth((state) => state.signOut)
  return (
    <View style={{ background: theme.background }} layout={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <AppText fontSize={15} color={theme.secondaryText} textAlign="center">
        Signed in as
      </AppText>
      <AppText fontSize={24} fontWeight="semibold" color={theme.text} textAlign="center" layout={{ marginTop: 4, marginBottom: 24 }}>
        {userName}
      </AppText>
      <Button title="Sign Out" variant="plain" onPress={signOut} />
    </View>
  )
}

export function MainTabs() {
  const { theme } = useTheme()
  return (
    <Tab.Navigator tabBarLabelFont={fonts.medium} tabBarTintColor={theme.accent}>
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{ tabBarIcon: historyIcon }}
      />
      <Tab.Screen
        name="Stats"
        component={StatsScreen}
        options={{ tabBarIcon: statsIcon }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarIcon: profileIcon }}
      />
    </Tab.Navigator>
  )
}
