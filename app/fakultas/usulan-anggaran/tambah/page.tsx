"use client";

import { useState } from "react";
import Link from "next/link";
import { createProposal } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import { PROGRAM_DETAILS, PROGRAM_OPTIONS, type ProposalProgram } from "@/lib/budget-proposal-options";

export default function TambahUsulanPage() {
  const [step, setStep] = useState(0);
  const [year, setYear] = useState("");
  const [program, setProgram] = useState<ProposalProgram | "">("");
  const [sasaranProgram, setSasaranProgram] = useState("");
  const [sasaranKegiatan, setSasaranKegiatan] = useState("");
  const [kegiatan, setKegiatan] = useState("");

  const programDetails = program ? PROGRAM_DETAILS[program] : null;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#0B5B35]">
          Pengajuan anggaran
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#17231D]">
          Usulan Anggaran Baru
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64736A]">
        Lengkapi kebutuhan anggaran unit Anda. Data akan disimpan
          sebagai draft dan dapat diajukan setelah ditinjau kembali.
        </p>
      </div>
      <form
        action={createProposal}
        className="flex flex-col gap-6 rounded-2xl border border-[#DCE6DF] bg-white p-5 shadow-sm sm:p-7"
      >
        <div className="border-b border-[#EDF2EE] pb-5">
          <h2 className="text-base font-bold text-[#17231D]">
            {step < 5 ? `Langkah ${step + 1} dari 5` : "Rincian kebutuhan"}
          </h2>
          <p className="mt-1 text-xs text-[#849289]">
            Lengkapi tahun dan klasifikasi program secara berurutan.
          </p>
        </div>
        {step === 0 && (
          <div>
            <label htmlFor="year-step" className="mb-2 block text-sm font-semibold text-[#334A3C]">Tahun Anggaran</label>
            <input
              id="year-step"
              type="number"
              min="1900"
              max="9999"
              step="1"
              value={year}
              onChange={(event) => setYear(event.target.value)}
              required
              className="form-input"
            />
          </div>
        )}
        {step === 1 && (
          <div>
            <label htmlFor="program-step" className="mb-2 block text-sm font-semibold text-[#334A3C]">Nama Program</label>
            <select
              id="program-step"
              value={program}
              onChange={(event) => {
                setProgram(event.target.value as ProposalProgram | "");
                setSasaranProgram("");
                setSasaranKegiatan("");
                setKegiatan("");
              }}
              className="form-input"
            >
              <option value="">Pilih program</option>
              {PROGRAM_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
        )}
        {step === 2 && programDetails && (
          <div>
            <label htmlFor="sasaran-program-step" className="mb-2 block text-sm font-semibold text-[#334A3C]">Sasaran Program</label>
            <select
              id="sasaran-program-step"
              value={sasaranProgram}
              onChange={(event) => setSasaranProgram(event.target.value)}
              className="form-input"
            >
              <option value="">Pilih sasaran program</option>
              {programDetails.sasaranProgram.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </div>
        )}
        {step === 3 && programDetails && (
          <div>
            <label htmlFor="sasaran-kegiatan-step" className="mb-2 block text-sm font-semibold text-[#334A3C]">Sasaran Kegiatan</label>
            <select
              id="sasaran-kegiatan-step"
              value={sasaranKegiatan}
              onChange={(event) => setSasaranKegiatan(event.target.value)}
              className="form-input"
            >
              <option value="">Pilih sasaran kegiatan</option>
              <option value={programDetails.sasaranKegiatan}>{programDetails.sasaranKegiatan}</option>
            </select>
          </div>
        )}
        {step === 4 && programDetails && (
          <div>
            <label htmlFor="kegiatan-step" className="mb-2 block text-sm font-semibold text-[#334A3C]">Nama Kegiatan</label>
            <select
              id="kegiatan-step"
              value={kegiatan}
              onChange={(event) => setKegiatan(event.target.value)}
              className="form-input"
            >
              <option value="">Pilih nama kegiatan</option>
              <option value={programDetails.kegiatan}>{programDetails.kegiatan}</option>
            </select>
          </div>
        )}
        {step < 5 ? (
          <div className="flex justify-between gap-3 border-t border-[#EDF2EE] pt-5">
            <button
              type="button"
              onClick={() => setStep((current) => current - 1)}
              disabled={step === 0}
              className="rounded-xl border border-[#DCE6DF] px-5 py-3 text-sm font-semibold text-[#64736A] transition hover:bg-[#F5F8F5] disabled:invisible"
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={() => setStep((current) => current + 1)}
              disabled={
                (step === 0 && !/^\d{4}$/.test(year)) ||
                (step === 1 && !program) ||
                (step === 2 && !sasaranProgram) ||
                (step === 3 && !sasaranKegiatan) ||
                (step === 4 && !kegiatan)
              }
              className="rounded-xl bg-[#0B5B35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#08472A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Berikutnya
            </button>
          </div>
        ) : (
          <div className="flex justify-start border-t border-[#EDF2EE] pt-5">
            <button
              type="button"
              onClick={() => setStep(4)}
              className="rounded-xl border border-[#DCE6DF] px-5 py-3 text-sm font-semibold text-[#64736A] transition hover:bg-[#F5F8F5]"
            >
              Kembali
            </button>
          </div>
        )}
        {step === 5 && (
          <>
        <input type="hidden" name="year" value={year} />
        <input type="hidden" name="program" value={program} />
        <input type="hidden" name="sasaran_program" value={sasaranProgram} />
        <input type="hidden" name="sasaran_kegiatan" value={sasaranKegiatan} />
        <input type="hidden" name="kegiatan" value={kegiatan} />
        <div className="border-t border-[#EDF2EE] pt-6">
          <h2 className="text-base font-bold text-[#17231D]">Klasifikasi anggaran</h2>
          <p className="mt-1 text-xs text-[#849289]">Lengkapi struktur program, kegiatan, dan keluaran yang diajukan.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {[
            ["kementerian_lembaga", "Kementerian Negara / Lembaga"],
            ["unit_eselon", "Unit Eselon I / II"],
            ["satker", "Satker"],
            ["klasifikasi_rincian_output", "Klasifikasi Rincian Output"],
            ["rincian_output", "Rincian Output"],
            ["indikator_ro", "Indikator RO"],
            ["satuan_ukuran_keluaran", "Satuan Ukuran Keluaran"],
          ].map(([name, label]) => (
            <div key={name}>
              <label htmlFor={name} className="mb-2 block text-sm font-semibold text-[#334A3C]">{label}</label>
              <input id={name} name={name} required className="form-input" />
            </div>
          ))}
          <div>
            <label htmlFor="volume_keluaran" className="mb-2 block text-sm font-semibold text-[#334A3C]">Volume Keluaran</label>
            <input id="volume_keluaran" name="volume_keluaran" type="number" min="0" step="any" required className="form-input" />
          </div>
        </div>
        <div className="border-t border-[#EDF2EE] pt-6">
          <h2 className="text-base font-bold text-[#17231D]">Kebutuhan anggaran</h2>
          <p className="mt-1 text-xs text-[#849289]">Jelaskan kebutuhan dan masukkan total anggaran yang diajukan.</p>
        </div>
        <div>
          <label htmlFor="uraian" className="mb-2 block text-sm font-semibold text-[#334A3C]">Uraian Kebutuhan</label>
          <textarea
            id="uraian"
            name="uraian"
            required
            placeholder="Contoh: Pengadaan perangkat pendukung kegiatan..."
            className="form-input min-h-[110px] resize-y"
          />
        </div>
        <div className="rounded-2xl border border-[#DCE6DF] bg-[#FAFCFA] p-4">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#334A3C]">Rincian kebutuhan</h3>
            <p className="mt-1 text-xs text-[#849289]">Semua field berikut bersifat opsional.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sumber_dana" className="mb-2 block text-sm font-semibold text-[#334A3C]">Sumber Dana <span className="font-normal text-[#849289]">(opsional)</span></label>
              <input id="sumber_dana" name="sumber_dana" placeholder="Contoh: PNBP / BOPTN" className="form-input" />
            </div>
            <div>
              <label htmlFor="volume" className="mb-2 block text-sm font-semibold text-[#334A3C]">Volume <span className="font-normal text-[#849289]">(opsional)</span></label>
              <input id="volume" name="volume" type="number" min="0" step="any" className="form-input" />
            </div>
            <div>
              <label htmlFor="satuan" className="mb-2 block text-sm font-semibold text-[#334A3C]">Satuan <span className="font-normal text-[#849289]">(opsional)</span></label>
              <input id="satuan" name="satuan" placeholder="Contoh: paket, unit, orang" className="form-input" />
            </div>
            <div>
              <label htmlFor="harga_satuan" className="mb-2 block text-sm font-semibold text-[#334A3C]">Harga Satuan (Rp) <span className="font-normal text-[#849289]">(opsional)</span></label>
              <input id="harga_satuan" name="harga_satuan" type="number" min="0" step="any" className="form-input" />
            </div>
            <div>
              <label htmlFor="jumlah" className="mb-2 block text-sm font-semibold text-[#334A3C]">Jumlah (Rp) <span className="font-normal text-[#849289]">(opsional)</span></label>
              <input id="jumlah" name="jumlah" type="number" min="0" step="any" className="form-input" />
            </div>
          </div>
        </div>
        <div>
            <label htmlFor="total_anggaran" className="mb-2 block text-sm font-semibold text-[#334A3C]">Total Anggaran (Rp)</label>
            <input
              id="total_anggaran"
              name="total_anggaran"
              type="number"
              required
              defaultValue={0}
              min="0"
              className="form-input"
            />
        </div>
        <div>
          <label htmlFor="tor_link" className="mb-2 block text-sm font-semibold text-[#334A3C]">
            Link Dokumen TOR <span className="font-normal text-[#849289]">(opsional)</span>
          </label>
          <input
            id="tor_link"
            name="tor_link"
            type="text"
            placeholder="https://... atau www..."
            className="form-input"
          />
          <p className="mt-2 text-xs text-[#849289]">
            Mendukung Google Drive, OneDrive, Dropbox, atau tautan lain. Pastikan tautan TOR dapat diakses oleh verifikator.
          </p>
        </div>
        <div>
          <label htmlFor="rab_link" className="mb-2 block text-sm font-semibold text-[#334A3C]">
            Link Dokumen RAB <span className="font-normal text-[#849289]">(opsional)</span>
          </label>
          <input
            id="rab_link"
            name="rab_link"
            type="text"
            placeholder="https://... atau www..."
            className="form-input"
          />
          <p className="mt-2 text-xs text-[#849289]">
            Mendukung Google Drive, OneDrive, Dropbox, atau tautan lain. Pastikan tautan RAB dapat diakses oleh verifikator.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-[#EDF2EE] pt-5 sm:flex-row sm:justify-end">
          <Link href="/fakultas/usulan-anggaran" className="rounded-xl border border-[#DCE6DF] px-5 py-3 text-center text-sm font-semibold text-[#64736A] transition hover:bg-[#F5F8F5]">Batal</Link>
          <SubmitButton label="Simpan sebagai draft" loadingLabel="Menyimpan draft..." className="px-5 py-3" />
        </div>
          </>
        )}
      </form>
    </div>
  );
}
