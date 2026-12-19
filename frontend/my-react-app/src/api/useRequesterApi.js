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
  }, [dispatch, handleRequesterError]);

  const savePickupRequest = useCallback(async (data) => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}pickup/newRequest/`,
        data,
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
  }, [dispatch, handleRequesterError]);

  const saveShopRequest = useCallback(async (data) => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}/request/pickup`,
        data,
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
      console.error("Failed to save shop request:", error);
      throw error;
    }
  }, [dispatch, handleRequesterError]);

  const savePrintRequest = useCallback(async (data) => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}/pickup/newRequest`,
        data,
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
      console.error("Failed to save print request:", error);
      throw error;
    }
  }, [dispatch, handleRequesterError]);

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
  }, [authentication?.token, handleRequesterError]);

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
    savePickupRequest,
    saveShopRequest,
    savePrintRequest,
    getUploadSignature,
    uploadToCloudinary,
    uploadRequesterScreenshot,
  };
};