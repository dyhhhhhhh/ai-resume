import type { ApiErrorResponse, ApiSuccessResponse } from '@ai-resume/shared';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001';

export class ClientApiError extends Error {
  constructor(
    public readonly payload: ApiErrorResponse,
    public readonly status: number,
  ) {
    super(payload.message);
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init.headers ?? {}),
    },
    credentials: 'include',
  });

  const json = (await response.json().catch(() => null)) as ApiSuccessResponse<T> | ApiErrorResponse | null;

  if (!response.ok) {
    throw new ClientApiError(
      (json as ApiErrorResponse) ?? { code: 'UNKNOWN_ERROR', message: '请求失败' },
      response.status,
    );
  }

  return (json as ApiSuccessResponse<T>).data;
}

export function uploadWithProgress<T>(
  path: string,
  formData: FormData,
  onProgress: (progress: number) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', `${API_BASE_URL}${path}`);
    request.withCredentials = true;
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onload = () => {
      const json = request.responseText ? JSON.parse(request.responseText) : null;
      if (request.status >= 200 && request.status < 300) {
        resolve(json.data as T);
      } else {
        reject(new ClientApiError(json ?? { code: 'UNKNOWN_ERROR', message: '上传失败' }, request.status));
      }
    };
    request.onerror = () =>
      reject(new ClientApiError({ code: 'UNKNOWN_ERROR', message: '网络错误，上传失败' }, 0));
    request.send(formData);
  });
}

export function createEventSource(path: string) {
  return new EventSource(`${API_BASE_URL}${path}`, { withCredentials: true });
}
