import { MediaFrame } from '@cargo-ai/ui/components/media-frame';
import { Badge } from '@cargo-ai/ui/primitives/badge';
import { Kbd } from '@cargo-ai/ui/primitives/kbd';
import { Home, Plus, Trophy } from 'lucide-react';
import { RealreachMark } from '@/product/RealreachMark';

const people = [
  { name: 'Ada Lindqvist', why: 'Head of RevOps at Northwind', how: 'Replied', isActive: true },
  { name: 'Tomas Okafor', why: 'Founder of Brightline', how: 'Quoted', isActive: false },
  {
    name: 'Priya Raman',
    why: 'GTM Engineer at Lumen Data',
    how: 'Reposted, replied',
    isActive: false
  },
  { name: 'Jonas Weber', why: 'VP Sales at Fernhill', how: 'Replied', isActive: false }
];

/** The post screen, drawn by hand and inert: a picture of the app, with fictional people. */
export const ProductShot = () => (
  <MediaFrame title="realreach/app">
    <div inert className="flex h-112 text-left text-sm">
      <nav className="hidden w-44 shrink-0 flex-col gap-1 border-r bg-muted px-3 py-4 md:flex">
        <span className="mb-3 flex items-center gap-2 px-2 font-semibold">
          <RealreachMark className="size-5" />
          Realreach
        </span>
        <span className="mb-2 flex items-center gap-2 rounded-lg border bg-card px-2 py-1.5">
          <Plus className="size-4" />
          New check
        </span>
        <span className="flex items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground">
          <Home className="size-4" />
          Home
        </span>
        <span className="flex items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground">
          <Trophy className="size-4" />
          Launches
        </span>
        <span className="flex items-center gap-2 rounded-md bg-accent px-2 py-1.5 font-medium">
          Cargo launch post
        </span>
      </nav>
      <div className="flex w-full min-w-0 flex-col border-r sm:w-72 sm:shrink-0">
        <div className="px-4 pt-5 pb-3">
          <b className="block">Cargo launch post</b>
          <span className="text-xs text-muted-foreground">121 engaged · 20 could buy</span>
          <div className="mt-3 grid grid-cols-3 rounded-lg bg-muted p-0.5 text-xs">
            <span className="rounded-md bg-background px-2 py-1 text-center font-medium shadow-sm">
              Could buy · 20
            </span>
            <span className="px-2 py-1 text-center text-muted-foreground">All · 121</span>
            <span className="px-2 py-1 text-center text-muted-foreground">Set aside · 4</span>
          </div>
        </div>
        <div className="flex flex-col gap-0.5 px-2">
          {people.map((person) => (
            <span
              key={person.name}
              className={person.isActive === true ? 'rounded-lg bg-accent px-3 py-2' : 'px-3 py-2'}
            >
              <b className="block font-medium">{person.name}</b>
              <span className="block truncate text-xs text-muted-foreground">
                {person.why} · {person.how}
              </span>
            </span>
          ))}
        </div>
      </div>
      <div className="hidden min-w-0 flex-1 flex-col sm:flex">
        <div className="flex flex-1 flex-col gap-3 px-6 py-6">
          <span className="text-xs text-muted-foreground">
            Replied 16h ago to @getcargohq’s post
          </span>
          <b className="text-xl font-semibold tracking-tight">Ada Lindqvist</b>
          <div className="flex gap-1.5">
            <Badge>Strong fit · 96</Badge>
            <Badge variant="muted">GTM and RevOps</Badge>
          </div>
          <div className="rounded-xl border bg-card p-4">
            <b className="block text-xs text-muted-foreground">Why they fit</b>
            Head of RevOps at Northwind. Asked whether it syncs back to the CRM.
          </div>
          <div className="rounded-xl border bg-card p-4 text-muted-foreground">
            “Does this sync back to HubSpot or only read from it?”
          </div>
        </div>
        <div className="flex items-center gap-2 border-t px-6 py-3 text-xs">
          <span className="rounded-full bg-foreground px-3 py-1.5 text-background">
            Add to HubSpot <Kbd>A</Kbd>
          </span>
          <span className="rounded-full border px-3 py-1.5">
            Draft a message <Kbd>M</Kbd>
          </span>
          <span className="px-3 py-1.5 text-muted-foreground">Skip</span>
        </div>
      </div>
    </div>
  </MediaFrame>
);
