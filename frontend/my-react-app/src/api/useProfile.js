import { useCallback } from "react";
import axios from "axios";

export const useProfile = () => {
  const getProfile = useCallback(async () => {
    return axios.get(`${import.meta.env.VITE_BACKEND_URL}profile/me`, {
      withCredentials: true,
    });
  }, []);

  return { getProfile };
};
