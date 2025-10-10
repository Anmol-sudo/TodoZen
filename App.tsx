import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
import { logActivity } from './utils/activityLogger';

import HomeScreen from './screens/HomeScreen';
import LastActivityScreen from './screens/LastActivityScreen';
import GeminiChatScreen from './screens/GeminiChatScreen'; // Import the new screen
import SignInScreen from './screens/SignInScreen';
import SignUpScreen from './screens/SignUpScreen';

import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar, View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const Tab = createMaterialTopTabNavigator();
const Stack = createNativeStackNavigator();

const MainApp = () => {
  const insets = useSafeAreaInsets();

  const handleSignOut = () => {
    if (auth.currentUser) {
      logActivity(auth.currentUser.uid, 'User signed out');
    }
    signOut(auth).catch((error) => console.error('Sign out error:', error));
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: '#f5f5f5' }}>
      <Text style={styles.headerTitle}>TodoZen</Text>
      <Tab.Navigator
        initialRouteName="Home"
        screenOptions={{
          tabBarActiveTintColor: '#007AFF',
          tabBarLabelStyle: { fontSize: 12, fontWeight: 'bold' },
          tabBarStyle: { backgroundColor: '#fff' },
          tabBarIndicatorStyle: { backgroundColor: '#007AFF' },
        }}
        style={{ flex: 1 }}>
        <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: "Today's Task" }} />
        <Tab.Screen
          name="LastActivity"
          component={LastActivityScreen}
          options={{ tabBarLabel: 'Last Activity' }}
        />
        <Tab.Screen
          name="GeminiChat"
          component={GeminiChatScreen}
          options={{ tabBarLabel: 'AI Assistant' }}
        />
      </Tab.Navigator>
      <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut}>
        <Text style={styles.logoutButtonText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
};

export default function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUser(user);
        logActivity(user.uid, 'User signed in');
      } else {
        setUser(null);
      }
    });

    return unsubscribe;
  }, []);

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator>
          {user ? (
            <Stack.Screen name="MainApp" component={MainApp} options={{ headerShown: false }} />
          ) : (
            <>
              <Stack.Screen
                name="SignIn"
                component={SignInScreen}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="SignUp"
                component={SignUpScreen}
                options={{ headerShown: false }}
              />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
      <StatusBar barStyle="dark-content" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 10,
    color: '#333',
  },
  logoutButton: {
    backgroundColor: '#d9534f',
    padding: 15,
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
