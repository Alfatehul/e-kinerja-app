"use client";

import SubmitButton from "@/components/SubmitButton";
import { useToast } from "@/components/ToastProvider";

type UpdateAction = (formData: FormData) => void | Promise<void>;

const realizationUnits = [
  "tahun",
  "orang",
  "OB",
  "OLT",
  "OH",
  "LS",
  "paket",
  "meter",
  "unit",
  "OM",
  "SKS",
  "TM",
  "buah",
  "semester",
  "prodi",
  "bulan",
  "artikel",
  "index",
  "Nilai",
  "Rp.",
  "Kerja Sama",
  "judul",
  "%",
];

export default function EditRealizationLogForm({
  action,
  amount,
  date,
  unit,
}: {
  action: UpdateAction;
  amount: number;
  date: string;
  unit: string;
}) {
  const { success } = useToast();

  async function handleSave(formData: FormData) {
    await action(formData);
    success("Realisasi berhasil diedit.");
  }

  return (
    <form
      action={handleSave}
      className="flex flex-col gap-4 rounded-lg border border-[#E1DDCF] bg-white p-6"
    >
      <div>
        <label className="mb-1 block text-sm font-semibold">Jumlah</label>
        <input
          name="amount"
          type="number"
          step="any"
          required
          defaultValue={amount}
          className="w-full rounded-md border border-[#E1DDCF] p-2 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-semibold">Tanggal</label>
        <input
          name="date"
          type="date"
          required
          defaultValue={date}
          className="w-full rounded-md border border-[#E1DDCF] p-2 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-semibold">
          Satuan realisasi
        </label>
        <select
          name="realization_unit"
          required
          defaultValue={unit}
          className="w-full rounded-md border border-[#E1DDCF] p-2 text-sm"
        >
          {unit && !realizationUnits.includes(unit) && (
            <option value={unit}>{unit}</option>
          )}
          {realizationUnits.map((realizationUnit) => (
            <option key={realizationUnit} value={realizationUnit}>
              {realizationUnit}
            </option>
          ))}
        </select>
      </div>
      <SubmitButton
        label="Simpan Perubahan"
        loadingLabel="Menyimpan..."
        className="self-start rounded-md px-4 py-2"
      />
    </form>
  );
}
