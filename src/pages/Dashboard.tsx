import React, { useState } from "react";
import {
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Badge,
  Avatar,
  Grid,
  Paper,
  Button,
  Chip,
  LinearProgress,
  ToggleButtonGroup,
  ToggleButton,
  Divider,
  Collapse,
  Card,
  CardContent,
} from "@mui/material";

import DashboardIcon from "@mui/icons-material/Dashboard";
import InventoryIcon from "@mui/icons-material/Inventory";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import MedicationIcon from "@mui/icons-material/Medication";
import WarningIcon from "@mui/icons-material/Warning";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import InsertChartIcon from "@mui/icons-material/InsertChart";
import InsightsIcon from "@mui/icons-material/Insights";
import HistoryIcon from "@mui/icons-material/History";
import LogoutIcon from "@mui/icons-material/Logout";
import { useNavigate } from "react-router-dom";
import NotificationsIcon from "@mui/icons-material/Notifications";
import DownloadIcon from "@mui/icons-material/Download";
import StatCard from "../components/StatCard";

const sampleMedicines = [
  {
    id: 1,
    name: "Paracetamol 500mg",
    quantity: 100,
    threshold: 20,
    expiryDate: "2026-02-20",
    category: "Analgesic",
  },
  {
    id: 2,
    name: "Amoxicillin 250mg",
    quantity: 5,
    threshold: 10,
    expiryDate: "2026-06-14",
    category: "Antibiotic",
  },
  {
    id: 3,
    name: "Cough Syrup",
    quantity: 40,
    threshold: 15,
    expiryDate: "2026-03-26",
    category: "Cold & Flu",
  },
];

export default function Dashboard() {
  const [selectedMenu, setSelectedMenu] = useState("dashboard");
  const [filter, setFilter] = useState("all");

  const [openMain, setOpenMain] = useState(true);
  const [openAlerts, setOpenAlerts] = useState(false);
  const [openReports, setOpenReports] = useState(false);
  const [openSettings, setOpenSettings] = useState(false);

  const navigate = useNavigate();
  const username = localStorage.getItem("username");

  const [search, setSearch] = useState("");

  //onchange={(e) => setSearch(e.target.value)}

  const handleMenuClick = (menu: string) => setSelectedMenu(menu);

  const handleFilter = (_: any, newFilter: string | null) => {
    if (newFilter !== null) setFilter(newFilter);
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const filteredMeds = sampleMedicines.filter((m) => {
    const expiryDays =
      (new Date(m.expiryDate).getTime() - Date.now()) /
      (1000 * 60 * 60 * 24);

    if (filter === "expiring") return expiryDays <= 30;
    if (filter === "low") return m.quantity <= m.threshold;
    if (filter === "inStock") return m.quantity > m.threshold;
    return true;
  });

  const cardData = [
    {
      icon: <MedicationIcon sx={{ color: "#3b82f6" }} />,
      title: "248",
      subtitle: "Total Medicines",
      change: "+4.2%",
      changeColor: "#22c55e",
    },
    {
      icon: <WarningIcon sx={{ color: "#facc15" }} />,
      title: "8",
      subtitle: "Expiry Alerts",
      change: "3 new",
      changeColor: "#ef4444",
    },
    {
      icon: <ErrorOutlineIcon sx={{ color: "#ef4444" }} />,
      title: "5",
      subtitle: "Low Stock",
      change: "same",
      changeColor: "#64748b",
    },
    {
      icon: <MonetizationOnIcon sx={{ color: "#22c55e" }} />,
      title: "142",
      subtitle: "Sold Today",
      change: "+12%",
      changeColor: "#22c55e",
    },
  ];

  return (
    <Box sx={{ display: "flex", height: "100vh", bgcolor: "#234081", color: "#e0f2fe" }}>
      
      {/* SIDEBAR */}
      <Box sx={{ width: 260, px: 2, py: 3 }}>
        <Typography variant="h6" sx={{ color: "#031838", mb: 3 , fontWeight: "bold"}}>
          MediStock
        </Typography>

      <List sx={{ color: "#e0f2fe" }}>
  
      {/* MAIN */}
      <ListItemButton onClick={() => setOpenMain(!openMain)}>
        <ListItemText primary="Main" primaryTypographyProps={{ fontWeight: "bold" }} />
      </ListItemButton>
      <Collapse in={openMain}>
        <List component="div" disablePadding>

          <ListItemButton
            selected={selectedMenu === "dashboard"}
            onClick={() => handleMenuClick("dashboard")}
            sx={{ pl: 4 }}
          >
            <ListItemIcon sx={{ color: "#3b82f6" }}>
              <DashboardIcon />
            </ListItemIcon>
            <ListItemText primary="Dashboard" />
          </ListItemButton>

          <ListItemButton
            selected={selectedMenu === "inventory"}
            onClick={() => handleMenuClick("inventory")}
            sx={{ pl: 4 }}
          >
            <ListItemIcon sx={{ color: "#ef4444" }}>
              <InventoryIcon />
            </ListItemIcon>
            <ListItemText primary="Inventory" />
          </ListItemButton>

          <ListItemButton
            selected={selectedMenu === "recordsale"}
            onClick={() => handleMenuClick("recordsale")}
            sx={{ pl: 4 }}
          >
            <ListItemIcon sx={{ color: "#22c55e" }}>
              <ShoppingCartIcon />
            </ListItemIcon>
            <ListItemText primary="Record Sale" />
          </ListItemButton>

        </List>
      </Collapse>

      <Divider sx={{ my: 1, borderColor: "#334155" }} />

      {/* ALERTS */}
      <ListItemButton onClick={() => setOpenAlerts(!openAlerts)}>
        <ListItemText primary="Alerts" primaryTypographyProps={{ fontWeight: "bold" }} />
      </ListItemButton>
      <Collapse in={openAlerts}>
        <List component="div" disablePadding>

          <ListItemButton
            selected={selectedMenu === "lowstock"}
            onClick={() => handleMenuClick("lowstock")}
            sx={{ pl: 4 }}
          >
            <ListItemIcon sx={{ color: "#f87171" }}>
              <Badge badgeContent={5} color="error">
                <ShoppingCartIcon />
              </Badge>
            </ListItemIcon>
            <ListItemText primary="Low Stock" />
          </ListItemButton>

          <ListItemButton
            selected={selectedMenu === "expiryalerts"}
            onClick={() => handleMenuClick("expiryalerts")}
            sx={{ pl: 4 }}
          >
            <ListItemIcon sx={{ color: "#facc15" }}>
              <Badge badgeContent={8} color="warning">
                <WarningAmberIcon />
              </Badge>
            </ListItemIcon>
            <ListItemText primary="Expiry Alerts" />
          </ListItemButton>

        </List>
      </Collapse>

      <Divider sx={{ my: 1, borderColor: "#334155" }} />

      {/* REPORTS */}
      <ListItemButton onClick={() => setOpenReports(!openReports)}>
        <ListItemText primary="Reports" primaryTypographyProps={{ fontWeight: "bold" }} />
      </ListItemButton>
      <Collapse in={openReports}>
        <List component="div" disablePadding>

          <ListItemButton
            selected={selectedMenu === "weeklysummary"}
            onClick={() => handleMenuClick("weeklysummary")}
            sx={{ pl: 4 }}
          >
            <ListItemIcon sx={{ color: "#3b82f6" }}>
              <InsertChartIcon />
            </ListItemIcon>
            <ListItemText primary="Weekly Summary" />
          </ListItemButton>

          <ListItemButton
            selected={selectedMenu === "aiinsights"}
            onClick={() => handleMenuClick("aiinsights")}
            sx={{ pl: 4 }}
          >
            <ListItemIcon sx={{ color: "#22c55e" }}>
              <InsightsIcon />
            </ListItemIcon>
            <ListItemText primary="AI Insights" />
          </ListItemButton>

          <ListItemButton
            selected={selectedMenu === "saleshistory"}
            onClick={() => handleMenuClick("saleshistory")}
            sx={{ pl: 4 }}
          >
            <ListItemIcon sx={{ color: "#ef4444" }}>
              <HistoryIcon />
            </ListItemIcon>
            <ListItemText primary="Sales History" />
          </ListItemButton>

        </List>
      </Collapse>

      <Divider sx={{ my: 1, borderColor: "#334155" }} />

      {/* SETTINGS */}
      <ListItemButton onClick={() => setOpenSettings(!openSettings)}>
        <ListItemText primary="Settings" primaryTypographyProps={{ fontWeight: "bold" }} />
      </ListItemButton>
      <Collapse in={openSettings}>
        <List component="div" disablePadding>

          <ListItemButton onClick={handleLogout} sx={{ pl: 4 }}>
            <ListItemIcon sx={{ color: "#ef4444" }}>
              <LogoutIcon />
            </ListItemIcon>
            <ListItemText primary="Logout" />
          </ListItemButton>

        </List>
      </Collapse>

    </List>

        {/* USER */}
        <Box sx={{ mt: 4 }}>
          <Avatar />
          <Typography>Dr. {username}</Typography>
        </Box>
      </Box>

      {/* MAIN CONTENT */}
      <Box sx={{ flex: 1, p: 3, overflowY: "auto" }}>
        <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 3,
              flexWrap: "wrap",
              gap: 2,
            }}
          >
            {/* LEFT: TITLE */}
            <Box>
              <Typography variant="h5" sx={{ fontWeight: "bold", color: "#e0f2fe" }}>
                Dashboard Overview
              </Typography>
              <Typography variant="body2" sx={{ color: "#94a3b8" }}>
                Wednesday, 11 Mar 2026 
              </Typography>
            </Box>

            {/* RIGHT SIDE */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              
              {/* SEARCH BAR */}
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  bgcolor: "#1e293b",
                  px: 2,
                  py: 1,
                  borderRadius: 3,
                  width: 250,
                }}
              >
                <input
                  type="text"
                  placeholder="Search medicines..."
                  style={{
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    color: "#e0f2fe",
                    width: "100%",
                  }}
                />
              </Box>

              {/* NOTIFICATION ICON */}
              <Box
                sx={{
                  bgcolor: "#1e293b",
                  p: 1.2,
                  borderRadius: 2,
                  cursor: "pointer",
                }}
              >
                {/* 🔔 */}
                <NotificationsIcon sx={{ color: "#e0f2fe" }} />
              </Box>

              {/* DOWNLOAD ICON */}
              {/* <Box
                sx={{
                  bgcolor: "#1e293b",
                  p: 1.2,
                  borderRadius: 2,
                  cursor: "pointer",
                }}
              >
                 ⬇️ 
                <DownloadIcon sx={{ color: "#e0f2fe" }} />
              </Box> */}

              {/* ADD BUTTON */}
              <Button
                variant="contained"
                sx={{
                  bgcolor: "#14b8a6",
                  borderRadius: 3,
                  textTransform: "none",
                  fontWeight: "bold",
                  px: 3,
                  "&:hover": { bgcolor: "#0d9488" },
                  }}
                  onClick={() => navigate("/add-medicine")}
              >
                + Add Medicine
              </Button>
            </Box>
          </Box>
        {/* CARDS */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          {cardData.map((c, i) => (
            <Grid item xs={12} sm={6} md={3} key={i}>
              <Paper sx={{ p: 2, bgcolor: "#1e293b" }}>
                {c.icon}
                <Typography variant="h5">{c.title}</Typography>
                <Typography>{c.subtitle}</Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>     

         <CardContent>
        {/* Header */}
        <Box display="flex" justifyContent="space-between" mb={3}>
          <Typography variant="h6">Medicine Inventory</Typography>
          <Button variant="outlined" sx={{ color: "#22c55e", borderColor: "#22c55e" }}>
            View All →
          </Button>
        </Box>

        
        {/* Filters */}
        <Box mb={3}>
          <Chip label="All" sx={{ mr: 1, bgcolor: "#1e293b", color: "white" }} />
          <Chip label="Expiring Soon" sx={{ mr: 1 }} />
          <Chip label="Low Stock" sx={{ mr: 1 }} />
          <Chip label="In Stock" />
        </Box>
        </CardContent>

      </Box>
    </Box>
  );
}



