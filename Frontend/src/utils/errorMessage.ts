export const errorMessage = (err: unknown) =>
  err instanceof Error && err.message ? err.message : 'Something went wrong. Please try again.';
