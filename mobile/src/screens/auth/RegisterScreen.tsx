import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform } from 'react-native';
import styled from 'styled-components/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '@/navigation/types';
import { useAuth } from '@/hooks/useAuth';
import { isParsedApiError, parseApiError } from '@/utils/apiError';
import { isStrongPassword, isValidEmail } from '@/utils/validation';

const DOCUMENT_FIELDS = [
  {
    key: 'pharmacyLicenseUrl',
    label: 'Pharmacy license (URL)',
    placeholder: 'https://...'
  },
  {
    key: 'businessPermitUrl',
    label: 'Business permit (URL)',
    placeholder: 'https://...'
  },
  {
    key: 'accreditationCertificateUrl',
    label: 'Accreditation certificate (URL)',
    placeholder: 'https://...'
  },
  {
    key: 'additionalDocumentUrl',
    label: 'Additional supporting document (URL)',
    placeholder: 'https://...'
  }
] as const;

type DocumentFieldKey = (typeof DOCUMENT_FIELDS)[number]['key'];

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

interface RegistrationFormState {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  licenseNumber: string;
  address: string;
  additionalNotes: string;
}

interface DocumentState {
  pharmacyLicenseUrl: string;
  businessPermitUrl: string;
  accreditationCertificateUrl: string;
  additionalDocumentUrl: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  documents?: string;
}

const INITIAL_FORM_STATE: RegistrationFormState = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  phone: '',
  licenseNumber: '',
  address: '',
  additionalNotes: ''
};

const INITIAL_DOCUMENT_STATE: DocumentState = {
  pharmacyLicenseUrl: '',
  businessPermitUrl: '',
  accreditationCertificateUrl: '',
  additionalDocumentUrl: ''
};

export const RegisterScreen = ({ navigation, route }: Props) => {
  const mode = route.params?.mode ?? 'register';
  const emailFromParams = route.params?.email ?? '';
  const nameFromParams = route.params?.name ?? '';
  const isResubmission = mode === 'resubmit';

  const { register, resubmit, isRegistering, isResubmitting } = useAuth();

  const [form, setForm] = useState<RegistrationFormState>({
    ...INITIAL_FORM_STATE,
    email: emailFromParams,
    name: nameFromParams
  });
  const [documents, setDocuments] = useState<DocumentState>(INITIAL_DOCUMENT_STATE);
  const [errors, setErrors] = useState<FormErrors>({});

  const isSubmitting = isResubmission ? isResubmitting : isRegistering;
  const isEmailLocked = isResubmission && Boolean(emailFromParams);

  useEffect(() => {
    navigation.setOptions({
      title: isResubmission ? 'Resubmit documents' : 'Register your pharmacy'
    });
  }, [isResubmission, navigation]);

  useEffect(() => {
    if (emailFromParams) {
      setForm((prev) => ({ ...prev, email: emailFromParams }));
    }
  }, [emailFromParams]);

  useEffect(() => {
    if (nameFromParams) {
      setForm((prev) => ({ ...prev, name: nameFromParams }));
    }
  }, [nameFromParams]);

  const clearFieldError = useCallback((field: keyof FormErrors) => {
    setErrors((prev) => {
      if (!(field in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const updateForm = useCallback(<Field extends keyof RegistrationFormState>(
    field: Field,
    value: RegistrationFormState[Field]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));

    if (['name', 'email', 'password', 'confirmPassword'].includes(field as string)) {
      clearFieldError(field as keyof FormErrors);
    }
  }, [clearFieldError]);

  const updateDocument = useCallback((field: DocumentFieldKey, value: string) => {
    setDocuments((prev) => ({ ...prev, [field]: value }));
    clearFieldError('documents');
  }, [clearFieldError]);

  const hasProvidedDocument = useMemo(
    () => Object.values(documents).some((value) => value.trim().length > 0),
    [documents]
  );

  const validate = useCallback(() => {
    const validationErrors: FormErrors = {};

    if (!form.name.trim()) {
      validationErrors.name = isResubmission ? 'Contact name is required' : 'Pharmacy name is required';
    }

    if (!isValidEmail(form.email)) {
      validationErrors.email = 'Enter a valid email address';
    }

    if (!isResubmission) {
      if (!isStrongPassword(form.password)) {
        validationErrors.password =
          'Password must be at least 8 characters and include upper, lower, and numeric characters';
      }

      if (form.password !== form.confirmPassword) {
        validationErrors.confirmPassword = 'Passwords do not match';
      }
    }

    if (!hasProvidedDocument) {
      validationErrors.documents = 'Provide at least one supporting document link';
    }

    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  }, [form, hasProvidedDocument, isResubmission]);

  const buildDocumentsPayload = useCallback(() => {
    const payload: Partial<Record<DocumentFieldKey, string>> = {};

    (Object.entries(documents) as [DocumentFieldKey, string][]).forEach(([key, value]) => {
      const trimmed = value.trim();
      if (trimmed) {
        payload[key] = trimmed;
      }
    });

    return Object.keys(payload).length > 0 ? payload : undefined;
  }, [documents]);

  const buildRegistrationPayload = useCallback(() => {
    const documentsPayload = buildDocumentsPayload();

    return {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      phone: form.phone.trim() || undefined,
      licenseNumber: form.licenseNumber.trim() || undefined,
      address: form.address.trim() || undefined,
      documents: documentsPayload,
      additionalNotes: form.additionalNotes.trim() || undefined
    };
  }, [buildDocumentsPayload, form]);

  const buildResubmissionPayload = useCallback(() => {
    const documentsPayload = buildDocumentsPayload();

    return {
      email: form.email.trim(),
      documents: documentsPayload ?? {},
      contactName: form.name.trim() || undefined,
      contactPhone: form.phone.trim() || undefined,
      licenseNumber: form.licenseNumber.trim() || undefined,
      address: form.address.trim() || undefined,
      additionalNotes: form.additionalNotes.trim() || undefined
    };
  }, [buildDocumentsPayload, form]);

  const handleSubmit = useCallback(async () => {
    if (!validate()) {
      return;
    }

    try {
      if (isResubmission) {
        await resubmit(buildResubmissionPayload());
      } else {
        await register(buildRegistrationPayload());
      }

      navigation.navigate('OnboardingStatus');
    } catch (error) {
      const apiError = isParsedApiError(error) ? error : parseApiError(error);
      Alert.alert(
        isResubmission ? 'Resubmission failed' : 'Registration failed',
        apiError.message
      );
    }
  }, [
    buildRegistrationPayload,
    buildResubmissionPayload,
    isResubmission,
    navigation,
    register,
    resubmit,
    validate
  ]);

  const submitLabel = isResubmission
    ? isSubmitting
      ? 'Submitting...'
      : 'Resubmit documents'
    : isSubmitting
    ? 'Submitting...'
    : 'Submit registration';

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <Container
        contentContainerStyle={{ paddingBottom: 48, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <Header>
          <Title>{isResubmission ? 'Resubmit documents' : 'Register your pharmacy'}</Title>
          <Subtitle>
            {isResubmission
              ? 'Share updated documentation so our team can complete your review.'
              : 'Tell us about your pharmacy to start the approval process.'}
          </Subtitle>
        </Header>

        <Section>
          <SectionTitle>{isResubmission ? 'Contact details' : 'Pharmacy details'}</SectionTitle>
          <Label>{isResubmission ? 'Contact name' : 'Pharmacy name'}</Label>
          <Input value={form.name} onChangeText={(value) => updateForm('name', value)} />
          {errors.name ? <ErrorText>{errors.name}</ErrorText> : null}

          <Label>Email</Label>
          <Input
            value={form.email}
            onChangeText={(value) => updateForm('email', value)}
            autoCapitalize="none"
            keyboardType="email-address"
            editable={!isEmailLocked}
          />
          {errors.email ? <ErrorText>{errors.email}</ErrorText> : null}

          {!isResubmission ? (
            <>
              <Label>Password</Label>
              <Input
                value={form.password}
                onChangeText={(value) => updateForm('password', value)}
                secureTextEntry
                autoCapitalize="none"
              />
              {errors.password ? <ErrorText>{errors.password}</ErrorText> : null}

              <Label>Confirm password</Label>
              <Input
                value={form.confirmPassword}
                onChangeText={(value) => updateForm('confirmPassword', value)}
                secureTextEntry
                autoCapitalize="none"
              />
              {errors.confirmPassword ? <ErrorText>{errors.confirmPassword}</ErrorText> : null}
            </>
          ) : null}

          <Label>Phone number (optional)</Label>
          <Input
            value={form.phone}
            onChangeText={(value) => updateForm('phone', value)}
            keyboardType="phone-pad"
          />

          <Label>License number (optional)</Label>
          <Input value={form.licenseNumber} onChangeText={(value) => updateForm('licenseNumber', value)} />

          <Label>Address (optional)</Label>
          <MultilineInput
            value={form.address}
            onChangeText={(value) => updateForm('address', value)}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </Section>

        <Section>
          <SectionTitle>Supporting documents</SectionTitle>
          <SectionSubtitle>
            Share links to uploaded documents (cloud storage, shared drives, etc.). Provide at least one
            document so our team can verify your credentials.
          </SectionSubtitle>
          {DOCUMENT_FIELDS.map(({ key, label, placeholder }) => (
            <DocumentWrapper key={key}>
              <Label>{label}</Label>
              <Input
                value={documents[key]}
                onChangeText={(value) => updateDocument(key, value)}
                placeholder={placeholder}
                autoCapitalize="none"
              />
            </DocumentWrapper>
          ))}
          {errors.documents ? <ErrorText>{errors.documents}</ErrorText> : null}
        </Section>

        <Section>
          <SectionTitle>Additional notes (optional)</SectionTitle>
          <MultilineInput
            value={form.additionalNotes}
            onChangeText={(value) => updateForm('additionalNotes', value)}
            multiline
            numberOfLines={4}
            placeholder="Anything else we should know about your pharmacy or documents?"
            textAlignVertical="top"
          />
        </Section>

        <PrimaryButton disabled={isSubmitting} onPress={handleSubmit}>
          <ButtonLabel>{submitLabel}</ButtonLabel>
        </PrimaryButton>

        <Footer>
          <FooterText>Already have an approval? </FooterText>
          <FooterLink onPress={() => navigation.navigate('SignIn')}>Sign in</FooterLink>
        </Footer>
      </Container>
    </KeyboardAvoidingView>
  );
};

const Container = styled.ScrollView`
  flex: 1;
  padding: ${({ theme }) => theme.spacing(3)}px;
  background-color: ${({ theme }) => theme.colors.background};
`;

const Header = styled.View`
  margin-bottom: ${({ theme }) => theme.spacing(3)}px;
`;

const Title = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.xl}px;
  font-weight: ${({ theme }) => theme.typography.fontWeights.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const Subtitle = styled.Text`
  margin-top: ${({ theme }) => theme.spacing(1)}px;
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
  color: ${({ theme }) => theme.colors.mutedText};
`;

const Section = styled.View`
  margin-bottom: ${({ theme }) => theme.spacing(3)}px;
`;

const SectionTitle = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.lg}px;
  font-weight: ${({ theme }) => theme.typography.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.spacing(1.5)}px;
`;

const SectionSubtitle = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
  color: ${({ theme }) => theme.colors.mutedText};
  margin-bottom: ${({ theme }) => theme.spacing(2)}px;
`;

const Label = styled.Text`
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
  color: ${({ theme }) => theme.colors.mutedText};
  margin-bottom: ${({ theme }) => theme.spacing(0.5)}px;
`;

const Input = styled.TextInput`
  border-radius: 12px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  padding: ${({ theme }) => theme.spacing(1.5)}px;
  font-size: ${({ theme }) => theme.typography.fontSizes.md}px;
  margin-bottom: ${({ theme }) => theme.spacing(1.5)}px;
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
`;

const MultilineInput = styled(Input)`
  min-height: 96px;
`;

const DocumentWrapper = styled.View`
  margin-bottom: ${({ theme }) => theme.spacing(1)}px;
`;

const ErrorText = styled.Text`
  color: ${({ theme }) => theme.colors.danger};
  font-size: ${({ theme }) => theme.typography.fontSizes.sm}px;
  margin-bottom: ${({ theme }) => theme.spacing(1)}px;
`;

const PrimaryButton = styled.TouchableOpacity<{ disabled: boolean }>`
  padding: ${({ theme }) => theme.spacing(1.5)}px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
  background-color: ${({ disabled, theme }) =>
    disabled ? theme.colors.border : theme.colors.primary};
  opacity: ${({ disabled }) => (disabled ? 0.6 : 1)};
  margin-top: ${({ theme }) => theme.spacing(1)}px;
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
  margin-top: ${({ theme }) => theme.spacing(2)}px;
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
