import React, { use } from "react";
import { useEffect } from "react";
import { useState } from "react";
import Authenticate from "./components/authentication/authenticate.jsx";
import RoleSetter from "./components/RoleSetter.jsx";
import Login from "./components/authentication/login.jsx"

 
import FingerprintJS from '@fingerprintjs/fingerprintjs'
import { useSelector, useDispatch } from 'react-redux'
import { setDeviceFingerPrint } from "./redux/deviceFingerPrint.js";
 
import { useAuth } from "./api/useAuth.js";


function App() {

    const isBanned = useSelector(state => state.banCheck.value)
    const isSuspected = useSelector(state => state.checkSuspect.value)
    const [loading, setLoading] = useState(true);
    const dispatch = useDispatch()
    const [urgentAuthentication, setUrgentAuthentication] = useState(false)
    const authentication = useSelector(state => state.authentication.value)
    const {verifySession,checkRole}=useAuth()

    axios.defaults.withCredentials=true;


    // Verify User Session
  useEffect(() => {
    
    verifySession();
  }, [ verifySession]);

  // Check Role Mode from backend and sync with Redux
  useEffect(() => {
    checkRole();
  }, [authentication.isAuthenticated  ,checkRole]);

  useEffect(() => {




        const loadFingerPrintJs = async () => {
            // Initialize the agent at application startup.
            try {
                const fpPromise = await FingerprintJS.load();

                // Get the visitor identifier when you need it.
                const fp = await fpPromise
                const result = await fp.get()
                console.log(result.visitorId)
                dispatch(setDeviceFingerPrint(result.visitorId))
                localStorage.setItem("deviceFingerPrint", result.visitorId)
            } catch (err) {
                console.error("error in fingerprinting device", err)
            }

        }
        loadFingerPrintJs();

        return () => {

            dispatch(setDeviceFingerPrint(null))

        };
    }, [])

      

if (loading) {
    return <div className="flex h-screen items-center justify-center text-2xl font-semibold">Verifying Session...</div>;
}



    return (

        <div>
            {urgentAuthentication && (<Login/>)}
            
            {!isBanned ? 
            
            //if not banned
            
            (<>
                {!isSuspected ? 
                //if not suspected
                (<>
                    {!authentication.isAuthenticated && (
                        <Authenticate/>)}
                    {authentication.isAuthenticated && (
                        <RoleSetter/>)}
                </>) : 
                //if suspected
                
                (<div><h1>your device is suspected for fraud, login again with extra verification</h1>
                    <button onClick={() => setUrgentAuthentication(true)}>verify device now</button>
                </div>)}</>

            ) : 
            
            //if banned
            
            (<div>your device is banned for attempting the fraud </div>)
            
            }

        </div>
    )
}
export default App;