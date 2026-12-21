import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import store from './redux/store.js'
import { Provider } from 'react-redux'
import axios from 'axios'
import './main.css'
 

const development = false
axios.defaults.withCredentials=true;

createRoot(document.getElementById('root')).render(
  // <StrictMode>
   <Provider store={store}>
     {!development ? ( <App />) : ( 
       <>
         {/* <BottomUp /> */}
       </>
     )}
    </Provider>
  // </StrictMode>,
)
