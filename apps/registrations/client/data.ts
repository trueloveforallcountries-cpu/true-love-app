// True Love For All Countries Registrations data: each hook reads or changes one table of the project database.
import { useQuery, useQueryClient } from "@tanstack/react-query";

export const TODAY = new Date().toISOString().slice(0, 10);

export interface Registration {
  id: string;
  timestamp: string;
  fullName: string;
  whatsapp: string;
  gender: string;
  date: string;
  email: string;
  country: string;
  regionCity: string;
  occupation: string;
  maritalStatus: string;
  whyJoin: string;
  emergencyContact: string;
  declaration: string;
}

function useRecords<T>(table: string): T[] {
	const { data } = useQuery({ queryKey: [table], queryFn: () => fetch(`/app-api/${table}`).then((r) => r.json()) });
	return (data as T[] | undefined) ?? [];
}

/** A page size as the list route takes it (50 when unset, at most 500), so page n starts where page n - 1 ended. */
function routePageSize(size: number): number {
	return Math.min(Math.max(Math.floor(Number(size)) || 50, 1), 500);
}

async function readRoute<T>(url: string): Promise<T> {
	const r = await fetch(url);
	if (!r.ok) throw new Error(`GET ${url} failed: ${r.status}`);
	return r.json();
}

function useRecordPage<T>(table: string, page: number, size: number): { rows: T[]; total: number } {
	const n = routePageSize(size);
	const at = Math.max(Math.floor(Number(page)) || 0, 0);
	const { data } = useQuery({ queryKey: [table, "page", at, n], queryFn: () => readRoute<{ rows: T[]; total: number }>(`/app-api/${table}?limit=${n}&offset=${at * n}`), placeholderData: (previous) => previous });
	return data ?? { rows: [], total: 0 };
}

function useRecordSearch<T>(table: string, q: string, limit: number): T[] {
	const { data } = useQuery({ queryKey: [table, "search", q, limit], queryFn: () => readRoute<{ rows: T[] }>(`/app-api/${table}?limit=${limit}&q=${encodeURIComponent(q)}`), placeholderData: (previous) => previous });
	return data?.rows ?? [];
}

function useRecordsBy<T>(table: string, column: string, value: string | number | null | undefined): T[] {
	const key = value == null ? "" : String(value).trim();
	const { data } = useQuery({ queryKey: [table, "by", column, key], enabled: key !== "", queryFn: () => readRoute<T[]>(`/app-api/${table}/by/${column}/${encodeURIComponent(key)}`) });
	return key === "" ? [] : (data ?? []);
}

/** A write to one table's routes, then a refresh of that table's reads (the platform refreshes every read on its next change event too). */
function useWrite(table: string): (method: "POST" | "PATCH" | "DELETE", id: string | null, body?: unknown) => Promise<unknown> {
	const client = useQueryClient();
	return async (method, id, body) => {
		const r = await fetch(`/app-api/${table}${id === null ? "" : `/${encodeURIComponent(id)}`}`, {
			method,
			...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
		});
		if (!r.ok) throw new Error(`${method} /app-api/${table} failed: ${r.status}`);
		await client.invalidateQueries({ queryKey: [table] });
		return r.status === 204 ? null : r.json();
	};
}

export function useRegistrations(): Registration[] {
	return useRecords<Registration>("registrations");
}
/** One page of registrations, newest first, and how many rows there are: a long list reads this, not every row. */
export function useRegistrationsPage(page = 0, size = 50): { rows: Registration[]; total: number } {
	return useRecordPage<Registration>("registrations", page, size);
}
/** Up to `limit` rows of registrations whose text holds `q`, newest first; an empty `q` gives the newest. */
export function useRegistrationsSearch(q: string, limit = 50): Registration[] {
	return useRecordSearch<Registration>("registrations", q, limit);
}
/** The registrations rows whose email is `value`, read by its index; none while `value` is empty. */
export function useRegistrationsByEmail(value: string | number | null | undefined): Registration[] {
	return useRecordsBy<Registration>("registrations", "email", value);
}
/** The signed-in person's own registration, matched server-side to the authenticated account email. */
export function useMyProfile(): Registration | null {
	const { data } = useQuery({ queryKey: ["my-profile"], queryFn: () => readRoute<Registration | null>("/app-api/my-profile"), retry: false });
	return data ?? null;
}
export function useCreateRegistration(): (input: Omit<Registration, "id">) => Promise<Registration> {
	const write = useWrite("registrations");
	return (input) => write("POST", null, input) as Promise<Registration>;
}
export function useUpdateRegistration(): (id: string, changes: Partial<Registration>) => Promise<void> {
	const write = useWrite("registrations");
	return async (id, changes) => {
		await write("PATCH", id, changes);
	};
}
export function useDeleteRegistration(): (id: string) => Promise<void> {
	const write = useWrite("registrations");
	return async (id) => {
		await write("DELETE", id);
	};
}
