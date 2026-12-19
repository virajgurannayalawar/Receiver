import { useCallback } from "react";
import { useDispatch } from "react-redux";
import axios from "axios";
import { ban } from "../redux/banCheck.js";
import { suspect } from "../redux/checkSuspect.js";
import { setIsAuthenticated } from "../redux/authentication.js";
import { updateSelectedPickup } from "../redux/selectedPickup.js";

export const useReceiverApi = () => {
  const dispatch = useDispatch();

  const fetchPickupRequests = useCallback(async () => {
    return axios.get(
      `${import.meta.env.VITE_BACKEND_URL}pickup/fetchRequests`,
      { withCredentials: true }
    );
  }, []);

  const fetchActiveTasks = useCallback(async () => {
    return axios.get(
      `${import.meta.env.VITE_BACKEND_URL}pickup/activeTask`,
      { withCredentials: true }
    );
  }, []);

  const acceptPickup = useCallback(async (pickupId) => {
    return axios.post(
      `${import.meta.env.VITE_BACKEND_URL}pickup/accepted`,
      { pickupId }
    );
  }, []);

  const confirmArrival = useCallback(async (data, config) => {
    return axios.post(
      `${import.meta.env.VITE_BACKEND_URL}pickup/arrived`,
      data,
      config
    );
  }, []);

  const confirmPickup = useCallback(async (data, config) => {
    return axios.post(
      `${import.meta.env.VITE_BACKEND_URL}pickup/picked`,
      data,
      config
    );
  }, []);

  const confirmDelivery = useCallback(async ({
    taskId,
    releasePin,
    currentTask,
    onConfirmDelivered,
  }) => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}pickup/confirmDelivery`,
        { taskId, releasePin },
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
  }, [dispatch]);

  const receivePayment = useCallback(async (orderId) => {
    return axios.post(
      `${import.meta.env.VITE_BACKEND_URL}pickup/receivePayment`,
      { orderId }
    );
  }, []);

  const getUploadSignature = useCallback(async (token) => {
    return axios.get(
      `${import.meta.env.VITE_BACKEND_URL}upload-signature`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  }, []);

  const uploadToCloudinary = useCallback(async (data, config) => {
    return axios.post(
      `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
      data,
      config
    );
  }, []);

  return {
    fetchPickupRequests,
    fetchActiveTasks,
    acceptPickup,
    confirmArrival,
    confirmPickup,
    confirmDelivery,
    receivePayment,
    getUploadSignature,
    uploadToCloudinary,
  };
};