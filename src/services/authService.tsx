import axios from "axios";

const API_URL = "http://localhost:8080/api/auth";

interface LoginData {
  username: string;
  password: string;
}

interface LoginResponse {
  token: string;
}

export const loginUser = async (data: LoginData): Promise<LoginResponse> => {
  const response = await axios.post<LoginResponse>(`${API_URL}/login`, data);
  if (response.data.token) {
    localStorage.setItem("token", response.data.token);
  }
  return response.data;
};

export const registerUser = async (data: LoginData) => {
  return axios.post(`${API_URL}/register`, data);
};

export const logout = () => {
  localStorage.removeItem("token");
};

export const forgotPassword = async (email: string, mobile: string) => {
  const response = await axios.post(`${API_URL}/forgot-password`, { email,mobile });
  return response.data; 
};

export const verifyOtp = async (email: string, otp: string) => {
  const response = await axios.post(`${API_URL}/verify-otp`, { email, otp });
  return response.data; 
};


export const resetPassword = (email: string, newPassword: string) => {
  return axios
    .post("http://localhost:8080/api/auth/reset-password", {
      email,
      newPassword,
    })
    .then((res) => res.data); 
};

export const checkEmailExists = async (email: string): Promise<boolean> => {
  const response = await axios.get("http://localhost:8080/api/auth/check-email", {
    params: { email },
  });
  return response.data.exists; // expects { exists: true/false } from backend
};

export const checkUsernameExists = async (username: string): Promise<boolean> => {
  const response = await axios.get(`http://localhost:8080/api/auth/check`,  {
      params: { username },
    }
    
  );
  return response.data;
};