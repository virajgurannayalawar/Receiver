import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { ban } from "../redux/banCheck.js";
import { suspect } from "../redux/checkSuspect.js";
import { setIsAuthenticated } from "../redux/authentication.js";
import { setRequesterRequested } from "../redux/requesterRequested.js";
import { setRequesterTab } from "../redux/requesterTab.js";
import { setSelectedReq } from "../redux/selectedPickup.js";
 
export const useRequesterApi = () => {
  const dispatch = useDispatch();
  const authentication = useSelector((state) => state.authentication.value);
  const locationState = useSelector((state) => state.location.value);

  const getCurrentLocation = useCallback(() => ({
    type: "Point",
    coordinates: [locationState.location[1], locationState.location[0]],
  }), [locationState.location]);

  const handleRequesterError = useCallback((error) => {
    const serverMessage = error.response?.data?.message;

    if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
      dispatch(ban());
      return;
    }
    if (
      serverMessage === "Device is suspected need further verification.please verify face" ||
      serverMessage === "Device is suspected need further verification.please verify face  "
    ) {
      dispatch(suspect());
      return;
    }
    if (serverMessage === "session expired") {
      dispatch(setIsAuthenticated(false));
    }
  }, [dispatch]);

  const fetchActiveRequests = useCallback(async () => {
    try {
      return await axios.get(
        `${import.meta.env.VITE_BACKEND_URL}pickup/activeReq`,
        { withCredentials: true }
      );
    } catch (error) {
      handleRequesterError(error);
      console.error("Failed to fetch active requests:", error);
      return null;
    }
  }, [handleRequesterError]);

  const fetchHistory = useCallback(async () => {
    try {
      return await axios.get(
        `${import.meta.env.VITE_BACKEND_URL}history/requester`,
        { withCredentials: true }
      );
    } catch (error) {
      handleRequesterError(error);
      console.error("Failed to fetch requester history:", error);
      return null;
    }
  }, [handleRequesterError]);

  const savePickupRequest = useCallback(async (data) => {
    try {
      const location = getCurrentLocation();
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}pickup/newRequest/`,
        { ...data, location },
        { withCredentials: true }
      );
      if (response.data) {
        dispatch(setRequesterRequested(true));
        dispatch(setRequesterTab("active"));
      }
      if (response.data?.data) {
        dispatch(setSelectedReq(response.data.data));
      }
      return response;
    } catch (error) {
      handleRequesterError(error);
      console.error("Failed to save pickup request:", error);
      throw error;
    }
  }, [dispatch, handleRequesterError, getCurrentLocation]);

    
  const getUploadSignature = useCallback(async (token) => {
    try {
      return await axios.get(
        `${import.meta.env.VITE_BACKEND_URL}upload-signature`,
        {
          headers: {
            Authorization: `Bearer ${token || authentication?.token}`,
          },
        }
      );
    } catch (error) {
      handleRequesterError(error);
      throw error;
    }
  }, [authentication, handleRequesterError]);

  const uploadToCloudinary = useCallback(async (data, config) => {
    try {
      return await axios.post(
        `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
        data,
        config
      );
    } catch (error) {
      console.error("Cloudinary upload failed:", error);
      throw error;
    }
  }, []);

  const uploadRequesterScreenshot = useCallback(async (file) => {
    const sigRes = await getUploadSignature(authentication?.token);
    const { signature, timestamp, apiKey } = sigRes.data;
    const data = new FormData();
    data.append("file", file);
    data.append("signature", signature);
    data.append("timestamp", timestamp);
    data.append("api_key", apiKey);
    const res = await uploadToCloudinary(data, { withCredentials: false });
    return res.data?.secure_url || "";
  }, [authentication?.token, getUploadSignature, uploadToCloudinary]);

  return {
    fetchActiveRequests,
    fetchHistory,
    savePickupRequest,
    getUploadSignature,
    uploadToCloudinary,
    uploadRequesterScreenshot,
  };
};