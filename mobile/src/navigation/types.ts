export type AuthStackParamList = {
  SignIn: undefined;
  Register:
    | {
        mode?: 'register' | 'resubmit';
        email?: string;
        name?: string;
      }
    | undefined;
  OnboardingStatus: undefined;
};

export type AppStackParamList = {
  Home: undefined;
};
