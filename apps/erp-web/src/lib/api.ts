// AX-ERP Rust API(:4020) 공통 클라이언트
import { getStoredToken } from "./sso";

export const API_BASE =
  process.env.NEXT_PUBLIC_ERP_API_URL ?? "http://127.0.0.1:4020";

export async function erpFetch<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string,
): Promise<T> {
  const token = tokenOverride ?? getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} (${path}): ${body.slice(0, 120)}`);
  }
  return (await res.json()) as T;
}
