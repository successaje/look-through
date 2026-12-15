import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-[1280px] flex-col items-start justify-center px-4 sm:px-6">
      <p className="eyebrow">404</p>
      <h1 className="display mt-3 text-[2.5rem] sm:text-[3.3rem]">Nothing behind this one.</h1>
      <p className="mt-4 max-w-md text-[16px] leading-relaxed text-muted">That page does not exist, or the company is not one we track. The board lists every treasury company with a tokenized share on Solana.</p>
      <Link href="/board" className="mt-8 inline-flex h-11 items-center rounded-full bg-fg px-5 text-sm font-medium text-bg">
        Open the board
      </Link>
    </div>
  );
}
