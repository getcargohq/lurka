'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@cargo-ai/ui/primitives/alert-dialog';
import { Button } from '@cargo-ai/ui/primitives/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@cargo-ai/ui/primitives/dropdown-menu';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { EllipsisIcon, Trash2Icon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { deletePost } from '@/server/actions/posts';

/** The post's other actions: for now, deleting it, after the user confirms. */
export const PostMenu = ({ postID }: { postID: string }) => {
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const remove = () =>
    startTransition(async () => {
      const result = await deletePost(postID);
      if (result.isOk === false) {
        toast.error(result.message);
        return;
      }
      setIsConfirming(false);
      toast.success('Post deleted.');
      router.push(result.data);
      router.refresh();
    });
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="More for this post">
            <EllipsisIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem variant="destructive" onSelect={() => setIsConfirming(true)}>
            <Trash2Icon />
            Delete post
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={isConfirming} onOpenChange={setIsConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this post?</AlertDialogTitle>
            <AlertDialogDescription>
              It leaves Posts, and its people leave People unless another post has them. Its rows
              leave your Cargo workspace. This cannot be undone; you can check the post again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending === true}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isPending === true}
              onClick={(event) => {
                event.preventDefault();
                remove();
              }}
            >
              {isPending === true ? <Spinner /> : null}
              Delete post
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
