export const PROGRAM_OPTIONS = [
  "Program Pendidikan Tinggi",
  "Program Dukungan Manajemen",
] as const;

export type ProposalProgram = (typeof PROGRAM_OPTIONS)[number];

export const PROGRAM_DETAILS: Record<
  ProposalProgram,
  {
    sasaranProgram: readonly string[];
    sasaranKegiatan: string;
    kegiatan: string;
  }
> = {
  "Program Pendidikan Tinggi": {
    sasaranProgram: [
      "Meningkatnya partisipasi peserta didik pada PTK/Ma'had Aly",
      "Meningkatnya Kualitas Standar dan Sistem Penjaminan Mutu",
      "Meningkatnya dosen dan tenaga kependidikan yang berkualitas",
      "Meningkatnya daya saing lulusan PTK/Ma'had Aly",
      "Meningkatnya relevansi pendidikan tinggi keagamaan melalui penguatan kemitraan strategis",
      "Meningkatnya kualitas karakter keagamaan mahasiswa yang ramah, inklusif, dan selaras dengan nilai-nilai kebangsaan",
      "Meningkatnya produktivitas dan daya saing Pendidikan Tinggi",
    ],
    sasaranKegiatan: "Meningkatnya kualitas sarana dan prasarana PTK Islam",
    kegiatan:
      "Peningkatan Akses, Mutu, Relevansi dan Daya Saing Pendidikan Tinggi Keagamaan Islam",
  },
  "Program Dukungan Manajemen": {
    sasaranProgram: [
      "Meningkatnya Tata kelola Organisasi yang efektif dan akuntabel",
    ],
    sasaranKegiatan:
      "Meningkatnya kualitas layanan tata kelola dukungan manajemen Ditjen Pendidikan Islam",
    kegiatan:
      "Dukungan Manajemen Pendidikan dan Pelayanan Tugas Teknis Lainnya Pendidikan Islam",
  },
};
