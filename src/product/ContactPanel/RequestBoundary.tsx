import { Button } from '@cargo-ai/ui/primitives/button';
import { Empty, EmptyContent, EmptyDescription } from '@cargo-ai/ui/primitives/empty';
import type { ReactNode } from 'react';
import type { RequestState } from '@/types';

type RequestBoundaryProps<Data> = {
  request: RequestState<Data>;
  skeleton: ReactNode;
  children: (data: Data) => ReactNode;
};

export const RequestBoundary = <Data,>({
  request,
  skeleton,
  children
}: RequestBoundaryProps<Data>) => {
  if (request.data !== null) return <>{children(request.data)}</>;
  if (request.errorMessage !== null) {
    return (
      <Empty className="border">
        <EmptyDescription>{request.errorMessage}</EmptyDescription>
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={request.reload}>
            Try again
          </Button>
        </EmptyContent>
      </Empty>
    );
  }
  return (
    <output className="block" aria-busy="true" aria-label="Loading">
      {skeleton}
    </output>
  );
};
