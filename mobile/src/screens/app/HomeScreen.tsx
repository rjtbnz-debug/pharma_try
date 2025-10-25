import React from 'react';
import { FlatList } from 'react-native';
import styled from 'styled-components/native';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/api/client';

interface TodoItem {
  id: string;
  title: string;
}

const placeholderData: TodoItem[] = [
  { id: '1', title: 'Explore the app scaffold' },
  { id: '2', title: 'Connect to your API' },
  { id: '3', title: 'Ship features faster' }
];

const fetchTodos = async (): Promise<TodoItem[]> => {
  try {
    const response = await apiClient.get<TodoItem[]>('/todos');
    return response.data;
  } catch (error) {
    return placeholderData;
  }
};

export const HomeScreen = () => {
  const { signOut } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ['todos'], queryFn: fetchTodos });

  return (
    <Container>
      <Header>
        <Title>Welcome 👋</Title>
        <SignOutButton onPress={signOut}>
          <SignOutLabel>Sign out</SignOutLabel>
        </SignOutButton>
      </Header>

      <Subtitle>
        {isLoading ? 'Loading tasks…' : 'Here are some things you can do to get started:'}
      </Subtitle>

      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingVertical: 16 }}
        ItemSeparatorComponent={() => <Spacer />}
        renderItem={({ item }) => (
          <Card>
            <CardTitle>{item.title}</CardTitle>
          </Card>
        )}
      />
    </Container>
  );
};

const Container = styled.View`
  flex: 1;
  padding: ${({ theme }) => theme.spacing(3)}px;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Header = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
`;

const Title = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.xl}px;
  font-weight: ${({ theme }) => theme.typography.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Subtitle = styled.Text`
  margin-top: ${({ theme }) => theme.spacing(1.5)}px;
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
  color: ${({ theme }) => theme.colors.mutedText};
`;

const SignOutButton = styled.TouchableOpacity`
  padding: ${({ theme }) => theme.spacing(1)}px ${({ theme }) => theme.spacing(1.5)}px;
  background-color: ${({ theme }) => theme.colors.danger};
  border-radius: 12px;
`;

const SignOutLabel = styled.Text`
  color: #ffffff;
  font-weight: ${({ theme }) => theme.typography.fontWeights.bold};
`;

const Spacer = styled.View`
  height: ${({ theme }) => theme.spacing(1.5)}px;
`;

const Card = styled.View`
  background-color: ${({ theme }) => theme.colors.card};
  padding: ${({ theme }) => theme.spacing(2)}px;
  border-radius: 16px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
`;

const CardTitle = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.lg}px;
  color: ${({ theme }) => theme.colors.text};
`;
