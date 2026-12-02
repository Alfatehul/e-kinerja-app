do $$
declare
  v_fisip_id public.faculties.id%type;
  v_fk_id public.faculties.id%type;
  v_fisip_count integer;
  v_fk_count integer;
  v_eligible_faculty_count integer;
  v_period record;
  v_indicator_count integer;
  v_fisip_q3_count integer;
  v_inserted_count integer;
begin
  select count(*)
  into v_fisip_count
  from public.faculties
  where upper(btrim(code)) = 'FISIP'
    and status = 'Aktif';

  select count(*)
  into v_fk_count
  from public.faculties
  where upper(btrim(code)) = 'FK'
    and status = 'Aktif';

  if v_fisip_count <> 1 or v_fk_count <> 1 then
    raise exception
      'Diperlukan tepat satu fakultas aktif berkode FISIP dan FK (ditemukan FISIP: %, FK: %).',
      v_fisip_count,
      v_fk_count;
  end if;

  select id
  into v_fisip_id
  from public.faculties
  where upper(btrim(code)) = 'FISIP'
    and status = 'Aktif';

  select id
  into v_fk_id
  from public.faculties
  where upper(btrim(code)) = 'FK'
    and status = 'Aktif';

  if v_fisip_id = v_fk_id then
    raise exception 'FISIP dan FK harus merupakan fakultas yang berbeda.';
  end if;

  select count(*)
  into v_eligible_faculty_count
  from public.faculties f
  where f.status = 'Aktif'
    and upper(btrim(f.code)) not in (
      'LPM',
      'LP2M',
      'BIRO AAKK',
      'BIRO AUPK',
      'LPM/CDC',
      'SPI',
      'PLI',
      'FISIP',
      'FK'
    );

  if v_eligible_faculty_count = 0 then
    raise exception 'Tidak ada fakultas aktif lain untuk mengenali indikator fakultas.';
  end if;

  create temporary table faculty_indicator_backfill_candidates
  on commit drop
  as
  select
    i.id,
    i.quarter,
    coalesce(
      substring(i.period from '([0-9]{4})'),
      to_char(i.deadline, 'YYYY')
    ) as indicator_year
  from public.indicators i
  where i.quarter in ('1', '2', '3', '4')
    and coalesce(
      substring(i.period from '([0-9]{4})'),
      to_char(i.deadline, 'YYYY')
    ) is not null
    and not exists (
      select 1
      from public.faculties f
      where f.status = 'Aktif'
        and upper(btrim(f.code)) not in (
          'LPM',
          'LP2M',
          'BIRO AAKK',
          'BIRO AUPK',
          'LPM/CDC',
          'SPI',
          'PLI',
          'FISIP',
          'FK'
        )
        and not exists (
          select 1
          from public.indicator_assignments a
          where a.indicator_id = i.id
            and a.faculty_id = f.id
        )
    );

  if not exists (select 1 from faculty_indicator_backfill_candidates) then
    raise exception 'Tidak ditemukan indikator fakultas yang ditugaskan ke seluruh fakultas lainnya.';
  end if;

  for v_period in
    select indicator_year, quarter
    from faculty_indicator_backfill_candidates
    group by indicator_year, quarter
  loop
    select count(*)
    into v_indicator_count
    from faculty_indicator_backfill_candidates c
    where c.indicator_year = v_period.indicator_year
      and c.quarter = v_period.quarter;

    if v_indicator_count <> 11 then
      raise exception
        'Periode tahun % triwulan % memiliki % indikator fakultas, seharusnya 11.',
        v_period.indicator_year,
        v_period.quarter,
        v_indicator_count;
    end if;
  end loop;

  select count(*)
  into v_fisip_q3_count
  from faculty_indicator_backfill_candidates c
  join public.indicator_assignments a
    on a.indicator_id = c.id
   and a.faculty_id = v_fisip_id
  where c.indicator_year = '2026'
    and c.quarter = '3';

  if v_fisip_q3_count <> 11 then
    raise exception
      'FISIP Q3 2026 harus sudah memiliki 11 penugasan sebelum migrasi (ditemukan %).',
      v_fisip_q3_count;
  end if;

  insert into public.indicator_assignments (indicator_id, faculty_id)
  select c.id, target.faculty_id
  from faculty_indicator_backfill_candidates c
  cross join (
    values
      (v_fisip_id),
      (v_fk_id)
  ) as target(faculty_id)
  where not (
      target.faculty_id = v_fisip_id
      and c.indicator_year = '2026'
      and c.quarter = '3'
    )
    and not exists (
      select 1
      from public.indicator_assignments a
      where a.indicator_id = c.id
        and a.faculty_id = target.faculty_id
    );

  get diagnostics v_inserted_count = row_count;
  raise notice 'Berhasil menambahkan % penugasan fakultas.', v_inserted_count;
end
$$;
