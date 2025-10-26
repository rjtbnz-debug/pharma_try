import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStackParamList } from './types';
import { SignInScreen } from '@/screens/auth/SignInScreen';
import { RegisterScreen } from '@/screens/auth/RegisterScreen';
import { OnboardingStatusScreen } from '@/screens/auth/OnboardingStatusScreen';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export const AuthNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen name="SignIn" component={SignInScreen} options={{ title: 'Sign in' }} />
      <Stack.Screen
        name="Register"
        component={RegisterScreen}
        options={{ title: 'Register your pharmacy' }}
      />
      <Stack.Screen
        name="OnboardingStatus"
        component={OnboardingStatusScreen}
        options={{ title: 'Registration status' }}
      />
    </Stack.Navigator>
  );
};
