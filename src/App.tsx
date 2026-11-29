import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Toaster } from '@/components/ui/sonner'
import { ApiError, setOrgLostHandler, setUnauthorizedHandler } from '@/lib/api'
import { useOrg } from '@/hooks/use-org'
import { effectiveRole } from '@/lib/effective-role'
import { homeFor } from '@/lib/redirect'
import { useAuth } from '@/hooks/use-auth'
import { routes } from './routes'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 4xx responses (401, 403, 404, 400…) won't succeed on retry.
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status < 500) && failureCount < 2,
    },
  },
})
const router = createBrowserRouter(routes)

// The session couldn't be renewed (expired, revoked or account disabled): sign out
// locally, drop cached data, and send the user to the login page.
setUnauthorizedHandler(() => {
  if (useAuth.getState().status !== 'authenticated') return
  useAuth.getState().clear()
  queryClient.clear()
  toast.error('Your session has ended. Please log in again.')
  router.navigate('/login', { state: { from: window.location.pathname } })
})

// The API no longer recognises the active organisation (membership revoked or org
// removed): go back to the marketplace with a clean cache.
setOrgLostHandler(() => {
  useOrg.getState().reset()
  queryClient.clear()
  toast.error('You no longer have access to that organization.')
  router.navigate(homeFor(effectiveRole(useAuth.getState().user?.role, null)), { replace: true })
})

// Confirm the cookie session with the server once on load.
useAuth.getState().hydrate()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      {/* Bottom-right, so toasts don't cover the account menu in the header. */}
      <Toaster position="bottom-right" richColors />
    </QueryClientProvider>
  )
}
