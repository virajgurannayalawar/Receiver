import { createSlice } from '@reduxjs/toolkit'

export const locationReducer = createSlice({
  name: 'location',
  initialState: {
    value:{location:[12.907946695411201,77.56603796354176 ,4],
           isSimulated:true,
           isGpsStatusLoaded:false,
           lastDbLocation:{
            coords:[0,0,0],
            timestamp:null
           },
           error:null
    }
  },
  reducers: {
    setLocation: (state,{payload}) => {
       
      state.value.location = payload
    },
    setLastDbLocation: (state,{payload}) => {
      state.value.lastDbLocation = payload
    },
    setIsSimulated: (state,{payload}) => {
       
      state.value.isSimulated = payload
    },
    setIsGpsStatusLoaded: (state,{payload}) => {
      state.value.isGpsStatusLoaded = payload
    },
    setError: (state,{payload})=>{
      state.value.error = payload
    }
  }
})

// Action creators are generated for each case reducer function
export const { setLocation,setError,setIsSimulated,setIsGpsStatusLoaded,setLastDbLocation} = locationReducer.actions

export default locationReducer.reducer