import { createContext, useContext } from 'react';

export interface Question {
  title: string;
  description: string;
  confirmLabel: string;
}

export const ConfirmContext = createContext<((question: Question) => Promise<boolean>) | null>(null);

export const useConfirm = () => {
  const ask = useContext(ConfirmContext);
  if (!ask) throw new Error('useConfirm must be used within ConfirmProvider');
  return ask;
};
