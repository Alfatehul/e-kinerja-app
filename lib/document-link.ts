export function normalizeDocumentLink(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const withProtocol =
    /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("Tautan harus menggunakan alamat http atau https.");
    }
    return url.toString();
  } catch {
    throw new Error("Format tautan dokumen tidak valid.");
  }
}
