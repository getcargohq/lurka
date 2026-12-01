import { cn } from '@cargo-ai/ui/lib/utils';
import type { AgentName } from '@/types';

/** Monochrome marks drawn in the text color, so they read in light and dark. */
const INLINE_MARKS: Partial<Record<AgentName, string>> = {
  cursor:
    'M22.106 5.68L12.5.135a.998.998 0 00-.998 0L1.893 5.68a.84.84 0 00-.419.726v11.186c0 .3.16.577.42.727l9.607 5.547a.999.999 0 00.998 0l9.608-5.547a.84.84 0 00.42-.727V6.407a.84.84 0 00-.42-.726zm-.603 1.176L12.228 22.92c-.063.108-.228.064-.228-.061V12.34a.59.59 0 00-.295-.51l-9.11-5.26c-.107-.062-.063-.228.062-.228h18.55c.264 0 .428.286.296.514z',
  grok: 'M9.27 15.29l7.978-5.897c.391-.29.95-.177 1.137.272.98 2.369.542 5.215-1.41 7.169-1.951 1.954-4.667 2.382-7.149 1.406l-2.711 1.257c3.889 2.661 8.611 2.003 11.562-.953 2.341-2.344 3.066-5.539 2.388-8.42l.006.007c-.983-4.232.242-5.924 2.75-9.383.06-.082.12-.164.179-.248l-3.301 3.305v-.01L9.267 15.292M7.623 16.723c-2.792-2.67-2.31-6.801.071-9.184 1.761-1.763 4.647-2.483 7.166-1.425l2.705-1.25a7.808 7.808 0 00-1.829-1A8.975 8.975 0 005.984 5.83c-2.533 2.536-3.33 6.436-1.962 9.764 1.022 2.487-.653 4.246-2.34 6.022-.599.63-1.199 1.259-1.682 1.925l7.62-6.815'
};

/** The coding agents Lurka's skill works in, each by its own mark. */
export const AgentLogo = ({ name, className }: { name: AgentName; className?: string }) => {
  const mark = INLINE_MARKS[name];
  if (mark !== undefined) {
    return (
      <svg viewBox="0 0 24 24" className={cn('size-4', className)} aria-hidden="true">
        <path d={mark} fill="currentColor" fillRule="evenodd" />
      </svg>
    );
  }
  return (
    // biome-ignore lint/performance/noImgElement: a tiny static mark, nothing for next/image to do
    <img src={`/agents/${name}.svg`} alt="" className={cn('size-4', className)} />
  );
};
