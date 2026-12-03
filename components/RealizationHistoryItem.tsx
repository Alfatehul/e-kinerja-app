"use client";

import { useState, type ReactNode } from "react";

export default function RealizationHistoryItem({
  amount,
  unit,
  date,
  editable,
  deleteButton,
  children,
}: {
  amount: number;
  unit: string;
  date: string;
  editable: boolean;
  deleteButton?: ReactNode;
  children: ReactNode;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="border-t border-[#E8EFEA] first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
        <div>
          <div className="text-sm font-bold text-[#0B5B35]">
            +{amount} {unit}
          </div>
          <div className="mt-0.5 text-xs text-[#849289]">{date}</div>
        </div>
        {editable && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditing((current) => !current)}
              aria-expanded={editing}
              className="text-xs font-bold text-[#0B5B35] hover:underline"
            >
              {editing ? "Tutup edit" : "Edit"}
            </button>
            {deleteButton}
          </div>
        )}
      </div>
      {editing && (
        <div className="border-t border-[#E8EFEA] bg-[#F8FBF8] px-4 py-4">
          <div className="mx-auto max-w-md">{children}</div>
        </div>
      )}
    </div>
  );
}
