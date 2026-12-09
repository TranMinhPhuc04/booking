import axios, { AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import commonSettings from './settings'
import { type TenantResult, tenantResultDefault } from '@/constants/tenant'

function getRuntimeTenant(): TenantResult | null {
  return commonSettings.getStorage<TenantResult>('tenant') || null
}

function applyTenantToRequest(
  request: InternalAxiosRequestConfig,
  target: 'user' | 'admin'
): InternalAxiosRequestConfig {
  const runtimeTenant = getRuntimeTenant()
  const baseURL =
    target === 'admin'
      ? runtimeTenant?.endpoind_admin || tenantResultDefault.endpoind_admin
      : runtimeTenant?.endpoind_user || tenantResultDefault.endpoind_user

  // Cập nhật baseURL động theo tenant hiện tại
  request.baseURL = baseURL

  if (!request.headers) request.headers = new AxiosHeaders()

  if (target === 'admin') {
    const tenantId = runtimeTenant?.id || tenantResultDefault.id
    const clientApp = runtimeTenant?.website || tenantResultDefault.website
    request.headers.set('X-Tenant-ID', tenantId)
    request.headers.set('Client-App', clientApp)
  } else {
    const subdomain = getSubdomain()
    request.headers.set('Accept', 'application/json')
    const token = commonSettings.getStorage<string>('access_token')
    if (token) request.headers.set('Authorization', `Bearer ${token}`)
    // request.headers.set('X-Frontend-SubDomain', subdomain)
    request.headers.set('X-Frontend-SubDomain', 'demo')
  }

  return request
}

// Tạo instance với baseURL mặc định; sẽ cập nhật động per-request theo tenant lưu trong storage
const httpClient = axios.create({
  baseURL: tenantResultDefault.endpoind_user,
  timeout: 30000
})

const httpClientAdmin = axios.create({
  baseURL: tenantResultDefault.endpoind_admin,
  timeout: 30000
})

httpClientAdmin.interceptors.request.use((request: InternalAxiosRequestConfig) =>
  applyTenantToRequest(request, 'admin')
)

function getSubdomain() {
  const host = window.location.hostname === 'localhost' ? tenantResultDefault.domain : window.location.hostname
  const parts = host.split('.')
  return parts.length > 2 ? parts[0] : null
}

httpClient.interceptors.request.use((request: InternalAxiosRequestConfig) => applyTenantToRequest(request, 'user'))

httpClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response) {
      const status = error.response.status

      if (status === 400 || status === 404) {
        console.error('Client error:', error.response.data)
      }

      if (status === 401 || status === 403) {
        console.warn('Unauthorized access - redirecting to login')
      }
    } else {
      console.error('Unexpected error:', error)
    }

    return Promise.reject(error)
  }
)

export { httpClient, httpClientAdmin }
