import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Toaster } from '@/components/ui/sonner'
import { ApiError, setUnauthorizedHandler } from '@/lib/api'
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

// The API rejected the stored session (expired, revoked or account disabled):
// sign out locally, drop cached data, and send the user to the login page (BUG-04).
setUnauthorizedHandler(() => {
  if (!useAuth.getState().isAuthenticated) return
  useAuth.getState().logout()
  queryClient.clear()
  toast.error('Your session has ended. Please log in again.')
  router.navigate('/login', { state: { from: window.location.pathname } })
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors />
    </QueryClientProvider>
  )
}
