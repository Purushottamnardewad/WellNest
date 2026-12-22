/** Whether any of the texts contains what was typed. */
export const matches = (query: string, ...texts: (string | null | undefined)[]) =>
  texts.some((text) => text?.toLowerCase().includes(query.trim().toLowerCase()));
