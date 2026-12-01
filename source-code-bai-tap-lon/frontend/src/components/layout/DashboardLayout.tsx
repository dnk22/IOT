import type { PropsWithChildren } from 'react';
export function DashboardLayout({ children }: PropsWithChildren) {
  return <main className="min-w-0 space-y-4">{children}</main>;
}
