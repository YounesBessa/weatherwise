import { AiOutlineHome, AiOutlineSetting, AiOutlineHistory } from 'react-icons/ai'

// Navigation: bottom tab bar on mobile (Settings / Home / History), top links on desktop.
export const navLinks = [
    { name: 'Settings', link: '/settings', key: 'settings', icon: <AiOutlineSetting /> },
    { name: 'Home', link: '/', key: 'home', icon: <AiOutlineHome /> },
    { name: 'History', link: '/history', key: 'history', icon: <AiOutlineHistory /> },
]

// Desktop order
export const desktopLinks = [navLinks[1], navLinks[2], navLinks[0]]
