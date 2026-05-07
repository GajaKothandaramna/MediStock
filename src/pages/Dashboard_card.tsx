import { useEffect, useState } from "react";
import {
  getAllMedicines,
  getLowStockMedicines,
  getExpiringMedicines,
  type Medicine,
} from "../services/dashboardService";
import StatCard from "../components/StatCard";
import AddMedicineDialog from "../components/AddMedicineDialog";
import RecordSaleDialog from "../components/RecordSaleDialog";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import {
  Box,
  Button,
  Paper,
  Typography,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  TablePagination,
  CardContent,
  Card,
  Grid,
  Chip,
} from "@mui/material";

interface Sale {
  id: number;
  medicine: Medicine;
  quantity: number;
  saleDate: string;
}

// Category icons
const categoryImages: Record<string, string> = {
  Tablet: "https://img.icons8.com/color/48/000000/pill.png",
  Syrup: "https://img.icons8.com/color/48/000000/syrup.png",
  Cream: "https://img.icons8.com/color/48/000000/cream.png",
  Ointment: "https://img.icons8.com/color/48/000000/ointment.png",
};

export default function Dashboard() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [lowStock, setLowStock] = useState<Medicine[]>([]);
  const [expiring, setExpiring] = useState<Medicine[]>([]);
  const [predictedLowStock, setPredictedLowStock] = useState<any[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMedicine, setEditMedicine] = useState<Medicine | undefined>(undefined);
  const [showSaleDialog, setShowSaleDialog] = useState(false);
  const [sales, setSales] = useState<Sale[]>([]);
  const [dateSortOrder, setDateSortOrder] = useState<"asc" | "desc">("desc");

  const [medPage, setMedPage] = useState(0);
  const [medRowsPerPage, setMedRowsPerPage] = useState(8);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<"name" | "quantity" | "expiryDate">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const navigate = useNavigate();

  // Fetch medicines
  const fetchData = async () => {
    const all = await getAllMedicines();
    setMedicines(all);

    const low = await getLowStockMedicines();
    setLowStock(low);

    const exp = await getExpiringMedicines();
    setExpiring(exp);
  };

  const fetchSales = async () => {
    try {
      const res = await axios.get("http://localhost:8080/api/sales/my", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setSales(res.data);
    } catch (err) {
      console.error("Failed to fetch sales", err);
    }
  };

  useEffect(() => {
    fetchData();
    fetchSales();
  }, []);

  // Predicted low stock calculation
  useEffect(() => {
    if (!medicines.length || !sales.length) return;

    const prediction = medicines.map((med) => {
      const medSales = sales.filter((s) => s.medicine.id === med.id);
      const days = medSales.length
        ? Math.max(
            1,
            (new Date().getTime() -
              new Date(
                medSales.reduce((a, b) =>
                  new Date(a.saleDate) < new Date(b.saleDate) ? a : b
                ).saleDate
              ).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        : 1;

      const totalSold = medSales.reduce((sum, s) => sum + s.quantity, 0);
      const dailyAvg = totalSold / days;
      const daysLeft = dailyAvg ? med.quantity / dailyAvg : Infinity;

      return {
        id: med.id,
        name: med.name,
        quantity: med.quantity,
        predictedDaysLeft: Math.ceil(daysLeft),
      };
    });

    setPredictedLowStock(prediction.filter((p) => p.predictedDaysLeft <= 7));
  }, [medicines, sales]);

  // Handlers
  const handleAddClick = () => {
    setEditMedicine(undefined);
    setDialogOpen(true);
  };
  const handleEditClick = (med: Medicine) => {
    setEditMedicine(med);
    setDialogOpen(true);
  };
  const handleSellClick = (med: Medicine) => {
    setEditMedicine(med); // or pass to sale dialog
    setShowSaleDialog(true);
  };

  const handleSave = (med: Medicine) => {
    fetchData();
    fetchSales();
  };

  // Filtering + sorting
  const filteredMedicines = medicines.filter((m) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const sortedMedicines = filteredMedicines.sort((a, b) => {
    let valueA: any;
    let valueB: any;
    switch (sortField) {
      case "name":
        valueA = a.name.toLowerCase();
        valueB = b.name.toLowerCase();
        break;
      case "quantity":
        valueA = a.quantity;
        valueB = b.quantity;
        break;
      case "expiryDate":
        valueA = new Date(a.expiryDate).getTime();
        valueB = new Date(b.expiryDate).getTime();
        break;
    }
    if (valueA < valueB) return sortOrder === "asc" ? -1 : 1;
    if (valueA > valueB) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  // Group sales
  const groupedSales = sales.reduce((acc: any[], curr) => {
    const date = new Date(curr.saleDate).toLocaleDateString();
    const existing = acc.find(
      (item) => item.medicine?.id === curr.medicine?.id && item.date === date
    );
    if (existing) {
      existing.quantity += curr.quantity;
    } else {
      acc.push({
        id: curr.id,
        medicine: curr.medicine,
        quantity: curr.quantity,
        date,
        saleDate: curr.saleDate,
      });
    }
    return acc;
  }, []);

  const sortedSales = [...groupedSales].sort((a, b) => {
    const dateA = new Date(a.saleDate).getTime();
    const dateB = new Date(b.saleDate).getTime();
    return dateSortOrder === "asc" ? dateA - dateB : dateB - dateA;
  });

  return (
    <Box sx={{ padding: 3, background: "#060f1e", color: "#e0f2fe", minHeight: "100vh" }}>
      <Header />
      <Typography variant="h4" sx={{ mb: 3 }}>Dashboard 📊</Typography>

      {/* Stat Cards */}
      <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", mb: 3 }}>
        <StatCard title="Total Medicines" value={medicines.length} />
        <StatCard title="Low Stock" value={lowStock.length} />
        <StatCard title="Expiring Soon" value={expiring.length} />
        <StatCard title="Predicted Low Stock (AI)" value={predictedLowStock.length} />
      </Box>

      {/* Top Actions */}
      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 3 }}>
        <Button variant="contained" color="primary" onClick={handleAddClick}>Add Medicine</Button>
        <Button variant="contained" color="secondary" onClick={() => setShowSaleDialog(true)}>Record Sale</Button>
        <Button variant="contained" color="success" onClick={() => navigate("/analytics")}>Sales Analytics</Button>
        <Button variant="contained" color="warning" onClick={() => navigate("/insights")}>View Insights</Button>
        <Button variant="contained" color="info" onClick={() => navigate("/user-dashboard")}>User Dashboard</Button>
      </Box>

      {/* Search + Sort */}
      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <TextField
          label="Search Medicine"
          size="small"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          sx={{ background: "#ffffff", input: { color: "#000" }, label: { color: "#13659c" } }}
        />
        <FormControl size="small" sx={{ minWidth: 140, background: "#fff" }}>
          <InputLabel sx={{ color: "#13659c" }}>Sort By</InputLabel>
          <Select value={sortField} onChange={(e) => setSortField(e.target.value as any)} sx={{ color: "#000" }}>
            <MenuItem value="name">Name</MenuItem>
            <MenuItem value="quantity">Quantity</MenuItem>
            <MenuItem value="expiryDate">Expiry Date</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 140, background: "#fff" }}>
          <InputLabel sx={{ color: "#13659c" }}>Order</InputLabel>
          <Select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as any)} sx={{ color: "#000" }}>
            <MenuItem value="asc">Ascending</MenuItem>
            <MenuItem value="desc">Descending</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Medicine Cards Grid */}
     <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Quantity</th>
            <th>Expiry Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {medicines.map((med) => (
            <tr key={med.id} style={{ borderBottom: "1px solid #ccc" }}>
              <td>{med.name}</td>
              <td>{med.quantity}</td>
              <td>{new Date(med.expiryDate).toLocaleDateString()}</td>
              <td>
                <Button variant="outlined" onClick={() => handleEditClick(med)}>Edit</Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Pagination */}
      <TablePagination
        component="div"
        count={sortedMedicines.length}
        page={medPage}
        onPageChange={(e, newPage) => setMedPage(newPage)}
        rowsPerPage={medRowsPerPage}
        onRowsPerPageChange={(e) => { setMedRowsPerPage(parseInt(e.target.value, 10)); setMedPage(0); }}
        rowsPerPageOptions={[4, 8, 12, 16]}
        sx={{ background: "#1e293b", color: "#e0f2fe" }}
      />

      {/* Low Stock / Expiring / Predicted */}
      <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", mb: 3 }}>
        <Paper sx={{ flex: 1, minWidth: 250, p: 2 }}>
          <Typography variant="h6" color="error">Low Stock Medicines 💊</Typography>
          <ul>{lowStock.map((m) => <li key={m.id}>{m.name} - {m.quantity} left</li>)}</ul>
        </Paper>
        <Paper sx={{ flex: 1, minWidth: 250, p: 2 }}>
          <Typography variant="h6" color="warning.main">Expiring Soon ⏰</Typography>
          <ul>{expiring.map((m) => <li key={m.id}>{m.name} - {new Date(m.expiryDate).toLocaleDateString()}</li>)}</ul>
        </Paper>
        <Paper sx={{ flex: 1, minWidth: 250, p: 2 }}>
          <Typography variant="h6" color="secondary">Predicted Low Stock (AI) ⚠️</Typography>
          <ul>{predictedLowStock.length === 0 ? <li>All medicines have enough stock</li> : predictedLowStock.map((m) => <li key={m.id}>{m.name} - {m.quantity} left (~{m.predictedDaysLeft} days)</li>)}</ul>
        </Paper>
      </Box>

      {/* Sales Table (unchanged) */}
      <Typography variant="h5" sx={{ mb: 2 }}>All Sales 📝</Typography>
      <Paper sx={{ maxHeight: 400, overflow: "auto" }}>
        {/* keep your existing Table structure here */}
      </Paper>

      {/* Dialogs */}
      <AddMedicineDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSave={handleSave} editMedicine={editMedicine} />
      {showSaleDialog && <RecordSaleDialog open={showSaleDialog} medicines={medicines} onSaleRecorded={() => { fetchData(); fetchSales(); }} onClose={() => setShowSaleDialog(false)} />}
    </Box>
  );
}