"use client";

import { useEffect, useState } from "react";

export type ApiState<T> = { data: T | null; loading: boolean; nodb: boolean; error: string | null };

/** API를 불러와요. DB가 연결되지 않았으면 nodb=true가 되고, 화면은 시안용 가짜 데이터를 보여줘요. */
export function useApi<T>(url: string | null): ApiState<T> {
  const [state, setState] = useState<ApiState<T> & { url: string | null }>({ url: null, data: null, loading: !!url, nodb: false, error: null });
  useEffect(() => {
    if (!url) return;
    const ac = new AbortController();
    fetch(url, { signal: ac.signal })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (r.ok && body?.nodb) setState({ url, data: null, loading: false, nodb: true, error: null });
        else if (!r.ok) setState((s) => ({ ...s, url, loading: false, error: body.error ?? "데이터를 불러오지 못했어요" }));
        else setState({ url, data: body as T, loading: false, nodb: false, error: null });
      })
      .catch((e) => { if (e.name !== "AbortError") setState((s) => ({ ...s, url, loading: false, error: "네트워크 오류가 났어요" })); });
    return () => ac.abort();
  }, [url]);
  // url이 바뀐 직후에는 이전 데이터를 유지한 채 loading만 켜요
  return { data: state.data, nodb: state.nodb, error: state.url === url ? state.error : null, loading: !!url && state.url !== url };
}
