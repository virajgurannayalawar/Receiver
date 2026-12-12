import { useCallback } from "react";
import axios from "axios";

export const useReceiverApi = () => {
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

  const confirmDelivery = useCallback(async (data) => {
    return axios.post(
      `${import.meta.env.VITE_BACKEND_URL}pickup/confirmDelivery`,
      data
    );
  }, []);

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