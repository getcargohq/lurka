'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { RefreshCwIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';
import { refreshPost } from '@/server/actions/posts';

/** Reads the post again from X: new replies, reposts and quotes since the last read. */
export const RefreshPostButton = ({ postID }: { postID: string }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const refresh = () =>
    startTransition(async () => {
      const result = await refreshPost(postID);
      if (result.isOk === false) {
        toast.error(result.message);
        return;
      }
      router.refresh();
    });
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={refresh}
      disabled={isPending === true}
      aria-label="Read again"
      className="text-muted-foreground"
    >
      {isPending === true ? <Spinner /> : <RefreshCwIcon aria-hidden="true" />}
      <span className="hidden sm:inline">Read again</span>
    </Button>
  );
};
