export const constants = {
  APP_NAME: 'pharma_try',
  VERSION: '1.0.0',
};

export const getAppInfo = (): string => {
  return `${constants.APP_NAME} v${constants.VERSION}`;
};
