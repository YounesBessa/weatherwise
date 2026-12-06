import { useEffect, useState } from 'react'
import Image from 'next/image'
import logo from '../public/images/logo.png'
import {TiWeatherPartlySunny} from 'react-icons/ti'
import {CiTempHigh} from 'react-icons/ci'
import {WiHumidity} from 'react-icons/wi'
import { decodedToken } from '../action/verifyToken'
import { findUser } from '../action/user'
import { currentWeather } from '../action/weather'
import { getGeoLocation } from '../gioLocation/location'
import { useToday } from './lib/useToday'

function MainHome() {

  const [username, setusername] = useState('')
  const [weather , setWeather] = useState('')
  const [location, setLocation] = useState(null)
  const now = useToday()

  useEffect(() => {
    async function fetchData() {
      const user = decodedToken();
      if(!user){
        return;
      }

      const data = await findUser(user.id);
      const name = data?.user?.userName;
      setusername(name);

      const weatherData = await currentWeather();
      const currentData = weatherData?.data?.[0];
      setWeather(currentData);
    }

    fetchData();
    getGeoLocation().then(setLocation);
  }, []);
  


  return (
    <div className="main">
      <div className="max-w-[500px] md:max-w-[1280px] md:px-10 flex flex-col justify-center text-lightText mx-auto px-4">
        <div className='flex flex-col justify-start'>
          <h2 className='text-lg font-semibold'>Hello, &nbsp;<span className='text-gray-400 capitalize'>{username}</span></h2>
        </div>
        <div className='pt-8'>
            <div className='flex flex-col justify-center items-center gap-1'>
              <h2 className='text-lg font-semibold'>{now?.toLocaleDateString('en-US', { weekday: 'long' })}</h2>
              <h2 className='text-lg font-semibold text text-gray-400'>{now?.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</h2>
            </div>
            {location?.city && (
              <div className='flex justify-center items-center  gap-1 mt-5'>
                <p className='text-base font-semibold text-lightText'>{location.city}</p>
                <small className='text-xs font-medium text-gray-400 mt-1'>{location.country}</small>
              </div>
            )}
            <div className='flex items-center justify-center pt-8'>
              <Image src={logo} preload height={150} width={150} alt="Logo" />
            </div>
            <div className='flex justify-between items-center pt-12 ml-3'>
            <div className='flex flex-col gap-1'>
                  <TiWeatherPartlySunny size={32} />
                  <span className='text-lg font-semibold'>{weather?.lighting ?? '--'} LX</span>
              </div>
              <div className='flex flex-col gap-1 '>
                <CiTempHigh size={38}/>
                <span className='text-lg font-semibold'>{weather?.temperature ?? '--'}&deg;C</span>
              </div>
              <div className='flex flex-col gap-1 -mt-[6px] md:-mt-[0px] '>
                <WiHumidity className='relative -left-[2px]' size={50}/>
                <span className='text-lg font-semibold'>{weather?.humidity ?? '--'}%</span>
              </div>
            </div>
        </div>
      </div>
    </div>
  )
}
export default MainHome

