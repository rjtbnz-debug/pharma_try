import React, { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform } from 'react-native';
import styled from 'styled-components/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '@/hooks/useAuth';
import { AuthStackParamList } from '@/navigation/types';
import { isValidEmail } from '@/utils/validation';
import { isParsedApiError, parseApiError, isStatusError } from '@/utils/apiError';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignIn'>;

export const SignInScreen = ({ navigation }: Props) => {
  const { signIn, isSigningIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const hasValidationErrors = useMemo(() => Object.values(errors).some(Boolean), [errors]);

  const validate = () => {
    const validationErrors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!isValidEmail(trimmedEmail)) {
      validationErrors.email = 'Enter a valid email address';
    }

    if (!password.trim()) {
      validationErrors.password = 'Enter your password';
    }

    setErrors(validationErrors);
    return { isValid: Object.keys(validationErrors).length === 0, trimmedEmail };
  };

  const handleSignIn = async () => {
    const { isValid, trimmedEmail } = validate();
    if (!isValid) {
      return;
    }

    try {
      await signIn({ email: trimmedEmail, password });
    } catch (error) {
      const apiError = isParsedApiError(error) ? error : parseApiError(error);

      if (isStatusError(apiError, 403)) {
        navigation.navigate('OnboardingStatus');
        return;
      }

      Alert.alert('Sign in failed', apiError.message);
    }
  };

  const isDisabled = !email || !password || isSigningIn || hasValidationErrors;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <Container>
        <WelcomeText>Welcome back</WelcomeText>
        <Subtitle>Sign in to continue</Subtitle>
        <Input
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            if (errors.email) {
              setErrors((prev) => {
                if (!prev.email) {
                  return prev;
                }
                const next = { ...prev };
                delete next.email;
                return next;
              });
            }
          }}
          placeholder="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
        />
        {errors.email ? <ErrorText>{errors.email}</ErrorText> : null}
        <Input
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            if (errors.password) {
              setErrors((prev) => {
                if (!prev.password) {
                  return prev;
                }
                const next = { ...prev };
                delete next.password;
                return next;
              });
            }
          }}
          placeholder="Password"
          secureTextEntry
          autoCapitalize="none"
          textContentType="password"
        />
        {errors.password ? <ErrorText>{errors.password}</ErrorText> : null}
        <PrimaryButton onPress={handleSignIn} disabled={isDisabled}>
          <ButtonLabel>{isSigningIn ? 'Signing in...' : 'Sign in'}</ButtonLabel>
        </PrimaryButton>
        <Footer>
          <FooterText>New to Pharma Try? </FooterText>
          <FooterLink onPress={() => navigation.navigate('Register')}>Register your pharmacy</FooterLink>
        </Footer>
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
  margin-bottom: ${({ theme }) => theme.spacing(1)}px;
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
`;

const ErrorText = styled.Text`
  margin-bottom: ${({ theme }) => theme.spacing(1.5)}px;
  color: ${({ theme }) => theme.colors.danger};
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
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

const Footer = styled.View`
  flex-direction: row;
  justify-content: center;
  align-items: center;
  margin-top: ${({ theme }) => theme.spacing(3)}px;
`;

const FooterText = styled.Text`
  color: ${({ theme }) => theme.colors.mutedText};
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
`;

const FooterLink = styled.Text`
  color: ${({ theme }) => theme.colors.primary};
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
  font-weight: ${({ theme }) => theme.typography.fontWeights.semibold};
  margin-left: ${({ theme }) => theme.spacing(0.5)}px;
`;
