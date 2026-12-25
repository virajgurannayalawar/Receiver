import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { ban } from "../redux/banCheck.js";
import { suspect } from "../redux/checkSuspect.js";
import { setIsAuthenticated } from "../redux/authentication.js";
import { updateSelectedPickup } from "../redux/selectedPickup.js";
import { setPickupReqs } from "../redux/pickupReq.js";
import { setReceiverAccepted } from "../redux/receiverAccepted.js";
import { setReceiverTab } from "../redux/receiverTab.js";
import { setSelectedTask } from "../redux/selectedPickup.js";

export const useReceiverApi = () => {
  const dispatch = useDispatch();
  const authentication = useSelector((state) => state.authentication.value);
  const locationState = useSelector((state) => state.location.value);

  const getCurrentLocation = useCallback(() => ({
    type: "Point",
    coordinates: [locationState.location[1], locationState.location[0]],
  }), [locationState.location]);

  const fetchPickupRequests = useCallback(async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_BACKEND_URL}pickup/fetchRequests`,
        { withCredentials: true }
      );
      dispatch(setPickupReqs(response.data?.pickupReqs || []));
      return response;
    } catch (error) {
      const serverMessage = error.response?.data?.message;
      if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
        dispatch(ban());
        return null;
      }
      if (
        serverMessage === "Device is suspected need further verification.please verify face" ||
        serverMessage === "Device is suspected need further verification.please verify face  "
      ) {
        dispatch(suspect());
        return null;
      }
      if (serverMessage === "session expired") {
        dispatch(setIsAuthenticated(false));
        return null;
      }
      console.error("Failed to fetch pickup requests:", error);
      return null;
    }
  }, [dispatch]);

  const fetchActiveTasks = useCallback(async () => {
    try {
      return await axios.get(
        `${import.meta.env.VITE_BACKEND_URL}pickup/activeTask`,
        { withCredentials: true }
      );
    } catch (error) {
      const serverMessage = error.response?.data?.message;
      if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
        dispatch(ban());
        return null;
      }
      if (
        serverMessage === "Device is suspected need further verification.please verify face" ||
        serverMessage === "Device is suspected need further verification.please verify face  "
      ) {
        dispatch(suspect());
        return null;
      }
      if (serverMessage === "session expired") {
        dispatch(setIsAuthenticated(false));
        return null;
      }
      console.error("Failed to fetch active tasks:", error);
      return null;
    }
  }, [dispatch]);

  const fetchHistory = useCallback(async () => {
    try {
      return await axios.get(
        `${import.meta.env.VITE_BACKEND_URL}history/receiver`,
        { withCredentials: true }
      );
    } catch (error) {
      const serverMessage = error.response?.data?.message;
      if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
        dispatch(ban());
      } else if (
        serverMessage === "Device is suspected need further verification.please verify face" ||
        serverMessage === "Device is suspected need further verification.please verify face  "
      ) {
        dispatch(suspect());
      } else if (serverMessage === "session expired") {
        dispatch(setIsAuthenticated(false));
      } else {
        console.error("Failed to fetch receiver history:", error);
      }
      return null;
    }
  }, [dispatch]);

  const acceptPickup = useCallback(async (pickupId) => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}pickup/accepted`,
        { pickupId, location: getCurrentLocation() },
        { withCredentials: true }
      );
      alert("accepted");
      dispatch(setReceiverAccepted(true));
      dispatch(setSelectedTask(response.data?.data));
      dispatch(setReceiverTab("active"));
      return response;
    } catch (error) {
      const serverMessage = error.response?.data?.message;
      if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
        dispatch(ban());
        return null;
      }
      if (
        serverMessage === "Device is suspected need further verification.please verify face" ||
        serverMessage === "Device is suspected need further verification.please verify face  "
      ) {
        dispatch(suspect());
        return null;
      }
      if (serverMessage === "session expired") {
        dispatch(setIsAuthenticated(false));
        return null;
      }
      console.error("Error while accepting:", error);
      return null;
    }
  }, [dispatch, getCurrentLocation]);

  const confirmArrival = useCallback(async ({
    pickupId,
    onConfirmArrived,
  }) => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}pickup/arrived`,
        { pickupId, location: getCurrentLocation() },
        {
          withCredentials: true,
          headers: {
            Authorization: `Bearer ${authentication?.token}`,
          },
        }
      );

      if (response.data?.data) {
        dispatch(updateSelectedPickup(response.data.data));
      }
      if (onConfirmArrived) {
        await onConfirmArrived({
          ...response.data.data,
          responseData: response.data,
        });
      }

      return response;
    } catch (error) {
      const serverMessage = error.response?.data?.message;
      if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
        dispatch(ban());
        throw error;
      }
      if (
        serverMessage === "Device is suspected need further verification.please verify face" ||
        serverMessage === "Device is suspected need further verification.please verify face  "
      ) {
        dispatch(suspect());
        throw error;
      }
      if (serverMessage === "session expired") {
        dispatch(setIsAuthenticated(false));
        throw error;
      }
      console.error("Confirm arrival error:", error);
      throw error;
    }
  }, [authentication, dispatch, getCurrentLocation]);

  const confirmPickup = useCallback(async ({
    pickupId,
    pickupProofUrl,
    currentTask,
    onConfirmPicked,
  }) => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}pickup/picked`,
        { pickupId, pickupProofUrl, location: getCurrentLocation() }
      );

      if (response.data?.data) {
        dispatch(updateSelectedPickup(response.data.data));
      }
      if (onConfirmPicked) {
        await onConfirmPicked({
          ...currentTask,
          pickupProofUrl,
          responseData: response.data,
        });
      }

      return response;
    } catch (error) {
      console.log(error)
      const serverMessage = error.response?.data?.message;
      if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
        dispatch(ban());
        throw error;
      }
      if (
        serverMessage === "Device is suspected need further verification.please verify face" ||
        serverMessage === "Device is suspected need further verification.please verify face  "
      ) {
        dispatch(suspect());
        throw error;
      }
      if (serverMessage === "session expired") {
        dispatch(setIsAuthenticated(false));
        throw error;
      }
      console.error("Confirm pickup error:", error);
      throw error;
    }
  }, [dispatch, getCurrentLocation]);

  const confirmDelivery = useCallback(async ({
    pickupId,
    releasePin,
    currentTask,
    onConfirmDelivered,
  }) => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}pickup/confirmDelivery`,
        { pickupId, releasePin, location: getCurrentLocation() },
        { withCredentials: true }
      );

      if (response.data?.data) {
        dispatch(updateSelectedPickup(response.data.data));
      }
      if (onConfirmDelivered) {
        await onConfirmDelivered({
          ...currentTask,
          releasePin,
          responseData: response.data,
        });
      }

      return response;
    } catch (error) {
      console.log(error)
      const serverMessage = error.response?.data?.message;

      if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
        dispatch(ban());
        throw error;
      }
      if (serverMessage === "Device is suspected need further verification.please verify face  ") {
        dispatch(suspect());
        throw error;
      }
      if (serverMessage === "session expired") {
        dispatch(setIsAuthenticated(false));
        throw error;
      }

      console.error("Confirm delivery error:", error);
      throw error;
    }
  }, [dispatch, getCurrentLocation]);

  const receivePayment = useCallback(async (pickupId) => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}pickup/receivePayment`,
        { pickupId },
        { withCredentials: true }
      );
      const qrString = response.data?.qrString;
      if (!qrString) {
        throw new Error("Payment gateway did not return a QR code.");
      }
      return qrString;
    } catch (error) {
      const serverMessage = error.response?.data?.message;
      if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
        dispatch(ban());
        throw error;
      }
      if (
        serverMessage === "Device is suspected need further verification.please verify face" ||
        serverMessage === "Device is suspected need further verification.please verify face  "
      ) {
        dispatch(suspect());
        throw error;
      }
      if (serverMessage === "session expired") {
        dispatch(setIsAuthenticated(false));
        throw error;
      }
      throw error;
    }
  }, [dispatch]);

  const getUploadSignature = useCallback(async (token) => {
    try {
      return await axios.get(
        `${import.meta.env.VITE_BACKEND_URL}upload-signature`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
    } catch (error) {
      const serverMessage = error.response?.data?.message;
      if (serverMessage === "User is banned" || serverMessage === "Device is banned") {
        dispatch(ban());
      } else if (
        serverMessage === "Device is suspected need further verification.please verify face" ||
        serverMessage === "Device is suspected need further verification.please verify face  "
      ) {
        dispatch(suspect());
      } else if (serverMessage === "session expired") {
        dispatch(setIsAuthenticated(false));
      }
      throw error;
    }
  }, [dispatch]);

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

  const uploadPickupProof = useCallback(async (file) => {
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
    fetchPickupRequests,
    fetchActiveTasks,
    fetchHistory,
    acceptPickup,
    confirmArrival,
    confirmPickup,
    confirmDelivery,
    receivePayment,
    getUploadSignature,
    uploadToCloudinary,
    uploadPickupProof,
    
  };
};