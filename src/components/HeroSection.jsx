// import React from 'react'
// import { ArrowRight, CalendarIcon, ClockIcon } from 'lucide-react'
// import { useNavigate } from 'react-router-dom'

// const HeroSection = () => {
//   const navigate = useNavigate()
//   return (
//     <div className='flex flex-col items-start justify-center gap-4 px-6 md:px-16 lg:px-36 bg-[url("/backgroundImage.png")] bg-cover bg-center h-screen'>
//       <div className="absolute right-6 bottom-6 md:right-16 md:bottom-12 w-[220px] h-[220px] md:w-[320px] md:h-[320px] pointer-events-none">
//         <spline-viewer url="https://prod.spline.design/TQtAe0QoYAfOQGde/scene.splinecode"></spline-viewer>
//       </div>

//         <h1 className='text-5xl md:text-[70px] md:leading-18 font-semibold max-w-110'>
//           Find Your Next Home
//         </h1>
//         <div className='flex items-center gap-4 text-gray-300'>
//             <span>Rentals | Owner Direct | No Brokerage</span>

//             <div className='flex items-center gap-1'>
//                 <CalendarIcon className='w-4.5 h-4.5'/> Updated Daily
//             </div>

//             <div className='flex items-center gap-1'>
//                 <ClockIcon className='w-4.5 h-4.5'/> Quick Contact
//             </div>            
//         </div>
//         <p className='max-w-md text-gray-300'>
//           Search verified rental homes across your city.  
//           Compare pricing, check locations, and contact owners directly — 
//           all with no middlemen and zero hassle.
//         </p>
//         <button 
//           onClick={() => navigate('/SearchProperty')} 
//           className='flex items-center gap-1 px-6 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer'>
//           Explore Houses
//           <ArrowRight className="w-5 h-5"/>
//         </button>
//     </div>
    
//   )
// }

// export default HeroSection








import React, { useEffect, useRef } from 'react'
import { ArrowRight, CalendarIcon, ClockIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const HeroSection = () => {
  const navigate = useNavigate()
  const splineRef = useRef(null)

  useEffect(() => {
    const viewer = splineRef.current
    if (!viewer) return

    const handleClick = () => {
      navigate('/SearchProperty')   // Action when user clicks the 3D model
    }

    viewer.addEventListener('click', handleClick)
    return () => viewer.removeEventListener('click', handleClick)
  }, [navigate])

  return (
    <div className='relative flex flex-col items-start justify-center gap-4 px-6 md:px-16 lg:px-36 bg-[url("/backgroundImage.png")] bg-cover bg-center h-screen'>

      {/* Clickable Spline Model */}
      <div className="absolute right-6 bottom-6 md:right-16 md:bottom-12 w-[220px] h-[220px] md:w-[320px] md:h-[320px] pointer-events-auto cursor-pointer">
        <spline-viewer
          ref={splineRef}
          url="https://prod.spline.design/TQtAe0QoYAfOQGde/scene.splinecode">
        </spline-viewer>
      </div>

      <h1 className='text-5xl md:text-[70px] md:leading-18 font-semibold max-w-110'>
        Instagram For Travelers
      </h1>

      <div className='flex items-center gap-4 text-gray-300'>
        <span>Your Trip | Your Group | One Place.</span>          
      </div>

      <p className='max-w-md text-gray-300'>
        Plan trips together with friends. Share itineraries, split expenses, and explore with ease.
      </p>

      <button 
        onClick={() => navigate('/SearchProperty')} 
        className='flex items-center gap-1 px-6 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer'>
        Login
        <ArrowRight className="w-5 h-5"/>
      </button>
    </div>
  )
}

export default HeroSection
