// src/pipeline/loadInputs.ts
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { config } from "../config.js";

export interface StructuredEvent {
  id: string;
  timestamp: string;
  type: string;
  room: string | null;
  guest: string | null;
  description: string;
  status: "resolved" | "unresolved" | "pending";
}

export interface FreeTextNight {
  file: string;           // "night-logs.md"
  nightLabel: string;     // morning date YYYY-MM-DD
  body: string;           // verbatim section text
}

export interface LoadedInputs {
  hotelId: string;
  hotelName: string;
  timezone: string;
  structured: StructuredEvent[];
  freeText: FreeTextNight[];
}

export async function loadInputs(hotelId: string): Promise<LoadedInputs> {
  if (hotelId !== "lumen-sg") {
    throw Object.assign(new Error(`unknown hotel: ${hotelId}`), { statusCode: 404 });
  }
  const dir = config.DATA_DIR;
  const eventsRaw = await readFile(join(dir, "events.json"), "utf8");
  const events = JSON.parse(eventsRaw);
  const proseRaw = await readFile(join(dir, "night-logs.md"), "utf8");

  return {
    hotelId,
    hotelName: events.hotel.name,
    timezone: events.hotel.timezone,
    structured: events.events,
    freeText: splitProseByNight(proseRaw),
  };
}

// Splits the markdown by `## Night of ...` headings. Returns one entry per
// night, labelled with the morning date (YYYY-MM-DD) parsed from the heading.
export function splitProseByNight(md: string): FreeTextNight[] {
  const sections = md.split(/^## /m).slice(1);
  return sections.map((s) => {
    const [heading, ...rest] = s.split("\n");
    const body = rest.join("\n").trim();
    const morningDate = parseMorningDateFromHeading(heading);
    return { file: "night-logs.md", nightLabel: morningDate, body };
  });
}

// "Night of Wed 27 May → morning Thu 28 May ..." → "2026-05-28"
function parseMorningDateFromHeading(heading: string): string {
  const m = heading.match(/morning\s+\w+\s+(\d{1,2})\s+(\w+)/i);
  if (!m) throw new Error(`cannot parse morning date from heading: ${heading}`);
  const day = m[1].padStart(2, "0");
  const months: Record<string, string> = {
    jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
    jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
  };
  const mm = months[m[2].slice(0, 3).toLowerCase()];
  if (!mm) throw new Error(`unknown month: ${m[2]}`);
  return `2026-${mm}-${day}`;
}
