import Image from 'next/image';

export default function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <Image src="/logo.png" alt="" width={48} height={35} loading="eager" className="h-auto w-10 lg:w-12" />
      <span className="text-[17px]/[24px] font-bold tracking-[-0.01em] text-ink-strong lg:text-[20px]/[28px]">
        DinusPark
      </span>
    </span>
  );
}
