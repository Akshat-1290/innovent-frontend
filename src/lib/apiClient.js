const BASE_URL = import.meta.env.VITE_BACKEND_URL
const AUTH_STORAGE_KEY = 'innovent_auth'

let unauthorizedHandler = null
let suspendedHandler = null

const getStoredToken = () => {
  try {
    const localRaw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (localRaw) {
      return JSON.parse(localRaw)?.token || null
    }

    const sessionRaw = sessionStorage.getItem(AUTH_STORAGE_KEY)
    if (sessionRaw) {
      return JSON.parse(sessionRaw)?.token || null
    }
  } catch {
    return null
  }

  return null
}

export const setApiUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler
}

export const setApiSuspendedHandler = (handler) => {
  suspendedHandler = handler
}

const buildUrl = (path) => {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  return `${BASE_URL}${path}`
}

async function request(path, { method = 'GET', body, headers = {}, auth = false, parseAs = 'json', credentials = 'include' } = {}) {
  const finalHeaders = { ...headers }
  const token = auth ? getStoredToken() : null
  const isFormDataBody = typeof FormData !== 'undefined' && body instanceof FormData

  if (body !== undefined && !isFormDataBody && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json'
  }

  if (auth && token) {
    finalHeaders['x-auth-token'] = token
  }

  const response = await fetch(buildUrl(path), {
    method,
    headers: finalHeaders,
    credentials,
    body:
      body !== undefined
        ? isFormDataBody
          ? body
          : JSON.stringify(body)
        : undefined,
  })

  let data = null
  try {
    if (parseAs === 'blob') {
      data = await response.blob()
    } else if (parseAs === 'text') {
      data = await response.text()
    } else {
      data = await response.json()
    }
  } catch {
    data = null
  }

  if (response.status === 401 && auth && typeof unauthorizedHandler === 'function') {
    unauthorizedHandler()
  }
  if (
    response.status === 403 &&
    auth &&
    data &&
    data.code === 'SUSPENDED_ACCOUNT' &&
    typeof suspendedHandler === 'function'
  ) {
    suspendedHandler(data)
  }

  return { response, data }
}

export const apiClient = {
  request,
  get: (path, options = {}) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options = {}) => request(path, { ...options, method: 'PATCH', body }),
  del: (path, options = {}) => request(path, { ...options, method: 'DELETE' }),
}
