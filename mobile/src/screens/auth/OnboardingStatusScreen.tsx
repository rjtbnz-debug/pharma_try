import React, { useMemo } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import styled from 'styled-components/native';
import { AuthStackParamList } from '@/navigation/types';
import { useAuth } from '@/hooks/useAuth';
import { PharmacyStatusHistoryEntry } from '@/types/pharmacy';

const STATUS_TITLES = {
  PENDING: 'Awaiting approval',
  APPROVED: 'Approved',
  REJECTED: 'Action required'
} as const;

const STATUS_DESCRIPTIONS = {
  PENDING:
    'Thanks for submitting your details. Our pharmacy team is reviewing your documents and will email you once a decision is made.',
  APPROVED: 'Your pharmacy is approved. You can now access the full mobile experience.',
  REJECTED:
    'We were unable to approve your application. Review the notes below and resubmit any missing documentation.'
} as const;

const STATUS_LABELS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected'
} as const;

type Props = NativeStackScreenProps<AuthStackParamList, 'OnboardingStatus'>;

const formatDateTime = (value?: string) => {
  if (!value) {
    return 'Unknown';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
};

const formatStatusHistory = (entries: PharmacyStatusHistoryEntry[]) =>
  [...entries].sort((a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime());

export const OnboardingStatusScreen = ({ navigation }: Props) => {
  const { onboardingStatus } = useAuth();

  const statusHistory = useMemo(
    () => formatStatusHistory(onboardingStatus?.statusHistory ?? []),
    [onboardingStatus?.statusHistory]
  );

  if (!onboardingStatus) {
    return (
      <Container>
        <Card>
          <Title>No registration in progress</Title>
          <BodyText>
            Register your pharmacy to request access. You can return to sign in once your account is
            approved.
          </BodyText>
          <PrimaryButton onPress={() => navigation.navigate('Register')}>
            <PrimaryButtonLabel>Register now</PrimaryButtonLabel>
          </PrimaryButton>
        </Card>
      </Container>
    );
  }

  const { status, email, name, message, rejectionReason, updatedAt } = onboardingStatus;
  const title = STATUS_TITLES[status] ?? 'Account status';
  const description = message ?? STATUS_DESCRIPTIONS[status] ?? '';
  const badgeVariant: 'primary' | 'success' | 'danger' =
    status === 'APPROVED' ? 'success' : status === 'REJECTED' ? 'danger' : 'primary';
  const badgeLabel = STATUS_LABELS[status] ?? status;

  return (
    <Container>
      <Card>
        <StatusBadge variant={badgeVariant}>{badgeLabel}</StatusBadge>
        <Title>{title}</Title>
        <BodyText>{description}</BodyText>

        <DetailsGroup>
          {name ? (
            <DetailRow>
              <DetailLabel>Pharmacy / contact</DetailLabel>
              <DetailValue>{name}</DetailValue>
            </DetailRow>
          ) : null}

          <DetailRow>
            <DetailLabel>Registered email</DetailLabel>
            <DetailValue>{email}</DetailValue>
          </DetailRow>

          <DetailRow>
            <DetailLabel>Last updated</DetailLabel>
            <DetailValue>{formatDateTime(updatedAt)}</DetailValue>
          </DetailRow>
        </DetailsGroup>

        {status === 'REJECTED' && rejectionReason ? (
          <ReasonCard>
            <ReasonTitle>Rejection reason</ReasonTitle>
            <ReasonText>{rejectionReason}</ReasonText>
          </ReasonCard>
        ) : null}

        {statusHistory.length > 0 ? (
          <HistorySection>
            <HistoryTitle>Status timeline</HistoryTitle>
            {statusHistory.map((entry) => (
              <HistoryItem key={`${entry.status}-${entry.changedAt}`}>
                <HistoryStatus>{entry.status}</HistoryStatus>
                <HistoryTimestamp>{formatDateTime(entry.changedAt)}</HistoryTimestamp>
                {entry.reason ? <HistoryNote>{entry.reason}</HistoryNote> : null}
              </HistoryItem>
            ))}
          </HistorySection>
        ) : null}
      </Card>

      {status === 'REJECTED' ? (
        <PrimaryButton onPress={() => navigation.navigate('Register', { mode: 'resubmit', email, name })}>
          <PrimaryButtonLabel>Resubmit documents</PrimaryButtonLabel>
        </PrimaryButton>
      ) : (
        <SecondaryButton onPress={() => navigation.navigate('SignIn')}>
          <SecondaryButtonLabel>Back to sign in</SecondaryButtonLabel>
        </SecondaryButton>
      )}

      <Footnote>
        Need help? Contact support@pharma-try.app with your pharmacy name and registered email.
      </Footnote>
    </Container>
  );
};

const Container = styled.ScrollView`
  flex: 1;
  padding: ${({ theme }) => theme.spacing(3)}px;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Card = styled.View`
  background-color: ${({ theme }) => theme.colors.card};
  border-radius: 16px;
  padding: ${({ theme }) => theme.spacing(3)}px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  margin-bottom: ${({ theme }) => theme.spacing(3)}px;
`;

const StatusBadge = styled.Text<{ variant: 'primary' | 'success' | 'danger' }>`
  align-self: flex-start;
  padding: ${({ theme }) => theme.spacing(0.5)}px ${({ theme }) => theme.spacing(1.5)}px;
  border-radius: 999px;
  font-size: ${({ theme }) => theme.typography.fontSizes.xs}px;
  font-weight: ${({ theme }) => theme.typography.fontWeights.bold};
  color: #ffffff;
  background-color: ${({ theme, variant }) =>
    variant === 'success'
      ? theme.colors.success
      : variant === 'danger'
      ? theme.colors.danger
      : theme.colors.primary};
  text-transform: uppercase;
  margin-bottom: ${({ theme }) => theme.spacing(1.5)}px;
`;

const Title = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.xl}px;
  font-weight: ${({ theme }) => theme.typography.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing(1)}px;
`;

const BodyText = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
  color: ${({ theme }) => theme.colors.mutedText};
  margin-bottom: ${({ theme }) => theme.spacing(3)}px;
`;

const DetailsGroup = styled.View`
  gap: ${({ theme }) => theme.spacing(1.5)}px;
  margin-bottom: ${({ theme }) => theme.spacing(3)}px;
`;

const DetailRow = styled.View``;

const DetailLabel = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.xs}px;
  color: ${({ theme }) => theme.colors.mutedText};
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const DetailValue = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
  color: ${({ theme }) => theme.colors.text};
  margin-top: ${({ theme }) => theme.spacing(0.3)}px;
`;

const ReasonCard = styled.View`
  padding: ${({ theme }) => theme.spacing(2)}px;
  background-color: ${({ theme }) => `${theme.colors.danger}22`};
  border-radius: 12px;
  margin-bottom: ${({ theme }) => theme.spacing(3)}px;
`;

const ReasonTitle = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
  font-weight: ${({ theme }) => theme.typography.fontWeights.medium};
  color: ${({ theme }) => theme.colors.danger};
  margin-bottom: ${({ theme }) => theme.spacing(0.5)}px;
`;

const ReasonText = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
  color: ${({ theme }) => theme.colors.text};
`;

const HistorySection = styled.View`
  margin-top: ${({ theme }) => theme.spacing(1)}px;
`;

const HistoryTitle = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
  color: ${({ theme }) => theme.colors.mutedText};
  text-transform: uppercase;
  margin-bottom: ${({ theme }) => theme.spacing(1)}px;
`;

const HistoryItem = styled.View`
  padding-vertical: ${({ theme }) => theme.spacing(1)}px;
  border-bottom-width: 1px;
  border-bottom-color: ${({ theme }) => theme.colors.border};
`;

const HistoryStatus = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
  color: ${({ theme }) => theme.colors.text};
  font-weight: ${({ theme }) => theme.typography.fontWeights.medium};
`;

const HistoryTimestamp = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
  color: ${({ theme }) => theme.colors.mutedText};
`;

const HistoryNote = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
  color: ${({ theme }) => theme.colors.text};
  margin-top: ${({ theme }) => theme.spacing(0.5)}px;
`;

const PrimaryButton = styled.TouchableOpacity`
  padding: ${({ theme }) => theme.spacing(1.5)}px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.primary};
  margin-bottom: ${({ theme }) => theme.spacing(2)}px;
`;

const PrimaryButtonLabel = styled.Text`
  color: #ffffff;
  font-weight: ${({ theme }) => theme.typography.fontWeights.bold};
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
`;

const SecondaryButton = styled.TouchableOpacity`
  padding: ${({ theme }) => theme.spacing(1.5)}px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.card};
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  margin-bottom: ${({ theme }) => theme.spacing(2)}px;
`;

const SecondaryButtonLabel = styled.Text`
  color: ${({ theme }) => theme.colors.text};
  font-weight: ${({ theme }) => theme.typography.fontWeights.medium};
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
`;

const Footnote = styled.Text`
  color: ${({ theme }) => theme.colors.mutedText};
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
  text-align: center;
`;
