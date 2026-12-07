"use client";

import { useRouter } from "next/navigation";
import { deleteRealization } from "@/app/fakultas/pengisian/actions";
import ConfirmActionButton from "./ConfirmActionButton";

export default function DeleteRealizationButton({
  assignmentId,
  logId,
  tableId,
}: {
  assignmentId: string;
  logId: string;
  tableId: string;
}) {
  const router = useRouter();

  async function handleDelete() {
    const loadingStartedAt = Date.now();
    window.dispatchEvent(
      new CustomEvent("realization-table-loading", {
        detail: { tableId, loading: true },
      }),
    );
    try {
      await deleteRealization(assignmentId, logId);
      const remaining = Math.max(0, 600 - (Date.now() - loadingStartedAt));
      if (remaining > 0) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, remaining);
        });
      }
      router.refresh();
    } finally {
      window.dispatchEvent(
        new CustomEvent("realization-table-loading", {
          detail: { tableId, loading: false },
        }),
      );
    }
  }

  return (
    <ConfirmActionButton
      onConfirm={handleDelete}
      message="Entri realisasi ini akan dihapus. Lanjutkan?"
      className="text-red-600 text-xs font-semibold hover:underline"
      closeOnConfirmStart
    />
  );
}
