"use client";

import Link, { useLinkStatus } from "next/link";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import LoadingSpinner from "./LoadingSpinner";

function PendingIndicator() {
  const { pending } = useLinkStatus();

  if (!pending || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#17231D]/20 px-4 backdrop-blur-[2px]"
    >
      <span className="inline-flex items-center gap-3 rounded-xl border border-[#DCE6DF] bg-white px-5 py-4 text-sm font-semibold text-[#0B5B35] shadow-xl">
        <LoadingSpinner size="sm" color="brand" />
        Memuat...
      </span>
    </div>,
    document.body,
  );
}

export default function QuarterCardLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={`relative overflow-hidden ${className}`}
    >
      {children}
      <PendingIndicator />
    </Link>
  );
}
