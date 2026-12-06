import Link from 'next/link'
import PublicLayout from '../components/PublicLayout'

export default function Terms() {
  return (
    <PublicLayout title="Terms and conditions">
      <article className="card mx-auto max-w-2xl space-y-4 leading-relaxed text-muted">
        <h1 className="text-2xl font-semibold text-lightText">Terms and conditions</h1>
        <p>WeatherWise is a personal, non-commercial project. By creating an account you agree to the following:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Your account stores your name, email address and a hashed password. Your sensors&apos; readings are stored with your home and are only visible to you.</li>
          <li>Raw readings are kept for about a month; daily averages are kept until you ask for your account to be deleted.</li>
          <li>The service is provided as is, without any guarantee of availability or accuracy. Readings come from low-cost sensors and are approximate.</li>
          <li>On the public demo, data is reset every night and accounts may be removed at any time.</li>
          <li>A sign-in cookie is used to keep you signed in. No advertising or tracking cookies are used.</li>
        </ul>
        <p>To have your data removed, contact the author through the project&apos;s GitHub repository.</p>
        <Link href="/register" className="btn btn-ghost">Back to sign up</Link>
      </article>
    </PublicLayout>
  )
}
