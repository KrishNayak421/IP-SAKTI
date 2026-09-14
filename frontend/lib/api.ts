export const API_URL = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_url || '/api';

export async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const url = `${API_URL}${endpoint}`;

  const defaultOptions: RequestInit = {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  };

  const response = await fetch(url, { ...defaultOptions, ...options });

  if (!response.ok) {
    let errorMessage = 'An error occurred';
    try {
      const errorData = await response.json();
      errorMessage = errorData.detail || errorData.message || errorMessage;
    } catch (e) {
      // Ignore JSON parse error if response is not JSON
    }
    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export const productApi = {
  create: (data: any) => fetchAPI('/products', { method: 'POST', body: JSON.stringify(data) }),
  getAll: () => fetchAPI('/products', { method: 'GET' }),
  get: (id: number) => fetchAPI(`/products/${id}`, { method: 'GET' }),
  update: (id: number, data: any) => fetchAPI(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: number) => fetchAPI(`/products/${id}`, { method: 'DELETE' }),

  analyze: (id: number) => fetchAPI(`/products/${id}/analyze`, { method: 'POST' }),
  getAnalyses: (id: number) => fetchAPI(`/products/${id}/analyses`, { method: 'GET' }),
  getAnalysis: (analysisId: number) => fetchAPI(`/products/analyses/${analysisId}`, { method: 'GET' }),

  getIPStrategy: (id: number) => fetchAPI(`/products/${id}/ip-strategy`, { method: 'GET' }),
  generateIPStrategy: (id: number, force: boolean = false) => fetchAPI(`/products/${id}/ip-strategy?force=${force}`, { method: 'POST' }),
};

export const regulatoryApi = {
  query: (productId: number, question: string, language: string = "en") => fetchAPI('/regulatory/query', {
    method: 'POST',
    body: JSON.stringify({ product_id: productId, question, language })
  }),
  generateRoadmap: (productId: number) => fetchAPI('/regulatory/roadmap', {
    method: 'POST',
    body: JSON.stringify({ product_id: productId })
  }),
  getRoadmaps: (productId: number) => fetchAPI(`/regulatory/roadmap/${productId}`, {
    method: 'GET'
  }),
};

export interface StreamCallbacks {
  onStatus?: (message: string) => void;
  onToken?: (token: string) => void;
  onMeta?: (meta: {
    citations?: any[];
    confidence?: any;
    agents_used?: string[];
    quick_actions?: any[];
  }) => void;
  onUserMessage?: (userMsg: { id: number; created_at?: string }) => void;
  onDone?: (data: any) => void;
  onError?: (error: Error) => void;
}

export async function streamSSE(
  endpoint: string,
  body: any,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
) {
  const url = `${API_URL}${endpoint}`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok) {
      let errorMessage = 'An error occurred while connecting to the stream.';
      try {
        const errorData = await response.json();
        errorMessage = errorData.detail || errorData.message || errorMessage;
      } catch (e) {
        // Ignore JSON parse error
      }
      throw new Error(errorMessage);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('ReadableStream not supported by browser');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n\n');
      buffer = parts.pop() || '';

      for (const part of parts) {
        const lines = part.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const rawJson = line.slice(6).trim();
            if (!rawJson) continue;
            try {
              const event = JSON.parse(rawJson);
              switch (event.type) {
                case 'status':
                  callbacks.onStatus?.(event.message || '');
                  break;
                case 'token':
                  callbacks.onToken?.(event.content || '');
                  break;
                case 'meta':
                  callbacks.onMeta?.(event);
                  break;
                case 'user_message':
                  callbacks.onUserMessage?.(event);
                  break;
                case 'done':
                  callbacks.onDone?.(event);
                  break;
                case 'error':
                  callbacks.onError?.(new Error(event.message || 'Stream error occurred'));
                  break;
              }
            } catch (err) {
              console.error('[SSE] Failed to parse JSON event:', rawJson, err);
            }
          }
        }
      }
    }
  } catch (err: any) {
    if (err.name === 'AbortError') {
      console.log('[SSE] Stream aborted by user');
      return;
    }
    callbacks.onError?.(err);
    throw err;
  }
}

export interface ChatConnector {
  type: string;
  label: string;
  icon?: string;
  enabled?: boolean;
}

export const agentApi = {
  query: (query: string, jurisdiction: string = "india") => fetchAPI('/v1/agent/query', {
    method: 'POST',
    body: JSON.stringify({ query, jurisdiction })
  }),
  queryStream: (
    query: string,
    callbacks: StreamCallbacks,
    jurisdiction: string = "india",
    signal?: AbortSignal,
    connectors?: ChatConnector[]
  ) => {
    const body: Record<string, unknown> = { query, jurisdiction };
    if (connectors && connectors.length > 0) {
      body.connectors = connectors.map((c) => ({
        type: c.type,
        enabled: c.enabled !== false,
      }));
    }
    return streamSSE('/api/v1/agent/query/stream', body, callbacks, signal);
    queryStream: (query: string, callbacks: StreamCallbacks, jurisdiction: string = "india", signal?: AbortSignal) => {
      return streamSSE('/v1/agent/query/stream', { query, jurisdiction }, callbacks, signal);
    }
  }
};


export const chatApi = {
  getSessions: (productId: number) => fetchAPI(`/v1/chat/sessions/${productId}`, { method: 'GET' }),
  createSession: (productId: number, title: string) => fetchAPI(`/v1/chat/sessions/${productId}`, {
    method: 'POST',
    body: JSON.stringify({ title })
  }),
  updateSession: (sessionId: number, title: string) => fetchAPI(`/v1/chat/sessions/${sessionId}`, {
    method: 'PATCH',
    body: JSON.stringify({ title })
  }),
  deleteSession: (sessionId: number) => fetchAPI(`/v1/chat/sessions/${sessionId}`, {
    method: 'DELETE'
  }),
  getMessages: (sessionId: number) => fetchAPI(`/v1/chat/sessions/${sessionId}/messages`, { method: 'GET' }),
  sendMessage: (sessionId: number, text: string) => fetchAPI(`/v1/chat/sessions/${sessionId}/message`, {
    method: 'POST',
    body: JSON.stringify({ text })
  }),
  sendMessageStream: (
    sessionId: number,
    text: string,
    callbacks: StreamCallbacks,
    signal?: AbortSignal,
    connectors?: ChatConnector[]
  ) => {
    const body: Record<string, unknown> = { text };
    if (connectors && connectors.length > 0) {
      body.connectors = connectors.map((c) => ({
        type: c.type,
        enabled: c.enabled !== false,
      }));
    }
    return streamSSE(`/api/v1/chat/sessions/${sessionId}/message/stream`, body, callbacks, signal);
  }
};

export const voiceApi = {
  transcribe: async (audioBlob: Blob, language: string = "hi") => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'audio.webm');
    formData.append('language', language);

    const url = `${API_URL}/voice/transcribe`;
    const response = await fetch(url, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Failed to transcribe audio');
    }

    return response.json();
  }
};

export const connectorsApi = {
  getStatus: (provider: string) => fetchAPI(`/v1/connectors/${provider}/status`, { method: 'GET' }),
  disconnect: (provider: string) => fetchAPI(`/v1/connectors/${provider}/disconnect`, { method: 'POST' }),
  getConnectUrl: (provider: string, returnUrl?: string) => {
    let url = `/v1/connectors/${provider}/connect`;
    if (returnUrl) {
      url += `?return_url=${encodeURIComponent(returnUrl)}`;
    }
    return fetchAPI(url, { method: 'GET' });
  },
};
