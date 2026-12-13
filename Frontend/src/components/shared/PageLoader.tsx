import { Loader2 } from 'lucide-react';

export const PageLoader = () => (
  <div role="status" className="flex justify-center py-16">
    <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
    <span className="sr-only">Loading...</span>
  </div>
);
