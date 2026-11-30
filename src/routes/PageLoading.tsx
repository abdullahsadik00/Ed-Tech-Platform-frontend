import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';

/** Shown while a lazily loaded page downloads. */
export function PageLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted-foreground" role="status">
      Loading…
    </div>
  );
}

/** Root route element: one Suspense boundary for every lazily loaded page. */
export function RootLayout() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Outlet />
    </Suspense>
  );
}
