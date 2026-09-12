export const API_URL = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_URL || 'http://localhost:8000';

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

export const agentApi = {
  query: (query: string, jurisdiction: string = "india") => fetchAPI('/api/v1/agent/query', {
    method: 'POST',
    body: JSON.stringify({ query, jurisdiction })
  }),
};

export const chatApi = {
  getSessions: (productId: number) => fetchAPI(`/api/v1/chat/sessions/${productId}`, { method: 'GET' }),
  createSession: (productId: number, title: string) => fetchAPI(`/api/v1/chat/sessions/${productId}`, {
    method: 'POST',
    body: JSON.stringify({ title })
  }),
  updateSession: (sessionId: number, title: string) => fetchAPI(`/api/v1/chat/sessions/${sessionId}`, {
    method: 'PATCH',
    body: JSON.stringify({ title })
  }),
  deleteSession: (sessionId: number) => fetchAPI(`/api/v1/chat/sessions/${sessionId}`, {
    method: 'DELETE'
  }),
  getMessages: (sessionId: number) => fetchAPI(`/api/v1/chat/sessions/${sessionId}/messages`, { method: 'GET' }),
  sendMessage: (sessionId: number, text: string) => fetchAPI(`/api/v1/chat/sessions/${sessionId}/message`, {
    method: 'POST',
    body: JSON.stringify({ text })
  })
}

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
  getStatus: (provider: string) => fetchAPI(`/api/v1/connectors/${provider}/status`, { method: 'GET' }),
  disconnect: (provider: string) => fetchAPI(`/api/v1/connectors/${provider}/disconnect`, { method: 'POST' }),
  getConnectUrl: (provider: string, returnUrl?: string) => {
    let url = `/api/v1/connectors/${provider}/connect`;
    if (returnUrl) {
      url += `?return_url=${encodeURIComponent(returnUrl)}`;
    }
    return fetchAPI(url, { method: 'GET' });
  },
};
