import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform } from 'react-native';
import styled from 'styled-components/native';
import { useAuth } from '@/hooks/useAuth';

export const SignInScreen = () => {
  const { signIn, isSubmitting } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSignIn = async () => {
    try {
      await signIn({ email, password });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong';
      Alert.alert('Sign in failed', message);
    }
  };

  const isDisabled = !email || !password || isSubmitting;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <Container>
        <WelcomeText>Welcome back</WelcomeText>
        <Subtitle>Sign in to continue</Subtitle>
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Input
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          secureTextEntry
        />
        <PrimaryButton onPress={handleSignIn} disabled={isDisabled}>
          <ButtonLabel>{isSubmitting ? 'Signing in...' : 'Sign in'}</ButtonLabel>
        </PrimaryButton>
      </Container>
    </KeyboardAvoidingView>
  );
};

const Container = styled.View`
  flex: 1;
  padding: ${({ theme }) => theme.spacing(3)}px;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.background};
`;

const WelcomeText = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.xl}px;
  font-weight: ${({ theme }) => theme.typography.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing(0.5)}px;
`;

const Subtitle = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
  color: ${({ theme }) => theme.colors.mutedText};
  margin-bottom: ${({ theme }) => theme.spacing(3)}px;
`;

const Input = styled.TextInput`
  border-radius: 12px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  padding: ${({ theme }) => theme.spacing(1.5)}px;
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
  margin-bottom: ${({ theme }) => theme.spacing(2)}px;
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
`;

const PrimaryButton = styled.TouchableOpacity<{ disabled: boolean }>`
  padding: ${({ theme }) => theme.spacing(1.5)}px;
  border-radius: 12px;
  align-items: center;
  background-color: ${({ disabled, theme }) =>
    disabled ? theme.colors.border : theme.colors.primary};
  opacity: ${({ disabled }) => (disabled ? 0.6 : 1)};
`;

const ButtonLabel = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
  color: #ffffff;
  font-weight: ${({ theme }) => theme.typography.fontWeights.bold};
`;
