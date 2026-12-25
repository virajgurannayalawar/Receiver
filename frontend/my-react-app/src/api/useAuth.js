import { useCallback ,useState} from "react";
import { useDispatch,useSelector } from "react-redux";
import axios from "axios";
import { setIsAuthenticated, setUserData } from "../redux/authentication";
import { ban } from "../redux/banCheck.js";
import { suspect  } from "../redux/checkSuspect.js"
import { setRole } from "../redux/role.js";


import { joinUserRoom, socket } from "../hooks/useSocket.js";

export const useAuth = () => {


    const dispatch = useDispatch()
    const authentication = useSelector((state) => state.authentication.value)
    const [loading, setLoading] = useState(true);
    


    const saveUser = useCallback(async (data) => {
        try {

            await axios.post(`${import.meta.env.VITE_BACKEND_URL}auth/register`, data) 
            dispatch(setIsAuthenticated(true)) 
             

            // console.log({

            //         id:null,
            //         phone: formData.phone,
            //         email: formData.email,
            //         password: formData.password,
            //         name: formData.name,
            //         google: null,
            //         security: {
            //             device_fingerprint: deviceFingerPrint,
            //             firebase_id_token:firebase_id_token,
            //             fcm_token:fcm_token,
            //             face_verification: {
            //                 is_registered: true
            //                 ,
            //                 biometric_template_id: biometric_template_id
            //             }
            //         },
            //         role:"client"
            //     })
            // const token=1234
            //  localStorage.setItem("token", token);
            //  setAuthentication((previous) => ({ ...previous,isAuthenticated:true,
            //  token:token}))


        } catch (error) {
            const serverMessage = error.response?.data?.message;


            if(serverMessage=="User is banned" ||serverMessage=="Device is banned"){
                dispatch(ban())
                return
            }
            console.log("Backend 400 Error details:", error.response?.data);
            console.error(error);
        } finally {
            console.log("Request completed");
        }

    }, [dispatch])

    const validateUser = useCallback(async (data) => {
        try {

            const response = await axios.post(`${import.meta.env.VITE_BACKEND_URL}auth/login`, data
            )
            if(response.data) {

                dispatch(setIsAuthenticated(true))
            }else{
                console.log(response);
            }
            

        } catch (error) {
            const serverMessage = error.response?.data?.message;
            

            if (serverMessage == "User is banned" || serverMessage == "Device is banned") {
                dispatch(ban())
                return
            }
            if (serverMessage == "Device is suspected need further verification.please verify face  ") {
                dispatch(suspect())
                return
            }
            console.error(error);
        } finally {
            console.log("Request completed");
        }



    }, [dispatch])

    const extraValidateUser = useCallback(async (data) => {
        try {

             await axios.post(`${import.meta.env.VITE_BACKEND_URL}auth/login`, data
            )
            dispatch(setIsAuthenticated(true))
            

        } catch (error) {
            const serverMessage = error.response?.data?.message;


            if (serverMessage == "User is banned" || serverMessage == "Device is banned") {
                dispatch(ban())
                return
            }
            if (serverMessage == "Device is suspected need further verification.please verify face  ") {
                dispatch(suspect())
                return
            }
            console.error(error);
        } finally {
            console.log("Request completed");
        }
    }, [dispatch])
    const verifySession = useCallback(async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_BACKEND_URL}auth/check-auth`
        );
        if (response.data.isAuthenticated) {
          dispatch(setIsAuthenticated(true));
          socket.connect();
          if (response.data.user) {
            dispatch(setUserData(response.data.user));
            joinUserRoom(response.data.user.id);
          }
        }
       
      } catch (error) {
        const serverMessage = error.response?.data?.message;

        if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
          dispatch(ban());
          return;
        }

        if (serverMessage === "Device is suspected need further verification.please verify face  ") {
          dispatch(suspect());
          return;
        }
        if (serverMessage === "session expired") {
          dispatch(setIsAuthenticated(false));
          return;
        }
        console.error(error);
      } finally {
        setLoading(false);
      }
    }, [dispatch]) 
    const checkRole = useCallback(async () => {
          if (!authentication.isAuthenticated) return;
          try {
            const response = await axios.get(
              `${import.meta.env.VITE_BACKEND_URL}auth/checkRole`
            );
            if (response.data.currentRole) {
              dispatch(setRole(response.data.currentRole));
            }
          } catch (error) {
            console.error("Failed to fetch current role mode:", error);
          }
        }, [dispatch, authentication.isAuthenticated])
    const changeMode = useCallback(async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_BACKEND_URL}auth/changeMode`);
        if (response.data?.currentRole) {
          dispatch(setRole(response.data.currentRole));
        }
        return response;
      } catch (error) {
        const serverMessage = error.response?.data?.message;

        if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
          dispatch(ban());
        } else if (
          serverMessage === "Device is suspected need further verification.please verify face"
        ) {
          dispatch(suspect());
        } else if (serverMessage === "session expired") {
          dispatch(setIsAuthenticated(false));
        } else {
          console.error("Error changing mode:", error);
        }
        throw error;
      }
    }, [dispatch])
    const logoutUser = useCallback(async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_BACKEND_URL}auth/logout`);
        dispatch(setIsAuthenticated(false));
        dispatch(setUserData({
          id: "",
          email: "",
          role: "",
          token_version: null,
          iat: null,
          exp: null,
        }));
        socket.disconnect();
        return response;
      } catch (error) {
        const serverMessage = error.response?.data?.message;

        if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
          dispatch(ban());
        } else if (
          serverMessage === "Device is suspected need further verification.please verify face"
        ) {
          dispatch(suspect());
        } else if (serverMessage === "session expired") {
          dispatch(setIsAuthenticated(false));
        } else {
          console.error("Error while logging out:", error);
        }
        throw error;
      }
    }, [dispatch])
 return {saveUser,validateUser,extraValidateUser,verifySession,checkRole,changeMode,logoutUser,loading};
}