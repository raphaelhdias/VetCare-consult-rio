import { NextResponse } from "next/server";

export function jsonOk(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function parseId(raw: string): number | null {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

/**
 * Fuso horário da clínica. Os servidores do Netlify rodam em UTC, então as
 * datas "de hoje" são sempre calculadas no horário de Brasília.
 */
export const CLINIC_TIME_ZONE = "America/Sao_Paulo";

function localParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return { yyyy: get("year"), mm: get("month"), dd: get("day"), hh: get("hour"), min: get("minute") };
}

/** Data local (YYYY-MM-DD) deslocada em N dias a partir de hoje. */
export function localDateOffset(daysOffset: number): string {
  const { yyyy, mm, dd } = localParts(new Date());
  const d = new Date(Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd) + daysOffset));
  return d.toISOString().slice(0, 10);
}

export function todayLocalISO(): string {
  return localDateOffset(0);
}

export function nowLocalDateTime(): string {
  const { yyyy, mm, dd, hh, min } = localParts(new Date());
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}
