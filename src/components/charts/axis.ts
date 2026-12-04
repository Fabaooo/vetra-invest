import { formatDate, formatDateTime, formatDayMonth, formatMonthYear, formatTime } from "@/lib/format";
import type { Period } from "@/lib/market/types";

/** Rótulos do eixo X e do tooltip conforme o período (hora só quando pertinente). */
export function axisFormatters(period: Period) {
  switch (period) {
    case "24h":
      return { tick: formatTime, title: formatDateTime };
    case "7d":
    case "30d":
      return { tick: formatDayMonth, title: formatDateTime };
    case "1y":
      return { tick: formatMonthYear, title: formatDate };
  }
}

/** Escolhe formatação conforme a duração de uma série arbitrária (evolução da carteira). */
export function formattersForSpan(ms: number) {
  if (ms <= 2 * 86_400_000) return axisFormatters("24h");
  if (ms <= 120 * 86_400_000) return axisFormatters("30d");
  return axisFormatters("1y");
}
