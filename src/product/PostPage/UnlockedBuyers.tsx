'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { Download, Send } from 'lucide-react';
import { useState } from 'react';
import { buildBuyersCSV } from '@/lib/csv';
import { formatCount, pluralize } from '@/lib/format';
import { sortBuyers } from '@/lib/summary';
import { sendToCRM } from '@/server/actions/read';
import type { JudgedPerson, PostAnalysis } from '@/types';
import { BuyerRow } from './BuyerRow';

type UnlockedBuyersProps = {
  analysis: PostAnalysis;
  /** The CRM connected to the workspace, or null. */
  crmName: string | null;
};

function downloadCSV(analysis: PostAnalysis) {
  const blob = new Blob([buildBuyersCSV(sortBuyers(analysis.people))], {
    type: 'text/csv;charset=utf-8'
  });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `buyers-${analysis.post.postID}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function listSetAside(people: JudgedPerson[]): JudgedPerson[] {
  return people.filter((person) => person.promoter.isSetAside === true);
}

/** Signed in: the buyers themselves, with the CSV, the CRM and every work email found. */
export const UnlockedBuyers = ({ analysis, crmName }: UnlockedBuyersProps) => {
  const buyers = sortBuyers(analysis.people);
  const setAside = listSetAside(analysis.people);
  const emailCount = buyers.filter((person) => person.email !== null).length;
  const [isShowingSetAside, setIsShowingSetAside] = useState(false);
  const [crmState, setCRMState] = useState<{ isBusy: boolean; message: string }>({
    isBusy: false,
    message: ''
  });

  const send = async () => {
    setCRMState({ isBusy: true, message: '' });
    const result = await sendToCRM(analysis.post.postID);
    setCRMState({
      isBusy: false,
      message:
        result.isOk === true
          ? `${pluralize(result.data, 'person', 'people')} added to ${crmName !== null ? crmName : 'your CRM'}.`
          : result.message
    });
  };

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border bg-card">
      <header className="flex flex-wrap items-center gap-3 border-b px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">
            {pluralize(buyers.length, 'person', 'people')} could buy
          </h2>
          <p className="text-xs text-muted-foreground">
            {formatCount(emailCount)} work emails found · {formatCount(setAside.length)} launch
            promoters set aside
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => downloadCSV(analysis)}>
          <Download />
          Download CSV
        </Button>
        {crmName !== null ? (
          <Button
            size="sm"
            onClick={() => void send()}
            disabled={crmState.isBusy === true || emailCount === 0}
          >
            {crmState.isBusy === true ? <Spinner /> : <Send />}
            Send to {crmName}
          </Button>
        ) : null}
      </header>
      {crmState.message !== '' ? (
        <p className="border-b px-5 py-2 text-sm text-muted-foreground">{crmState.message}</p>
      ) : null}
      <ul className="divide-y">
        {buyers.map((person) => (
          <BuyerRow key={person.handle} person={person} />
        ))}
      </ul>
      {setAside.length > 0 ? (
        <div className="border-t px-5 py-3">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setIsShowingSetAside(isShowingSetAside === false)}
          >
            {isShowingSetAside === true ? 'Hide' : 'Show'} the {formatCount(setAside.length)} set
            aside
          </Button>
        </div>
      ) : null}
      {isShowingSetAside === true ? (
        <ul className="divide-y border-t bg-muted">
          {setAside.map((person) => (
            <BuyerRow key={person.handle} person={person} />
          ))}
        </ul>
      ) : null}
    </section>
  );
};
