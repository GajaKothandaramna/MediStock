import { useState } from "react";
import {
  Grid,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Snackbar,
  Alert
} from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import { resetPassword } from "../services/authService";
import medistockLogo from "../assets/medistock.jpg";

function ResetPassword() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error";
  }>({ open: false, message: "", severity: "success" });

  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;

  if (!email) {
    navigate("/forgot-password");
  }

  const validate = () => {
    const newErrors: { [key: string]: string } = {};
    if (!newPassword) newErrors.newPassword = "New password is required";
    else if (newPassword.length < 6)
      newErrors.newPassword = "Password must be at least 6 characters";

    if (!confirmPassword) newErrors.confirmPassword = "Please confirm your password";
    else if (newPassword !== confirmPassword)
      newErrors.confirmPassword = "Passwords do not match";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const res = await resetPassword(email, newPassword);
 
      setSnackbar({ open: true, message: res || "Password reset successful", severity: "success" });
      setTimeout(() => navigate("/login"), 5000); // redirect after 1 sec
    } catch (err: any) {
      console.error(err);
     
      setSnackbar({ open: true, message: err.response?.data || "Failed to reset password", severity: "error" });
    }
  };

  return (
    <Grid container sx={{ height: "100vh" }}>
      
      <Grid
        item
        xs={12}
        md={6}
        component={Paper}
        elevation={0}
        square
        sx={{ display: "flex", flexDirection: "column", justifyContent: "center", px: 6 }}
      >
        <Typography variant="h5" fontWeight="bold" mb={2}>
          Reset Password
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={3}>
          Enter your new password below.
        </Typography>

        <Box component="form" onSubmit={handleSubmit} sx={{ width: "100%", maxWidth: 400 }}>
          <TextField
            fullWidth
            label="New Password"
            type="password"
            margin="normal"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={!!errors.newPassword}
            helperText={errors.newPassword}
          />

          <TextField
            fullWidth
            label="Confirm Password"
            type="password"
            margin="normal"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={!!errors.confirmPassword}
            helperText={errors.confirmPassword}
          />

          <Button
            fullWidth
            type="submit"
            variant="contained"
            sx={{ mt: 3, py: 1.5, background: "linear-gradient(90deg,#5a6df0,#4a63d8)" }}
          >
            Reset Password
          </Button>
        </Box>
      </Grid>

      <Grid
        item
        xs={false}
        md={6}
        sx={{
          backgroundColor: "#121858",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          px: 4,
        }}
      >
        <Paper
          elevation={4}
          sx={{
            p: 3,
            borderRadius: 3,
            backgroundColor: "transparent",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            mb: 2,
          }}
        >
          <img src={medistockLogo} alt="MediStock Logo" width="auto" height="auto" />
        </Paper>
        <Typography variant="h6" sx={{ opacity: 0.8, color: "white" }}>
          MediStock: Pharmacy Inventory
        </Typography>
      </Grid>

    
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Grid>
  );
}

export default ResetPassword;