import { createContext, useCallback, useContext, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface Question {
  title: string;
  description: string;
  confirmLabel: string;
}

const ConfirmContext = createContext<((question: Question) => Promise<boolean>) | null>(null);

/** Lets any page ask "are you sure?" and wait for the answer. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [question, setQuestion] = useState<Question | null>(null);
  const answer = useRef<(yes: boolean) => void>(() => {});

  const ask = useCallback((next: Question) => {
    setQuestion(next);
    return new Promise<boolean>((resolve) => {
      answer.current = resolve;
    });
  }, []);

  const close = (yes: boolean) => {
    answer.current(yes);
    setQuestion(null);
  };

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <Dialog open={question !== null} onOpenChange={(open) => !open && close(false)}>
        {question && (
          <DialogContent role="alertdialog" className="max-w-md">
            <DialogHeader>
              <DialogTitle>{question.title}</DialogTitle>
              <DialogDescription>{question.description}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => close(false)}>Go Back</Button>
              <Button variant="destructive" onClick={() => close(true)}>{question.confirmLabel}</Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => {
  const ask = useContext(ConfirmContext);
  if (!ask) throw new Error('useConfirm must be used within ConfirmProvider');
  return ask;
};
