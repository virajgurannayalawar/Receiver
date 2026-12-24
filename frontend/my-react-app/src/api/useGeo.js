import { useCallback ,useState} from "react";
import { useDispatch,useSelector } from "react-redux";
import axios from "axios";
import { setIsSimulated } from "../redux/location.js";

export const useGeo = () => {
    const dispatch = useDispatch()
    const isGpsSimulationapi=useCallback(async()=>{
    try{
      const response=await axios.get( `${import.meta.env.VITE_BACKEND_URL}geo/getGPSimulationStatus`);
       dispatch(setIsSimulated(response?.data?.status));
    }catch(err){
      console.error("ERROR getting gpsSimulation",err);
    }
  },[dispatch])

    const configGPSapi = useCallback(async (state) => {
          try {
            const response = await axios.post(
              `${import.meta.env.VITE_BACKEND_URL}geo/gpsConfig`,{state}
            );
            
              dispatch(setIsSimulated(response.data.status));
             
          } catch (error) {
            console.error("Failed to config GPS:", error);
          }
        }, [dispatch])
  
 return {configGPSapi ,isGpsSimulationapi};

}