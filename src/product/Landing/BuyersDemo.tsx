import { Badge } from '@cargo-ai/ui/primitives/badge';

const rows = [
  { name: 'Ada Lindqvist', why: 'Head of RevOps at Northwind. Asked about the CRM sync.', fit: 96 },
  { name: 'Tomas Okafor', why: 'Founder of Brightline. Quoted it with a use case.', fit: 95 },
  { name: 'Priya Raman', why: 'GTM Engineer at Lumen Data. Asked about enrichment.', fit: 94 }
];

/** The buyers list, drawn small, with fictional people. */
export const BuyersDemo = () => (
  <div className="divide-y rounded-2xl border bg-card shadow-sm">
    {rows.map((row) => (
      <div key={row.name} className="flex items-start gap-3 px-4 py-3 text-sm">
        <span className="min-w-0 flex-1">
          <b className="block font-semibold">{row.name}</b>
          <span className="block truncate text-muted-foreground">{row.why}</span>
        </span>
        <Badge>{row.fit}</Badge>
      </div>
    ))}
    <div className="px-4 py-3 text-xs text-muted-foreground">
      ada@northwind.example and 14 more work emails found
    </div>
  </div>
);
