export const decodeToken = (token: string): any | null => {
  try {
    return JSON.parse(atob(token));
  } catch (error) {
    return null;
  }
};

export const isValidToken = (token: string): boolean => {
  try {
    const { exp } = decodeToken(token);
    if (!exp) return false;
    return Date.now() / 1000 < exp;
  } catch (error) {
    return false;
  }
};