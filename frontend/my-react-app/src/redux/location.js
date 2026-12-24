import { createSlice } from '@reduxjs/toolkit'

export const locationReducer = createSlice({
  name: 'location',
  initialState: {
    value:{location:[12.907946695411201,77.56603796354176 ,4],
           isSimulated:true,
           error:null
    }
  },
  reducers: {
    setLocation: (state,{payload}) => {
       
      state.value.location = payload
    },
    setIsSimulated: (state,{payload}) => {
       
      state.value.isSimulated = payload
    },
    setError: (state,{payload})=>{
      state.value.error = payload
    }
  }
})

// Action creators are generated for each case reducer function
export const { setLocation,setError,setIsSimulated} = locationReducer.actions

export default locationReducer.reducer