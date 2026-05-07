import axios from "axios";

const API = "http://localhost:8080/api/insights";

const authHeaders = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

export interface TopSoldMedicine {
  medicine: string;
  quantitySold: number;
}

export interface MedicineInsight {
  id: number;
  name: string;
  quantity: number;
  expiryDate: string;
  threshold: number;
}

export const getTopSold = async (): Promise<TopSoldMedicine[]> => {
  try {
    const res = await axios.get(`${API}/top-sold`, authHeaders());
    return res.data || [];
  } catch (err) {
    console.error("Top Sold API Error:", err);
    return [];
  }
};

export const getLowStockInsights = async (): Promise<MedicineInsight[]> => {
  try {
    const res = await axios.get(`${API}/low-stock`, authHeaders());
    return res.data || [];
  } catch (err) {
    console.error("Low Stock API Error:", err);
    return [];
  }
};

export const getExpiringInsights = async (): Promise<MedicineInsight[]> => {
  try {
    const res = await axios.get(`${API}/expiring-soon`, authHeaders());
    return res.data || [];
  } catch (err) {
    console.error("Expiring API Error:", err);
    return [];
  }
};