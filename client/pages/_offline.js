import PublicLayout from '../components/PublicLayout'

export default function Offline() {
  return (
    <PublicLayout title="Offline">
      <div className="card mx-auto max-w-md text-center">
        <h1 className="text-xl font-semibold">You are offline</h1>
        <p className="mt-2 text-muted">WeatherWise needs a connection to show your latest readings. They will appear as soon as you are back online.</p>
      </div>
    </PublicLayout>
  )
}
