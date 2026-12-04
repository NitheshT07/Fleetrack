export interface ExpenseVoiceCommand {
  kind: "expense";
  vehicleNo: string;
  amount: number;
  category: string;
  detail: string;
  notes: string;
}

export interface RevenueVoiceCommand {
  kind: "revenue";
  vehicleNo: string;
  amount: number;
  tripId: string;
  startLocation: string;
  endLocation: string;
  distance: number;
  notes: string;
}

export interface VehicleVoiceCommand {
  kind: "vehicle";
  vehicleNo: string;
  type: string;
  model: string;
  purchaseDate: string;
  insuranceExpiry: string;
  status: "Active" | "Maintenance" | "Inactive";
}

export type ParsedVoiceCommand = ExpenseVoiceCommand | RevenueVoiceCommand | VehicleVoiceCommand;

const vehicleTypes = ["Truck", "Van", "Container", "Pickup"];

const cleanValue = (value: string) => value.trim().replace(/^[\s,:-]+|[\s,;.!?]+$/g, "");

const getLabeledValue = (text: string, start: RegExp, stops: RegExp[]) => {
  const match = start.exec(text);
  if (!match || match.index === undefined) return "";

  const rest = text.slice(match.index + match[0].length);
  const stopPositions = stops
    .map((stop) => stop.exec(rest)?.index)
    .filter((index): index is number => index !== undefined);
  const end = stopPositions.length ? Math.min(...stopPositions) : rest.length;
  return cleanValue(rest.slice(0, end));
};

const parseVoiceDate = (value: string) => {
  const cleaned = cleanValue(value.replace(/\b(?:on|the)\b/gi, " "));
  const iso = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dayFirst = cleaned.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);
  let year: number;
  let month: number;
  let day: number;

  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else if (dayFirst) {
    day = Number(dayFirst[1]);
    month = Number(dayFirst[2]);
    year = Number(dayFirst[3]);
  } else {
    const parsed = new Date(cleaned);
    if (Number.isNaN(parsed.getTime())) return "";
    year = parsed.getFullYear();
    month = parsed.getMonth() + 1;
    day = parsed.getDate();
  }

  const verified = new Date(year, month - 1, day);
  if (verified.getFullYear() !== year || verified.getMonth() !== month - 1 || verified.getDate() !== day) return "";
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

const parseExpenseCommand = (value: string): ExpenseVoiceCommand | null => {
  const match = value.match(/^(?:please\s+)?(?:add|record|log|enter)\s+(?:an?\s+)?(?:expense\s+)?(?:₹|rs\.?\s*|rupees?\s*)?([\d,]+(?:\.\d{1,2})?)\s+(?:as|for)\s+(.+?)\s+(?:for|to)\s+vehicle(?:\s+(?:number|no\.?))?\s+([a-z0-9][a-z0-9 -]*?)\s*[.!?]*$/i);
  if (!match) return null;

  const amount = Number(match[1].replace(/,/g, ""));
  const detail = cleanValue(match[2]);
  const spokenCategory = detail.toLowerCase();
  if (!Number.isFinite(amount) || amount <= 0 || !detail) return null;

  let category = "Others";
  if (/\b(diesel|petrol|gasoline|fuel)\b/.test(spokenCategory)) category = "Fuel";
  else if (/\b(spare\s+parts?|parts?)\b/.test(spokenCategory)) category = "Spare Parts";
  else if (/\b(employee\s+salary|salary|wages|payroll)\b/.test(spokenCategory)) category = "Employee Salary";
  else if (/\b(maintenance|service|repair)\b/.test(spokenCategory)) category = "Maintenance";
  else if (/\binsurance\b/.test(spokenCategory)) category = "Insurance";

  return {
    kind: "expense",
    amount,
    category,
    detail,
    notes: category === "Fuel" && spokenCategory !== "fuel"
      ? `Fuel type: ${detail}`
      : category === "Others" ? `Voice category: ${detail}` : "",
    vehicleNo: cleanValue(match[3]),
  };
};

const parseRevenueCommand = (value: string): RevenueVoiceCommand | null => {
  const match = value.match(/^(?:please\s+)?(?:add|record|log|enter)\s+revenue\s+(?:of\s+)?(?:₹|rs\.?\s*|rupees?\s*)?([\d,]+(?:\.\d{1,2})?)\s+for\s+trip\s+([a-z0-9-]+)\s+(?:for|with|on)\s+vehicle(?:\s+(?:number|no\.?))?\s+([a-z0-9][a-z0-9 -]*?)\s+from\s+(.+?)\s+to\s+(.+?)\s+distance\s+([\d,]+(?:\.\d+)?)\s*(?:km)?[.!?]*$/i);
  if (!match) return null;

  const amount = Number(match[1].replace(/,/g, ""));
  const distance = Number(match[6].replace(/,/g, ""));
  const startLocation = cleanValue(match[4]);
  const endLocation = cleanValue(match[5]);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(distance) || distance <= 0 || !startLocation || !endLocation) return null;

  return {
    kind: "revenue",
    amount,
    tripId: cleanValue(match[2]),
    vehicleNo: cleanValue(match[3]),
    startLocation,
    endLocation,
    distance,
    notes: "",
  };
};

const parseVehicleCommand = (value: string): VehicleVoiceCommand | null => {
  const vehicleNo = getLabeledValue(value, /\bvehicle\s+(?:number|no\.?)\s+/i, [
    /\b(?:vehicle\s+)?type\b/i,
    /\bmodel\b/i,
    /\b(?:purchase\s+date|purchased\s+on)\b/i,
    /\b(?:insurance\s+(?:expiry|expires|valid\s+until))\b/i,
    /\bstatus\b/i,
  ]);
  const spokenType = getLabeledValue(value, /\b(?:vehicle\s+)?type\s+/i, [
    /\bmodel\b/i,
    /\b(?:purchase\s+date|purchased\s+on)\b/i,
    /\b(?:insurance\s+(?:expiry|expires|valid\s+until))\b/i,
    /\bstatus\b/i,
  ]);
  const type = vehicleTypes.find((candidate) => candidate.toLowerCase() === spokenType.toLowerCase());
  const model = getLabeledValue(value, /\bmodel\s+/i, [
    /\b(?:purchase\s+date|purchased\s+on)\b/i,
    /\b(?:insurance\s+(?:expiry|expires|valid\s+until))\b/i,
    /\bstatus\b/i,
  ]);
  const purchaseDate = parseVoiceDate(getLabeledValue(value, /\b(?:purchase\s+date|purchased\s+on)\s+/i, [
    /\b(?:insurance\s+(?:expiry|expires|valid\s+until))\b/i,
    /\bstatus\b/i,
  ]));
  const insuranceExpiry = parseVoiceDate(getLabeledValue(value, /\b(?:insurance\s+(?:expiry|expires|valid\s+until))\s+/i, [
    /\bstatus\b/i,
  ]));
  const spokenStatus = getLabeledValue(value, /\bstatus\s+/i, []).toLowerCase();
  const status = spokenStatus.includes("maintenance") ? "Maintenance"
    : spokenStatus.includes("inactive") ? "Inactive" : "Active";

  if (!vehicleNo || !type || !model || !purchaseDate || !insuranceExpiry) return null;
  return { kind: "vehicle", vehicleNo, type, model, purchaseDate, insuranceExpiry, status };
};

export const isVoiceCreationCommand = (value: string) => /^(?:please\s+)?(?:add|record|log|enter|register|create)\b/i.test(value.trim());

export const parseVoiceCommand = (transcript: string): ParsedVoiceCommand | null => {
  const value = transcript.trim();
  if (/^(?:please\s+)?(?:add|register|create)\s+(?:a\s+)?vehicle\b/i.test(value)) return parseVehicleCommand(value);
  if (/^(?:please\s+)?(?:add|record|log|enter)\s+revenue\b/i.test(value)) return parseRevenueCommand(value);
  if (isVoiceCreationCommand(value)) return parseExpenseCommand(value);
  return null;
};