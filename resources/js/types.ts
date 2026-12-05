export type Field = {
    type: string;
    required: boolean;
    options?: string[];
    resource?: string;
};
export type Module = {
    group: string;
    table: string;
    fields: Record<string, Field>;
};
export type Row = {
    id: number;
    [key: string]: string | number | boolean | null;
};
export type Shared = {
    auth: {
        user: {
            id: number;
            name: string;
            email: string;
            timezone?: string;
            date_format?: string;
            time_format?: string;
        };
    };
    modules: Record<string, Module>;
    flash: { success?: string };
    [key: string]: unknown;
};
export const label = (s: string) =>
    s
        .replace(/_id$/, "")
        .replace(/_minor$/, " (KES)")
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
export const money = (n: number) =>
    new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
    }).format(n / 100);
export const asInstant = (s: string) =>
    /Z$|[+-]\d{2}:?\d{2}$/.test(s) ? s : s.replace(" ", "T") + "Z";
export const localDate = (s: string) => {
    const prefs = JSON.parse(
        localStorage.getItem("displayPreferences") || "{}",
    );
    return new Date(asInstant(s)).toLocaleString("en-KE", {
        timeZone: prefs.timezone || "Africa/Nairobi",
        dateStyle: prefs.date_format || "medium",
        timeStyle: "short",
        hour12: prefs.time_format === "12",
    });
};

export function toMinor(s: string): number {
    if (!/^\d+(\.\d{1,2})?$/.test(s))
        throw new Error("Use an amount with up to two decimal places.");
    const [whole, fraction = ""] = s.split(".");
    const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    if (!Number.isSafeInteger(amount)) throw new Error("Amount is too large.");
    return amount;
}
