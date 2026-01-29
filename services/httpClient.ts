import { csrfService } from './csrfService';

export interface HttpOptions extends RequestInit {
  headers?: Record<string, string>;
}

export const csrfFetch = async (input: RequestInfo | URL, options: HttpOptions = {}) => {
  const csrfHeader = csrfService.getHeader();
  const headers = { ...(options.headers || {}), ...csrfHeader };

  const response = await fetch(input, {
    credentials: 'include',
    ...options,
    headers
  });

  return response;
};
