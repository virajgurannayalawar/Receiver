import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { setIsSimulated, setLastDbLocation } from "../redux/location.js";
import { getHaversineDistanceMeters } from "../utils/mapUtils.js"
import { socket } from "../hooks/useSocket.js";

export const useGeo = () => {
    const dispatch = useDispatch()
    const locationState=useSelector(state=>state.location.value);
    const authentication = useSelector(state => state.authentication.value);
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


     const monitorLocation = useCallback(async () => {
          try {
                const [latitude, longitude] = locationState.location;
                const lastDbLocation = locationState.lastDbLocation;
                const lastTimestamp = lastDbLocation.timestamp
                  ? new Date(lastDbLocation.timestamp).getTime()
                  : 0;
                const elapsedMilliseconds = Date.now() - lastTimestamp;
                const hasLastCoordinates =
                  lastDbLocation.coords?.length >= 2 &&
                  !(lastDbLocation.coords[0] === 0 && lastDbLocation.coords[1] === 0);

                let distanceMeters = 0;
                if (hasLastCoordinates) {
                  distanceMeters = getHaversineDistanceMeters(
                    [lastDbLocation.coords[1], lastDbLocation.coords[0]],
                    [latitude, longitude]
                  );
                }

                if (!hasLastCoordinates || (distanceMeters > 20 && elapsedMilliseconds >= 5000)) {
                  const timestamp = new Date();
                  socket.emit(
                    "updateCurrPos",
                    {
                      userId: authentication.user?.id,
                      location: {
                        type: "Point",
                        coordinates: [longitude, latitude],
                      },
                      timestamp,
                    },
                    (response) => {
                      if (!response?.success) {
                        console.error("Failed to update current location:", response?.message);
                        return;
                      }

                      dispatch(setLastDbLocation({
                        coords: [
                          response.location.coordinates[0],
                          response.location.coordinates[1],
                          locationState.location[2] || 0,
                        ],
                        timestamp: response.timestamp,
                      }));
                    }
                  );
                }
          } catch (error) {
            console.error("Failed to update current location:", error);
          }
        }, [authentication.user?.id, dispatch, locationState.lastDbLocation, locationState.location])
  
 return {configGPSapi, isGpsSimulationapi, fetchOSRMRoute, monitorLocation};

}