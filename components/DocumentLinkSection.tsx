"use client";

import { useState } from "react";
import SubmitButton from "@/components/SubmitButton";
import { useToast } from "@/components/ToastProvider";
import { normalizeDocumentLink } from "@/lib/document-link";

type SaveAction = (formData: FormData) => void | Promise<void>;
type DeleteAction = () => void | Promise<void>;

export default function DocumentLinkSection({
  initialDocumentLink,
  saveAction,
  deleteAction,
}: {
  initialDocumentLink: string | null;
  saveAction: SaveAction;
  deleteAction: DeleteAction;
}) {
  const [documentLink, setDocumentLink] = useState(initialDocumentLink);
  const { success } = useToast();

  async function handleSave(formData: FormData) {
    await saveAction(formData);
    setDocumentLink(
      normalizeDocumentLink(String(formData.get("document_link") ?? "")),
    );
    success("Dokumen pendukung berhasil disimpan.");
  }

  async function handleDelete() {
    await deleteAction();
    setDocumentLink(null);
    success("Dokumen pendukung berhasil dihapus.");
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-[#DCE6DF] bg-white p-4 sm:p-5">
      <div className="flex-1">
        <h3 className="mb-1.5 text-sm font-semibold text-[#334A3C]">
          Tautan dokumen pendukung
        </h3>
        {documentLink ? (
          <a
            id="document-link-target"
            href={documentLink}
            target="_blank"
            rel="noreferrer"
            className="break-all text-sm font-medium text-[#0B5B35] underline"
          >
            {documentLink}
          </a>
        ) : (
          <form action={handleSave} className="flex flex-col gap-3">
            <input
              id="document-link-target"
              name="document_link"
              type="text"
              placeholder="https://... atau www..."
              className="form-input"
            />
            <p className="text-xs text-[#849289]">
              Mendukung Google Drive, OneDrive, Dropbox, atau tautan dokumen lain. Tautan wajib diisi sebelum submit.
            </p>
            <SubmitButton
              label="Simpan tautan"
              loadingLabel="Menyimpan..."
              variant="blue"
              className="self-start px-4 py-2.5"
            />
          </form>
        )}
      </div>
      {documentLink && (
        <form action={handleDelete}>
          <SubmitButton
            label="Hapus tautan"
            loadingLabel="Menghapus..."
            variant="danger"
            className="px-4 py-2.5"
          />
        </form>
      )}
    </section>
  );
}
