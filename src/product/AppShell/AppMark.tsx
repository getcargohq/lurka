import Image from 'next/image';

export const AppMark = () => (
  <Image
    src="/favicon.svg"
    alt=""
    aria-hidden="true"
    width={32}
    height={32}
    className="rounded-lg"
  />
);
