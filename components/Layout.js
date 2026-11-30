import { useEffect } from "react"
import Header from "./Header"
import Footer from './Footer'
import { useRouter } from "next/router"
import { decodedToken } from "../action/verifyToken"
import 'react-toastify/dist/ReactToastify.css';
import {ToastContainer} from '../nextToast/tostify'
export default function Layout({ children }) {

  const router = useRouter()

  useEffect(()=>{
    const info = decodedToken();
    if(!info){
      router.push('/login')
    }
  }, [router])

    return (
      <div className="h-screen">
        <div className="w-full top-0"><Header /></div>
        <ToastContainer position="top-center" autoClose={3000} theme="dark" />
        <main >{children}</main>
        <div className="fixed h-[80px] flex items-center bg-bgBlack w-full bottom-0"><Footer /></div>
      </div>
    )
  }