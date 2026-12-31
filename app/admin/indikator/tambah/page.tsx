import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import SubmitButton from "@/components/SubmitButton";

const categories = [
  "Pendidikan",
  "Penelitian",
  "Pengabdian",
  "Kemahasiswaan",
  "SDM",
  "Keuangan",
  "Sarana Prasarana",
  "Tata Kelola",
  "Kerja Sama",
  "Akreditasi",
];

const units = [
  "tahun",
  "orang",
  "Orang",
  "Rp.",
  "Nilai",
  "Peringkat",
  "Rasio",
  "Prodi",
  "bulan",
  "Kerja Sama",
  "Jumlah",
  "publikasi",
  "karya tulis",
  "riset dan inovasi",
  "penelitian",
  "HAKI",
  "PKM",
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
  "artikel",
  "index",
  "judul",
  "%",
];

export default async function TambahIndikatorPage() {
  const supabase = await createClient();

  const { data: faculties } = await supabase
    .from("faculties")
    .select("id, name, code")
    .order("name");

  async function createIndicator(formData: FormData) {
    "use server";

    const period = String(formData.get("period") ?? "").trim();
    if (!/\b\d{4}\b/.test(period)) {
      throw new Error(
        "Periode wajib diisi dan harus mencantumkan tahun, misalnya 2026.",
      );
    }

    const supabase = await createClient();

    const selectedFaculties = formData.getAll("faculties") as string[];

    const { data: existingIndicators, error: codeQueryError } = await supabase
      .from("indicators")
      .select("code");

    if (codeQueryError) {
      throw new Error(codeQueryError.message);
    }

    const nextCodeNumber =
      (existingIndicators ?? []).reduce((highest, indicator) => {
        const match = /^IND-(\d+)$/i.exec(indicator.code ?? "");
        return match ? Math.max(highest, Number(match[1])) : highest;
      }, 0) + 1;
    const code = `IND-${String(nextCodeNumber).padStart(3, "0")}`;

    const { data: newIndicator, error } = await supabase
      .from("indicators")
      .insert({
        code,
        name: formData.get("name") as string,
        description: formData.get("description") as string,
        category: formData.get("category") as string,
        target: String(formData.get("target") ?? "").trim()
          ? Number(formData.get("target"))
          : null,
        unit: formData.get("unit") as string,
        period,
        quarter: formData.get("quarter") as string,
        deadline: formData.get("deadline") as string,
      })
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    if (selectedFaculties.length > 0) {
      const assignments = selectedFaculties.map((facultyId) => ({
        indicator_id: newIndicator.id,
        faculty_id: facultyId,
      }));

      await supabase.from("indicator_assignments").insert(assignments);
    }

    redirect("/admin/indikator?notice=created&modal=closed");
  }

  return (
    <div className="mx-auto w-full max-w-4xl pb-10">
      {/* FORM */}
      <form
        action={createIndicator}
        className="overflow-hidden rounded-2xl border border-[#DCE6DF] bg-white shadow-[0_12px_35px_rgba(23,35,29,0.06)]"
      >
        {/* FORM HEADER */}
        <div className="border-b border-[#DCE6DF] bg-[#F8FBF8] px-6 py-5">
          <h2 className="text-base font-bold text-[#14532D]">
            Informasi Indikator
          </h2>

          <p className="mt-1 text-xs text-[#64736A]">
            Isi informasi indikator secara lengkap.
          </p>
        </div>

        <div className="p-6 flex flex-col gap-5">
          {/* NAMA */}
          <div>
            <label className="block text-sm font-medium text-[#374151] mb-1.5">
              Nama Indikator
              <span className="text-red-500 ml-1">*</span>
            </label>

            <input
              name="name"
              required
              className="w-full border border-[#D1D5DB] rounded-lg px-3 py-2.5 text-sm text-[#1F2937] outline-none transition focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/10"
              placeholder="Masukkan nama indikator"
            />
          </div>

          {/* DESKRIPSI */}
          <div>
            <label className="block text-sm font-medium text-[#374151] mb-1.5">
              Deskripsi
            </label>

            <textarea
              name="description"
              rows={4}
              className="w-full border border-[#D1D5DB] rounded-lg px-3 py-2.5 text-sm text-[#1F2937] outline-none resize-none transition focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/10"
              placeholder="Jelaskan indikator yang akan digunakan..."
            />
          </div>

          {/* KATEGORI + SATUAN */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1.5">
                Kategori
              </label>

              <select
                name="category"
                className="w-full border border-[#D1D5DB] rounded-lg px-3 py-2.5 text-sm text-[#1F2937] bg-white outline-none transition focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/10"
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1.5">
                Satuan
              </label>

              <select
                name="unit"
                required
                defaultValue=""
                className="w-full border border-[#D1D5DB] rounded-lg px-3 py-2.5 text-sm text-[#1F2937] bg-white outline-none transition focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/10"
              >
                <option value="" disabled>
                  Pilih satuan
                </option>
                {units.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* TARGET */}
          <div>
            <label className="block text-sm font-medium text-[#374151] mb-1.5">
              Target
            </label>

            <input
              name="target"
              type="number"
              className="w-full border border-[#D1D5DB] rounded-lg px-3 py-2.5 text-sm text-[#1F2937] outline-none transition focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/10"
              placeholder="Contoh: 100"
            />
          </div>

          {/* PERIODE + TRIWULAN + DEADLINE */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1.5">
                Periode
                <span className="text-red-500 ml-1">*</span>
              </label>

              <input
                name="period"
                required
                pattern=".*[0-9]{4}.*"
                title="Periode harus mencantumkan tahun, misalnya Tahunan 2027."
                className="w-full border border-[#D1D5DB] rounded-lg px-3 py-2.5 text-sm text-[#1F2937] outline-none transition focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/10"
                placeholder="2026"
              />
              <p className="mt-1 text-xs text-[#64736A]">
                Tahun baru akan otomatis tersedia sebagai card periode.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1.5">
                Triwulan
                <span className="text-red-500 ml-1">*</span>
              </label>
              <select
                name="quarter"
                required
                defaultValue="1"
                className="w-full border border-[#D1D5DB] rounded-lg px-3 py-2.5 text-sm text-[#1F2937] bg-white outline-none transition focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/10"
              >
                <option value="1">Triwulan I (Januari - Maret)</option>
                <option value="2">Triwulan II (April - Juni)</option>
                <option value="3">Triwulan III (Juli - September)</option>
                <option value="4">Triwulan IV (Oktober - Desember)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#374151] mb-1.5">
                Deadline
                <span className="text-red-500 ml-1">*</span>
              </label>

              <input
                name="deadline"
                type="date"
                required
                className="w-full border border-[#D1D5DB] rounded-lg px-3 py-2.5 text-sm text-[#1F2937] outline-none transition focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/10"
              />
            </div>
          </div>

          {/* FAKULTAS */}
          <div>
            <label className="block text-sm font-medium text-[#374151] mb-1.5">
              Fakultas / Unit yang Wajib Mengisi
            </label>

            <p className="text-xs text-[#6B7280] mb-3">
              Pilih fakultas atau unit yang diwajibkan mengisi indikator ini.
            </p>

            <div className="overflow-hidden rounded-xl border border-[#DCE6DF]">
              <div className="grid grid-cols-[52px_120px_1fr] items-center bg-[#F3F8F4] px-4 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#64736A]">
                <span>Pilih</span>
                <span>Kode</span>
                <span>Nama Fakultas / Unit</span>
              </div>
              <div className="divide-y divide-[#E8EFEA]">
                {faculties?.map((f) => (
                  <label
                    key={f.id}
                    className="grid cursor-pointer grid-cols-[52px_120px_1fr] items-center px-4 py-3 text-sm transition-colors hover:bg-[#F8FBF8]"
                  >
                    <span>
                      <input
                        type="checkbox"
                        name="faculties"
                        value={f.id}
                        className="h-4 w-4 accent-[#16A34A]"
                      />
                    </span>
                    <span className="font-semibold text-[#14532D]">
                      {f.code}
                    </span>
                    <span className="text-[#374151]">{f.name}</span>
                  </label>
                ))}
                {faculties?.length === 0 && (
                  <p className="px-4 py-6 text-center text-sm text-[#64736A]">
                    Belum ada data Fakultas / Unit.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex justify-end border-t border-[#DCE6DF] bg-[#F8FBF8] px-6 py-4">
          <SubmitButton
            label="Simpan Indikator"
            loadingLabel="Menyimpan indikator..."
            className="cursor-pointer rounded-lg px-5 py-2.5"
          />
        </div>
      </form>
    </div>
  );
}
