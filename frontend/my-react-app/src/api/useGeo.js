import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { setIsSimulated, setIsGpsStatusLoaded, setLastDbLocation, setLocation } from "../redux/location.js";
import { getHaversineDistanceMeters } from "../utils/mapUtils.js"
import { socket } from "../hooks/useSocket.js";

export const useGeo = () => {
    const dispatch = useDispatch()
    const locationState=useSelector(state=>state.location.value);
    const authentication = useSelector(state => state.authentication.value);
    const isGpsSimulationapi=useCallback(async()=>{
    try{
      const response=await axios.get( `${import.meta.env.VITE_BACKEND_URL}geo/getGPSimulationStatus`);
       const isSimulated = Boolean(response?.data?.status);
       dispatch(setIsSimulated(isSimulated));
       dispatch(setIsGpsStatusLoaded(true));

       if (isSimulated) {
         const lastDbLocation = response?.data?.lastDbLocation;
         if (Array.isArray(lastDbLocation) && lastDbLocation.length >= 2) {
           const [longitude, latitude] = lastDbLocation;
           dispatch(setLocation([latitude, longitude, 4]));
           dispatch(setLastDbLocation({
             coords: [longitude, latitude, 4],
             timestamp: null,
           }));
         }
       }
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
              dispatch(setIsGpsStatusLoaded(true));
             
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
          if (!locationState.isGpsStatusLoaded) return;
          try {
                const [lat, lng] = locationState.location;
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
                    [lat, lng]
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
                        coordinates: [lng, lat],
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
        }, [authentication.user, dispatch, locationState.isGpsStatusLoaded, locationState.lastDbLocation, locationState.location])
  
 return {configGPSapi, isGpsSimulationapi, fetchOSRMRoute, monitorLocation};

}