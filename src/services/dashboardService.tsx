import axios from "axios";

const API_URL = "http://localhost:8080/api";

const authHeaders = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});
export interface  Medicine {
  id?: number;
  name: string;
  quantity: number;
  expiryDate: string;
  threshold :number;
  category: string;
  companyName: string;
}
  

export const getAllMedicines = async (): Promise<Medicine[]> => {
  const res = await axios.get(`${API_URL}/medicines/all`, authHeaders());//my
  return res.data;
};


export const addMedicine = async (med: Medicine): Promise<Medicine> => {
  const res = await axios.post(`${API_URL}/medicines/add`, med, authHeaders());
  return res.data;
};


export const updateMedicine = async (id: number, med: Medicine): Promise<Medicine> => {
  const res = await axios.put(`${API_URL}/medicines/update/${id}`, med, authHeaders());
  return res.data;
};


export const getLowStockMedicines = async (): Promise<Medicine[]> => {
  const res = await axios.get(`${API_URL}/medicines/low-stock`, authHeaders());
  return res.data;
};


export const getExpiringMedicines = async (): Promise<Medicine[]> => {
  const res = await axios.get(`${API_URL}/medicines/expiring-soon`, authHeaders());
  return res.data;
};