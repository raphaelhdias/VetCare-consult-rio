export function formatBRL(value: number | null | undefined): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(num);
}

export function formatDateBR(isoDate: string | null | undefined): string {
  if (!isoDate) return "-";
  const datePart = isoDate.slice(0, 10);
  const parts = datePart.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTimeBR(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) return "-";
  const [datePart, timePart] = isoDateTime.split("T");
  const dateStr = formatDateBR(datePart);
  if (!timePart) return dateStr;
  return `${dateStr} ${timePart.slice(0, 5)}`;
}

export function todayInputDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function nowInputDateTime(): string {
  const d = new Date();
  return `${todayInputDate()}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function calcAgeLabel(birthDate: string | null | undefined): string {
  if (!birthDate) return "Idade não informada";
  const birth = new Date(birthDate + "T00:00:00");
  if (Number.isNaN(birth.getTime())) return "Idade não informada";
  const now = new Date();
  let months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (months < 0) months = 0;
  if (months < 12) return `${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return rem > 0 ? `${years}a ${rem}m` : `${years} ${years === 1 ? "ano" : "anos"}`;
}
