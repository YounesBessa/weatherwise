import Head from 'next/head'
import 'react-toastify/dist/ReactToastify.css'
import { ToastContainer } from '../nextToast/tostify'
import Header from './Header'

export default function PublicLayout({ title, children }) {
  return (
    <>
      <Head>
        <title>{title ? `${title} · WeatherWise` : 'WeatherWise'}</title>
      </Head>
      <div className="min-h-screen">
        <Header />
        <ToastContainer position="top-center" autoClose={3000} theme="dark" />
        <main className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-16">{children}</main>
      </div>
    </>
  )
}
