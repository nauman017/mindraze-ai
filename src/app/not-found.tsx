import Link from "next/link";
export default function NotFound() {
  return <section className="center-screen"><div className="panel gate"><h1>Page unavailable</h1><p>Return to the dashboard or browse courses.</p><Link href="/dashboard" className="button primary">Dashboard</Link><Link href="/courses" className="button secondary">Courses</Link></div></section>;
}
