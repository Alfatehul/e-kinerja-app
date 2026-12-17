UPDATE public.indicators
SET description = 'Dosen yang berkegiatan tridarma di kampus luar negeri yang termasuk kampus QS100'
WHERE
  (
    btrim(name) = 'Jumlah dosen yang berkegiatan tridarma di QS100 berdasarkan bidang ilmu'
    OR btrim(name) = 'Jumlah dosen yang berkegiatan tridarma di QS100 berdasarkan bidang ilmu (QS100 by subject)'
  )
  OR (
    name ILIKE '%dosen%'
    AND name ILIKE '%berkegiatan%'
    AND name ILIKE '%tridarma%'
    AND (name ILIKE '%QS100%' OR name ILIKE '%QS 100%')
  );
