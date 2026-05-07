import axios from "axios";


const API = "http://localhost:8080/api/user";

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

export interface Medicine {
  id: number;
  name: string;
  quantity: number;
  expiryDate: string;
  threshold: number;
}

export interface Sale {
 
  medicine: any;
  id: number;
  medicineName: string;
  quantity: number;
  saleDate: string;
}

export interface UserDashboardResponse {
  username: string;
  role: string;
  medicines: Medicine[];
  sales: Sale[];
}

export const getUserDashboard = async (): Promise<UserDashboardResponse> => {
  const res = await axios.get(`${API}/dashboard`, authHeaders());
  return res.data;
};