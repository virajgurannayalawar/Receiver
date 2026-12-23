import { createSlice } from '@reduxjs/toolkit'

export const locationReducer = createSlice({
  name: 'location',
  initialState: {
    value:{location:null,
           isSimulated:false,
           error:null
    }
  },
  reducers: {
    setLocation: (state,{payload}) => {
       
      state.value.location = payload
    },
    setIsSimulated: (state,{payload}) => {
       
      state.value.location = payload
    },
    setError: (state,{payload})=>{
      state.value.error = payload
    }
  }
})

// Action creators are generated for each case reducer function
export const { setLocation,setError,setIsSimulated} = locationReducer.actions

export default locationReducer.reducer