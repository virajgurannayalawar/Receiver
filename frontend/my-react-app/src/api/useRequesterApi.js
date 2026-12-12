import { useCallback } from "react";
import axios from "axios";

export const useRequesterApi = () => {
  const fetchActiveRequests = useCallback(async () => {
    return axios.get(
      `${import.meta.env.VITE_BACKEND_URL}pickup/activeReq`,
      { withCredentials: true }
    );
  }, []);

  const savePickupRequest = useCallback(async (data) => {
    return axios.post(
      `${import.meta.env.VITE_BACKEND_URL}pickup/newRequest/`,
      data
    );
  }, []);

  const saveShopRequest = useCallback(async (data) => {
    return axios.post(
      `${import.meta.env.VITE_BACKEND_URL}/request/pickup`,
      data
    );
  }, []);

  const savePrintRequest = useCallback(async (data) => {
    return axios.post(
      `${import.meta.env.VITE_BACKEND_URL}/pickup/newRequest`,
      data
    );
  }, []);

  const getUploadSignature = useCallback(async ( ) => {
    return axios.get(
      `${import.meta.env.VITE_BACKEND_URL}upload-signature`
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
    fetchActiveRequests,
    savePickupRequest,
    saveShopRequest,
    savePrintRequest,
    getUploadSignature,
    uploadToCloudinary,
  };
};