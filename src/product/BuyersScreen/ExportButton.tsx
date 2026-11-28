'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Download } from 'lucide-react';
import { buildBuyersCSV } from '@/lib/csv';
import { sortBuyers } from '@/lib/summary';
import type { PostAnalysis } from '@/types';

/** The buyers as a CSV file, built in the browser from what is on screen. */
export const ExportButton = ({ analysis }: { analysis: PostAnalysis }) => {
  const download = () => {
    const blob = new Blob([buildBuyersCSV(sortBuyers(analysis.people))], {
      type: 'text/csv;charset=utf-8'
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `buyers-${analysis.post.postID}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  return (
    <Button size="xs" variant="outline" onClick={download} className="shrink-0">
      <Download />
      Export CSV
    </Button>
  );
};
