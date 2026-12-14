const indicatorPositions = [
  {
    name: "jumlah mahasiswa yang berkegiatan di luar program studi",
    position: 3,
  },
  {
    name: "jumlah dosen yang berkegiatan tridarma di perguruan tinggi lain",
    position: 6,
  },
];

function normalizeIndicatorName(name: string | null | undefined) {
  return name?.replace(/\s+/g, " ").trim().toLocaleLowerCase("id-ID") ?? "";
}

export function applyIndicatorDisplayOrder<T>(
  items: readonly T[],
  getName: (item: T) => string | null | undefined,
): T[] {
  const orderedItems = [...items];

  for (const indicator of indicatorPositions) {
    const targetIndex = orderedItems.findIndex((item) =>
      normalizeIndicatorName(getName(item)).includes(indicator.name),
    );
    if (targetIndex < 0) continue;

    const [target] = orderedItems.splice(targetIndex, 1);
    orderedItems.splice(
      Math.min(indicator.position - 1, orderedItems.length),
      0,
      target,
    );
  }
  return orderedItems;
}
