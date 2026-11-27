import { QueryClient, QueryCache, MutationCache, QueryFunction } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";

interface ApiErrorData {
  error?: string;
  message?: string;
  retryAfter?: number;
  used?: number;
  limit?: number;
  [key: string]: unknown;
}

declare module "@tanstack/react-query" {
  interface Register {
    queryMeta: { suppressError?: boolean };
    mutationMeta: { suppressError?: boolean };
  }
}

export class ApiError extends Error {
  status: number;
  data: ApiErrorData | null;
  retryAfter?: number;

  constructor(status: number, text: string, data?: ApiErrorData | null) {
    super(text);
    this.status = status;
    this.data = data ?? null;
    this.retryAfter = data?.retryAfter;
    this.name = "ApiError";
  }
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    let data: ApiErrorData | null = null;
    try { data = JSON.parse(text) as ApiErrorData; } catch {}
    
    if (res.status === 429) {
      const retryAfter = data?.retryAfter || parseInt(res.headers.get("Retry-After") || "60");
      const friendlyMsg = data?.limit
        ? `You've reached your monthly lookup limit (${data.used}/${data.limit}). Upgrade your plan for more access.`
        : `Too many requests. Please wait ${retryAfter} seconds before trying again.`;
      throw new ApiError(429, friendlyMsg, { ...data, retryAfter });
    }
    // Prefer the human-readable `message` over the machine-readable `error`
    // code. Servers return shapes like { error: "email_gate_required",
    // message: "You've used your 2 free preview runs..." } — surfacing the
    // code as a toast leaks internals and reads like a bug to users.
    throw new ApiError(res.status, data?.message || data?.error || text, data);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

function handleGlobalQueryError(error: unknown, suppressError?: boolean) {
  if (suppressError) return;

  if (error instanceof ApiError) {
    // Statuses the component owns — never globally toast. The component is
    // expected to surface its own UI (redirect, upgrade prompt, paywall,
    // email-capture modal, inline rate-limit chip).
    //   401 → auth redirect
    //   402 → payment / email-gate required (paywall or lead-capture modal)
    //   403 → upgrade prompts
    //   429 → inline rate-limit UI
    if ([401, 402, 403, 429].includes(error.status)) return;

    if (error.status >= 500) {
      toast({
        title: "Something went wrong on our end",
        description: "We're on it. Try again in a moment.",
        variant: "destructive",
      });
    } else if (error.status === 404) {
      // 404s are often expected (resource not found) — suppress global toast
      return;
    } else if (error.status >= 400) {
      toast({
        title: "Request failed",
        description: error.message || "Please check your input and try again.",
        variant: "destructive",
      });
    }
  } else if (error instanceof TypeError && error.message.includes("fetch")) {
    toast({
      title: "Connection error",
      description: "Check your internet connection and try again.",
      variant: "destructive",
    });
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      handleGlobalQueryError(error, query.meta?.suppressError);
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      handleGlobalQueryError(error, mutation.meta?.suppressError);
    },
  }),
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && (error.status === 429 || error.status === 401 || error.status === 403)) return false;
        return failureCount < 2;
      },
      networkMode: "offlineFirst",
    },
    mutations: {
      retry: false,
      networkMode: "always",
    },
  },
});
