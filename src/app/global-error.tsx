'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import type { ErrorInfo } from 'next/error';
import { FullPageMessage } from '@/product/FullPageMessage';

import './globals.css';

export default function GlobalError({ retry }: ErrorInfo) {
  return (
    <html lang="en">
      <body>
        <FullPageMessage
          title="Something went wrong."
          description="Tiltly could not load. Try again in a moment."
          action={
            <div className="flex gap-2">
              <Button size="sm" onClick={retry}>
                Try again
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href="/app">Back to today's list</a>
              </Button>
            </div>
          }
        />
      </body>
    </html>
  );
}
