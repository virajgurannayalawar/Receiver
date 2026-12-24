import { useEffect } from "react";
import { setReceiverAccepted } from "../../redux/receiverAccepted.js";
import { setIsAuthenticated } from "../../redux/authentication.js";
import { ban } from "../../redux/banCheck.js";
import { suspect } from "../../redux/checkSuspect.js";
import { setRole } from "../../redux/role.js";
import { useAuth } from "../../api/useAuth.js";
import { setIsSimulated } from "../../redux/location.js";
import { useGeo } from "../../api/useGeo.js";
import { useDispatch, useSelector } from "react-redux";




export default function Navbar() {

  const dispatch = useDispatch();
  const { logoutUser: logoutUserApi, changeMode: changeModeApi } = useAuth();
  const {configGPSapi}=useGeo();
  const locationState = useSelector((state) => state.location.value);
  useEffect(() => {
    dispatch(setReceiverAccepted(false));
  }, [dispatch]);

  const logoutUser = async () => {
    try {
      const response = await logoutUserApi();
      if (response) {
        dispatch(setIsAuthenticated(false));
      }
    } catch (err) {
      const serverMessage = err.response?.data?.message;

      if (
        serverMessage === "User is banned" ||
        serverMessage === "Device is banned"
      ) {
        dispatch(ban());
        return;
      }
      if (
        serverMessage ===
        "Device is suspected need further verification.please verify face"
      ) {
        dispatch(suspect());
        return;
      }
      if (serverMessage === "session expired") {
        dispatch(setIsAuthenticated(false));
        return;
      }

      console.error("Error while logging out:", err);
    }
  };
  const changeMode = async () => {

    try {
      const response = await changeModeApi();
      if (response.data.currentRole) {
        dispatch(setRole(response.data.currentRole));
      }
    } catch (err) {
      console.log("error changing mode", err)
    }
  }
  

  return (

    <header className="sticky top-0 z-40 flex justify-between items-center px-4 h-16 bg-white shadow-sm shrink-0">
      <h1 className="text-xl font-bold tracking-tight">Home Page</h1>
      <h1 className="text-xl font-bold tracking-tight">receiver</h1>
      <button
        onClick={logoutUser}
        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-lg shadow-sm transition duration-200 cursor-pointer"
      >
        Logout
      </button>
      <button
        onClick={changeMode}
        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-lg shadow-sm transition duration-200 cursor-pointer"
      >
        change mode
      </button>
       {locationState.isSimulated?<button
        onClick={()=>configGPSapi(false)}
        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-lg shadow-sm transition duration-200 cursor-pointer"
      >
      OFF gps simulation
      </button>:<button
        onClick={()=>configGPSapi(true)}
        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-lg shadow-sm transition duration-200 cursor-pointer"
      >
      ON gps simulation
      </button>
       
      
      }
      
    </header>
     
  );
}