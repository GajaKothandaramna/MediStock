import { useState, useRef } from "react";
import { registerUser, checkEmailExists } from "../services/authService";
import { useNavigate } from "react-router-dom";
import medistockLogo from "../assets/medistock.jpg";
import {
  Grid,
  Box,
  TextField,
  Button,
  Typography,
  MenuItem,
  Paper,
  Snackbar,
  Alert,
} from "@mui/material";

function Register() {
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    country: "India",
    mobile: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error";
  }>({ open: false, message: "", severity: "success" });

  const navigate = useNavigate();

  const emailTimeout = useRef<NodeJS.Timeout | null>(null);

  // Email format validation
  const isValidEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  // Validate a single field
  const validateField = (name: string, value: string, updatedForm: any) => {
    let error = "";

    if (name === "username") {
      if (!value.trim()) {
        error = "Name is required";
      } else if (!/^[A-Za-z\s]+$/.test(value)) {
        error = "Name should contain only letters";
      }
    }

    if (name === "email") {
      if (!value.trim()) {
        error = "Email is required";
      } else if (!isValidEmail(value)) {
        error = "Invalid email format";
      }
    }

    if (name === "mobile") {
      if (!value.trim()) {
        error = "Mobile number is required";
      } else if (!/^\d{10}$/.test(value)) {
        error = "Mobile number must be exactly 10 digits";
      }
    }

    if (name === "password") {
      if (!value) {
        error = "Password is required";
      } else if (value.length < 6) {
        error = "Password must be at least 6 characters";
      }
    }

    if (name === "confirmPassword") {
      if (!value) {
        error = "Please confirm your password";
      } else if (value !== updatedForm.password) {
        error = "Passwords do not match";
      }
    }

    setErrors((prev) => ({
      ...prev,
      [name]: error,
    }));
  };

  // Handle input changes
  const handleChange = (e: any) => {
    const { name, value } = e.target;
    const updatedForm = { ...form, [name]: value };
    setForm(updatedForm);

    validateField(name, value, updatedForm);

    // Revalidate confirmPassword if password changes
    if (name === "password" && form.confirmPassword) {
      validateField("confirmPassword", form.confirmPassword, updatedForm);
    }

    // Live email check for existing email
    if (name === "email") {
      if (emailTimeout.current) clearTimeout(emailTimeout.current);

      emailTimeout.current = setTimeout(async () => {
        if (value && isValidEmail(value)) {
          try {
            const exists = await checkEmailExists(value);
            if (exists) {
              setErrors((prev) => ({
                ...prev,
                email: "Email already registered",
              }));
            } else {
              setErrors((prev) => ({
                ...prev,
                email: "",
              }));
            }
          } catch (err) {
            console.error("Error checking email:", err);
          }
        }
      }, 500); // 500ms debounce
    }
  };

  // Validate all fields on submit
  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!form.username.trim()) newErrors.username = "Name is required";
    if (!form.email.trim()) newErrors.email = "Email is required";
    else if (!isValidEmail(form.email)) newErrors.email = "Invalid email format";

    if (!form.mobile.trim()) newErrors.mobile = "Mobile number is required";
    else if (!/^\d{10}$/.test(form.mobile))
      newErrors.mobile = "Mobile number must be exactly 10 digits";

    if (!form.password) newErrors.password = "Password is required";
    else if (form.password.length < 6)
      newErrors.password = "Password must be at least 6 characters";

    if (!form.confirmPassword) newErrors.confirmPassword = "Please confirm your password";
    else if (form.password !== form.confirmPassword)
      newErrors.confirmPassword = "Passwords do not match";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit form
  const submit = async (e: any) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      await registerUser(form);
      setSnackbar({ open: true, message: "Registration successful", severity: "success" });
      setTimeout(() => navigate("/login"), 5000); //3000
    } catch (error: any) {
      const message = error.response?.data;
      if (message === "Email ID already registered") {
        setErrors((prev) => ({ ...prev, email: "Email ID already registered" }));
        setSnackbar({ open: true, message: "Email ID already registered", severity: "error" });
      } else if (message === "Passwords do not match") {
        setErrors((prev) => ({ ...prev, confirmPassword: "Passwords do not match" }));
        setSnackbar({ open: true, message: "Passwords do not match", severity: "error" });
      } else {
        setSnackbar({ open: true, message: message || "Registration failed", severity: "error" });
      }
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
        <Typography variant="h4" fontWeight="bold" mb={1}>
          Create an Account
        </Typography>
        <Typography color="text.secondary" mb={4}>
          Fill the details below to register.
        </Typography>

        <Box component="form" noValidate onSubmit={submit} sx={{ width: "100%", maxWidth: 400 }}>
          <TextField
            fullWidth
            label="Full Name"
            name="username"
            margin="normal"
            value={form.username}
            onChange={(e) => {
              const value = e.target.value;
              if (/^[A-Za-z\s]*$/.test(value)) handleChange(e);
            }}
            error={Boolean(errors.username)}
            helperText={errors.username}
          />

          <TextField
            fullWidth
            label="Email"
            name="email"
            margin="normal"
            value={form.email}
            onChange={handleChange}
            error={Boolean(errors.email)}
            helperText={errors.email}
          />

          <TextField
            fullWidth
            select
            label="Country"
            name="country"
            margin="normal"
            value={form.country}
            onChange={handleChange}
          >
            <MenuItem value="India">India</MenuItem>
            <MenuItem value="USA">USA</MenuItem>
            <MenuItem value="UK">UK</MenuItem>
          </TextField>

          <TextField
            fullWidth
            label="Mobile Number"
            name="mobile"
            margin="normal"
            value={form.mobile}
            onChange={(e) => {
              const value = e.target.value;
              if (/^\d{0,10}$/.test(value)) handleChange(e);
            }}
            error={Boolean(errors.mobile)}
            helperText={errors.mobile}
          />

          <TextField
            fullWidth
            label="Password"
            name="password"
            type="password"
            margin="normal"
            value={form.password}
            onChange={handleChange}
            error={Boolean(errors.password)}
            helperText={errors.password}
          />

          <TextField
            fullWidth
            label="Confirm Password"
            name="confirmPassword"
            type="password"
            margin="normal"
            value={form.confirmPassword}
            onChange={handleChange}
            error={Boolean(errors.confirmPassword)}
            helperText={errors.confirmPassword}
          />

          <Button
            fullWidth
            type="submit"
            variant="contained"
            sx={{ mt: 3, py: 1.5, background: "linear-gradient(90deg,#5a6df0,#4a63d8)" }}
          >
            Register
          </Button>

          <Typography fontWeight="small" mb={1} mt={4}>
            Already have an account?
          </Typography>

          <Typography
            fontWeight="small"
            mb={1}
            color="darkblue"
            sx={{ cursor: "pointer" }}
            onClick={() => navigate("/login")}
          >
            Login Page
          </Typography>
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
          <img src={medistockLogo} alt="MediStock Logo" style={{ display: "block" }} />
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

export default Register;