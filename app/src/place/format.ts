// Formatari comune pentru panoul locului: ora Romaniei si aglomerarea in cuvinte.
const TZ = "Europe/Bucharest";

const timeFormat = new Intl.DateTimeFormat("ro-RO", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dateFormat = new Intl.DateTimeFormat("ro-RO", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" });

export const formatTime = (ms: number) => timeFormat.format(ms);
export const formatDate = (ms: number) => dateFormat.format(ms);

// 1 = foarte plin ... 5 = aproape gol (aceeasi scara ca la criteriul "Aglomerare")
export const crowdLabels: Record<number, string> = {
  1: "foarte aglomerat",
  2: "aglomerat",
  3: "moderat",
  4: "destul de liber",
  5: "aproape gol",
};

export const crowdWord = (value: number) => crowdLabels[Math.min(5, Math.max(1, Math.round(value)))];

export function studentsText(count: number) {
  if (count === 0) return "Niciun student aici acum";
  if (count === 1) return "1 student aici acum";
  return `${count} ${count < 20 ? "studenți" : "de studenți"} aici acum`;
}

// doar adrese http(s) devin linkuri (nu javascript: si altele)
export function safeWebsite(url: string): { href: string; label: string } | null {
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return { href: u.href, label: u.hostname.replace(/^www\./, "") };
  } catch {
    return null;
  }
}
