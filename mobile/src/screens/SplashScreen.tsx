import React from 'react';
import { ActivityIndicator } from 'react-native';
import styled from 'styled-components/native';
import { useAppTheme } from '@/providers/ThemeProvider';

interface SplashScreenProps {
  message?: string;
}

export const SplashScreen = ({ message }: SplashScreenProps) => {
  const theme = useAppTheme();

  return (
    <Container>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      {message ? <Message>{message}</Message> : null}
    </Container>
  );
};

const Container = styled.View`
  flex: 1;
  justify-content: center;
  align-items: center;
  background-color: ${({ theme }) => theme.colors.background};
  padding: ${({ theme }) => theme.spacing(2)}px;
`;

const Message = styled.Text`
  margin-top: ${({ theme }) => theme.spacing()}px;
  color: ${({ theme }) => theme.colors.mutedText};
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
  text-align: center;
`;
