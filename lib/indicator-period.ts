export function getIndicatorYear(
  period: string | null,
  deadline: string | null,
) {
  return (
    /\b(\d{4})\b/.exec(period ?? "")?.[1] ??
    /^(\d{4})/.exec(deadline ?? "")?.[1]
  );
}
