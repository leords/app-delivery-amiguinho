import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axiosRetry from 'axios-retry';

function getBaseURL() {
    console.log('BASE URL::', process.env.EXPO_PUBLIC_API_URL)
    const servidor = process.env.EXPO_PUBLIC_API_URL

    return servidor || 'https://api.amigaodistribuidora.com.br'
}


export const api = axios.create({
    baseURL: getBaseURL(),
    timeout: 15000
})

axiosRetry(api, {
  retries: 2,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (error) => 
    axiosRetry.isNetworkError(error) || axiosRetry.isRetryableError(error),
});

