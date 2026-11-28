import { PoweredByCargo } from '@cargo-ai/ui/components/powered-by-cargo';
import Link from 'next/link';
import { RealreachMark } from '@/product/RealreachMark';

/** Realreach's mark and name, and that it is Cargo's, as Olna's logo reads. */
export const Logo = () => (
  <span className="flex items-center gap-3">
    <Link
      href="/"
      className="flex items-center gap-2 text-lg font-semibold tracking-tight"
      aria-label="Realreach home"
    >
      <RealreachMark />
      Realreach
    </Link>
    <PoweredByCargo variant="plain" className="hidden border-l pl-3 sm:inline-flex" />
  </span>
);
