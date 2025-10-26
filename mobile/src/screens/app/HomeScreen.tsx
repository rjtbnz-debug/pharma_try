import React, { useEffect, useMemo } from 'react';
import { FlatList } from 'react-native';
import styled from 'styled-components/native';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import { PharmacyStatusHistoryEntry } from '@/types/pharmacy';

interface TodoItem {
  id: string;
  title: string;
}

const placeholderData: TodoItem[] = [
  { id: '1', title: 'Track incoming prescriptions' },
  { id: '2', title: 'Complete your pharmacy profile' },
  { id: '3', title: 'Invite your pharmacy staff' }
];

const fetchTodos = async (): Promise<TodoItem[]> => {
  try {
    const response = await apiClient.get<TodoItem[]>('/todos');
    return response.data;
  } catch (error) {
    return placeholderData;
  }
};

const findLatestApprovedEntry = (history: PharmacyStatusHistoryEntry[]) =>
  [...history]
    .reverse()
    .find((entry) => entry.status === 'APPROVED')
    ?.changedAt;

export const HomeScreen = () => {
  const { signOut, pharmacy, loadProfile, isRefreshingProfile } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ['todos'], queryFn: fetchTodos });

  useEffect(() => {
    if (!pharmacy) {
      loadProfile().catch(() => undefined);
    }
  }, [pharmacy, loadProfile]);

  const approvedAt = useMemo(() => {
    if (!pharmacy?.statusHistory?.length) {
      return null;
    }

    return findLatestApprovedEntry(pharmacy.statusHistory) ?? pharmacy.updatedAt;
  }, [pharmacy?.statusHistory, pharmacy?.updatedAt]);

  const formattedApprovedAt = useMemo(() => {
    if (!approvedAt) {
      return null;
    }

    const date = new Date(approvedAt);
    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return date.toLocaleDateString();
  }, [approvedAt]);

  const headline = pharmacy?.name ?? 'Pharmacy partner';
  const subtitleMessage = isLoading
    ? 'Loading tasks…'
    : 'Here are a few suggestions while you settle in:';

  return (
    <Container>
      <Header>
        <Title>{headline}</Title>
        <SignOutButton onPress={signOut}>
          <SignOutLabel>Sign out</SignOutLabel>
        </SignOutButton>
      </Header>

      <StatusRow>
        <StatusBadge>Approved</StatusBadge>
        {formattedApprovedAt ? (
          <StatusMeta>Active since {formattedApprovedAt}</StatusMeta>
        ) : null}
        {isRefreshingProfile ? <StatusMeta>Refreshing account…</StatusMeta> : null}
      </StatusRow>

      <Subtitle>{subtitleMessage}</Subtitle>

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
  margin-bottom: ${({ theme }) => theme.spacing(1)}px;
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

const StatusRow = styled.View`
  flex-direction: row;
  align-items: center;
  margin-top: ${({ theme }) => theme.spacing(1.5)}px;
  gap: ${({ theme }) => theme.spacing(1)}px;
`;

const StatusBadge = styled.Text`
  padding: ${({ theme }) => theme.spacing(0.5)}px ${({ theme }) => theme.spacing(1.5)}px;
  border-radius: 999px;
  color: #ffffff;
  background-color: ${({ theme }) => theme.colors.success};
  font-size: ${({ theme }) => theme.typography.fontSizes.xs}px;
  font-weight: ${({ theme }) => theme.typography.fontWeights.bold};
  text-transform: uppercase;
`;

const StatusMeta = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
  color: ${({ theme }) => theme.colors.mutedText};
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
