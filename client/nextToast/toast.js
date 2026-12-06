import { toast } from 'react-toastify'

const options = { position: 'top-center', autoClose: 3000, theme: 'dark' }

export const error = (message) => {
    toast.error(typeof message === 'string' ? message : message?.error || 'Something went wrong', options)
}

export const successAlert = (message) => {
    toast.success(typeof message === 'string' ? message : message?.successMessage, options)
}
