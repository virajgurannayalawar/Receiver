export const saveUser = async () => {
        try {

            const response = await axios.post(`${import.meta.env.VITE_BACKEND_URL}auth/register`, {

                id: null,
                phone: formData.phone,
                email: formData.email,
                password: formData.password,
                name: formData.name,
                google: null,
                security: {
                    device_fingerprint: deviceFingerPrint,
                    firebase_id_token: firebase_id_token,
                    fcm_token: fcm_token,
                    face_verification: {
                        is_registered: true
                        ,
                        biometric_template_id: biometric_template_id
                    }
                },
                roles: "requester"
            }
            )
            const token = response.data.token
             
            dispatch(setIsAuthenticated(true))
             

            // console.log({

            //         id:null,
            //         phone: formData.phone,
            //         email: formData.email,
            //         password: formData.password,
            //         name: formData.name,
            //         google: null,
            //         security: {
            //             device_fingerprint: deviceFingerPrint,
            //             firebase_id_token:firebase_id_token,
            //             fcm_token:fcm_token,
            //             face_verification: {
            //                 is_registered: true
            //                 ,
            //                 biometric_template_id: biometric_template_id
            //             }
            //         },
            //         role:"client"
            //     })
            // const token=1234
            //  localStorage.setItem("token", token);
            //  setAuthentication((previous) => ({ ...previous,isAuthenticated:true,
            //  token:token}))


        } catch (error) {
            const serverMessage = error.response?.data?.message;


            if(serverMessage=="User is banned" ||serverMessage=="Device is banned"){
                dispatch(ban())
                return
            }
            console.log("Backend 400 Error details:", error.response?.data);
            console.error(error);
        } finally {
            console.log("Request completed");
        }

    }