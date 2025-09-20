import axios from "axios";
const publicApi = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || "http://localhost:5000/api",

  headers: {
    'Accept': 'application/json'

  }
});
export default publicApi;