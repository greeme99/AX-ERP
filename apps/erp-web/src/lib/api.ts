// AX-ERP Rust API(:4020) 공통 클라이언트
import { getStoredToken, refreshAccessToken, setStoredToken } from "./sso";

export const API_BASE =
  process.env.NEXT_PUBLIC_ERP_API_URL ?? "http://127.0.0.1:4020";

export async function erpFetch<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string,
): Promise<T> {
  const token = tokenOverride ?? getStoredToken();
  const makeReq = (tok: string) => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> | undefined),
    };
    if (tok) headers.Authorization = `Bearer ${tok}`;
    return fetch(`${API_BASE}${path}`, { ...options, headers });
  };

  let res = await makeReq(token);
  if (res.status === 401 && token) {
    const renewed = await refreshAccessToken();
    if (renewed) {
      res = await makeReq(renewed);
    } else {
      setStoredToken("");
      throw new Error("세션이 만료되었습니다. 우측 상단 'SSO 로그인'을 다시 클릭해 주세요.");
    }
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} (${path}): ${body.slice(0, 120)}`);
  }
  return (await res.json()) as T;
}
