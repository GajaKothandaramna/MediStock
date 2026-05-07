import axios from "axios";

const API = "http://localhost:8080/api/sales";

const authHeaders = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

export interface TotalSalesResponse {
  totalSales: number;
}

export interface SalesByMedicine {
  medicine: string;
  quantitySold: number;
}

export interface DailySales {
  date: string;
  quantitySold: number;
}

export const getTotalSales = async (): Promise<TotalSalesResponse> => {
  const res = await axios.get(`${API}/total`, authHeaders());
  return res.data;
};

export const getSalesByMedicine =  async (): Promise<SalesByMedicine[]> => {
  const res = await axios.get(`${API}/by-medicine`, authHeaders());
  return res.data;
};

export const getDailySales = async (): Promise<DailySales[]> => {
  const res = await axios.get(`${API}/daily`, authHeaders());
  return res.data;
};