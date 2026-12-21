import { useEffect } from "react";
import { setIsAuthenticated  } from "../../redux/authentication.js";
import { useDispatch } from 'react-redux'

export default function Google() {
    const dispatch = useDispatch()

    useEffect(() => {
        dispatch(setIsAuthenticated(true))
         
    }, [])
    return (
        <>
            google logged in
        </>
    )
}