import "server-only";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function isApiDatabaseConfigured() {
  return Boolean(supabaseUrl && serviceRoleKey);
}

function config() {
  if (!supabaseUrl || !serviceRoleKey) throw new Error("OrPath API database is not configured.");
  return { url: supabaseUrl.replace(/\/$/, ""), key: serviceRoleKey };
}

export async function supabaseAdmin<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { url, key } = config();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Database request failed (${response.status}): ${detail.slice(0, 240)}`);
  }
  const payload = await response.text();
  if (!payload) return undefined as T;
  return JSON.parse(payload) as T;
}

export function isOrPathSuperAdmin(user: { id: string; email?: string; email_confirmed_at?: string | null } | null | undefined) {
  if (!user) return false;
  const ids = (process.env.ORPATH_SUPER_ADMIN_USER_IDS || "").split(",").map(value => value.trim()).filter(Boolean);
  const emails = (process.env.ORPATH_SUPER_ADMIN_EMAILS || "favourekop75@gmail.com").split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
  const verifiedFounderEmail = Boolean(user.email && user.email_confirmed_at && emails.includes(user.email.trim().toLowerCase()));
  return ids.includes(user.id) || verifiedFounderEmail;
}

export async function getAuthenticatedUser(accessToken: string) {
  const { url, key } = config();
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) return null;
  return response.json() as Promise<{ id: string; email?: string; email_confirmed_at?: string | null }>;
}
