import { EyeOffIcon, LockIcon, MessageSquareOffIcon, ShieldCheckIcon } from 'lucide-react';
import { SectionTag } from './SectionTag';

const trust = [
  {
    icon: EyeOffIcon,
    title: 'Read only',
    text: 'Public replies, reposts and quotes on the post you paste.'
  },
  {
    icon: LockIcon,
    title: 'Names only after you sign in',
    text: 'Kept in your own Cargo workspace.'
  },
  {
    icon: MessageSquareOffIcon,
    title: 'You decide who to reach',
    text: 'You reply yourself on X. Nothing is ever sent for you.'
  }
];

export const PrivacyPanel = () => (
  <section className="mx-auto max-w-6xl px-4 pb-16 md:px-8">
    <div className="grid gap-8 rounded-3xl border bg-card p-6 md:grid-cols-2 md:gap-12 md:p-10">
      <div className="flex flex-col gap-3">
        <SectionTag icon={ShieldCheckIcon}>Privacy</SectionTag>
        <h2 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
          Nobody hears from you
        </h2>
        <p className="max-w-md text-base leading-relaxed text-pretty text-secondary-foreground">
          Lurka never posts, likes or sends a message, and the public answer shows counts, never
          names.
        </p>
      </div>
      <ul className="flex flex-col divide-y">
        {trust.map((item) => (
          <li key={item.title} className="flex gap-3.5 py-3.5 first:pt-0 last:pb-0">
            <item.icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="flex flex-col gap-0.5">
              <b className="text-sm font-semibold">{item.title}</b>
              <span className="text-sm text-muted-foreground">{item.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  </section>
);
