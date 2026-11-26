import { Suspense } from 'react';
import { AuthForm } from '@/components/auth-form';
export default function Page() {
  return <Suspense fallback={<p className="center-screen">Loading account form…</p>}><AuthForm mode="register" /></Suspense>;
}
