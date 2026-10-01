import { createSlice } from "@reduxjs/toolkit";

const selectedPickupSlice = createSlice({
  name: "selectedPickup",
  initialState: {
    selectedReq: null,
    selectedTask: null,
  },
  reducers: {
    setSelectedReq: (state, { payload }) => {
      state.selectedReq = payload;
    },
    setSelectedTask: (state, { payload }) => {
      state.selectedTask = payload;
    },
    updateSelectedPickup: (state, { payload }) => {
      if (!payload?._id) return;

      if (String(state.selectedReq?._id) === String(payload._id)) {
        state.selectedReq = payload;
      }

      if (String(state.selectedTask?._id) === String(payload._id)) {
        state.selectedTask = payload;
      }
    },
  },
});

export const { setSelectedReq, setSelectedTask, updateSelectedPickup } = selectedPickupSlice.actions;

export default selectedPickupSlice.reducer;
