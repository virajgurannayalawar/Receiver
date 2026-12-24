import { useCallback } from "react";
import { useDispatch } from "react-redux";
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

    const fetchOSRMRoute = useCallback(async (startLngLat, endLngLat) => {
      try {
        const footResponse = await axios.get(
          `https://router.project-osrm.org/route/v1/foot/${startLngLat};${endLngLat}`,
          {
            params: {
              overview: "full",
              geometries: "geojson",
              steps: true,
            },
            withCredentials: false,
          }
        );

        if (footResponse.data?.routes?.length) {
          return footResponse.data;
        }
      } catch (footError) {
        console.warn("OSRM foot profile failed, falling back to driving profile:", footError);
      }

      const drivingResponse = await axios.get(
        `https://router.project-osrm.org/route/v1/driving/${startLngLat};${endLngLat}`,
        {
          params: {
            overview: "full",
            geometries: "geojson",
            steps: true,
          },
          withCredentials: false,
        }
      );

      return drivingResponse.data;
    }, []);
  
 return {configGPSapi, isGpsSimulationapi, fetchOSRMRoute};

}