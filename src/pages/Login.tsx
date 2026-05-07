import React, { useState, useContext, type FormEvent, useEffect } from "react";
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  TextField,
  Typography,
  InputAdornment,
  IconButton,
  Divider,
  Snackbar,
  Alert
} from "@mui/material";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import { loginUser } from "../services/authService";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { Link as RouterLink } from "react-router-dom";
import { checkUsernameExists } from "../services/authService";

function Login() {
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepLoggedIn, setKeepLoggedIn] = useState(false);
  const [errors, setErrors] = useState({ username: "", password: "" });

  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState<"error" | "success">("error");

  const [checkingUser, setCheckingUser] = useState(false);
  const [userExists, setUserExists] = useState<boolean | null>(null);

  const auth = useContext(AuthContext);
  const navigate = useNavigate();

  if (!auth) throw new Error("AuthContext missing. Wrap your app with AuthProvider.");
  const { login } = auth;

  const handleTogglePassword = () => setShowPassword((show) => !show);

  const handleSnackbarClose = () => setSnackbarOpen(false);

  const validate = () => {
    let tempErrors = { username: "", password: "" };
    let isValid = true;

    if (!username.trim()) {
      tempErrors.username = "Username is required";
      isValid = false;
    }

    if (!password.trim()) {
      tempErrors.password = "Password is required";
      isValid = false;
    } else if (password.length < 4) {
      tempErrors.password = "Password must be at least 4 characters";
      isValid = false;
    }

    setErrors(tempErrors);
    return isValid;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;
if (!validate() || userExists === false) return;
    try {
      const res = await loginUser({ username, password });
      login(res.token);
      localStorage.setItem("username", username);
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Login failed:", error.response?.data || error.message);
      setSnackbarMessage("Invalid username or password");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    }
  };
  const [touched, setTouched] = useState({ username: false, password: false });
  
  const handleUsernameChange = (value: string) => {
    setUsername(value);
    setTouched((prev) => ({ ...prev, username: true }));

    if (!value.trim()) {
    setErrors((prev) => ({ ...prev, username: "Username is required" }));
    setUserExists(null);
    return;
  }
   setErrors((prev) => ({ ...prev, username: "" }));
    
  };
    // let error = "";
    // if (!value.trim()) error = "Username is required";
    // setErrors((prev) => ({ ...prev, username: error }));

    useEffect(() => {
  if (!username.trim()) return;

  const timer = setTimeout(async () => {
    setCheckingUser(true);

    try {
      const exists = await checkUsernameExists(username);
      setUserExists(exists);

      if (!exists) {
        setErrors((prev) => ({
          ...prev,
          username: "Username does not exist",
        }));
      } else {
        setErrors((prev) => ({ ...prev, username: "" }));
      }
    } catch  (err) {
      console.error(err);
      setErrors((prev) => ({
        ...prev,
        username: "usernmae is invalid",
      }));
    } finally {
      setCheckingUser(false);
    }
  }, 500); // debounce delay

  return () => clearTimeout(timer); // cleanup
}, [username]);

  const handlePasswordChange = (value: string) => {
    setPassword(value);

    let error = "";
    if (!value.trim()) {
      error = "Password is required";
    } else if (value.length < 4) {
      error = "Password must be at least 4 characters";
    }

    setErrors((prev) => ({ ...prev, password: error }));
  };
  return (
    <Box sx={{ display: "flex", minHeight: "100vh", background: "#0a1628", fontFamily: "'Sora', sans-serif" }}>
     
      <Box sx={{ flex: 1.1, display: "flex", flexDirection: "column", justifyContent: "center", px: { xs: 4, md: 10 }, color: "white" }}>
        <Typography variant="h2" sx={{ fontWeight: 700, mb: 2 }}>
          Smart Pharmacy <Box component="span" sx={{ color: "#14b8a6" }}>Inventory</Box>
        </Typography>
        <Typography sx={{ color: "#94a3b8", maxWidth: 420 }}>
          Real-time stock tracking, expiry alerts, and AI-powered insights for modern pharmacies.
        </Typography>
        <Box sx={{ mt: 4 }}>
          <Typography sx={{ color: "#94a3b8", mb: 1 }}>• Automatic low-stock alerts</Typography>
          <Typography sx={{ color: "#94a3b8", mb: 1 }}>• Medicine expiry monitoring</Typography>
          <Typography sx={{ color: "#94a3b8", mb: 1 }}>• AI demand prediction</Typography>
          <Typography sx={{ color: "#94a3b8" }}>• Monthly sales analytics</Typography>
        </Box>
      </Box>

      
      <Box sx={{ flex: 0.9, display: "flex", alignItems: "center", justifyContent: "center", px: 3 }}>
        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{ width: "100%", maxWidth: 420, background: "rgba(15,32,64,0.75)", border: "1px solid rgba(20,184,166,0.2)", borderRadius: "20px", p: 5, backdropFilter: "blur(20px)" }}
        >
          <Typography variant="h4" sx={{ mb: 1, color: "#e0f2fe" }}>Welcome back 👋</Typography>
          <Typography sx={{ color: "#94a3b8", mb: 3 }}>Sign in to MediStock</Typography>

          <TextField
            fullWidth
            label="Username"
            margin="normal"
            value={username}
            // onChange={(e) => setUsername(e.target.value)}
            onChange={(e) => handleUsernameChange(e.target.value)}
           // error={Boolean(errors.username)}
           // helperText={errors.username}
             error={touched.username && Boolean(errors.username)}
            //helperText={touched.username ? errors.username : ""}
            helperText={ checkingUser  ? "Checking username..."   : touched.username  ? errors.username : ""  }
            InputLabelProps={{ style: { color: "#94a3b8" } }}
            InputProps={{  style: { color: "#94a3b8" },   endAdornment: (
                <InputAdornment position="end">
                  {checkingUser && "⏳"}
                  {!checkingUser && userExists === true }  
                  {!checkingUser && userExists === false }   
                </InputAdornment>
              ),
            }}
          />

          <TextField
            fullWidth
            label="Password"
            type={showPassword ? "text" : "password"}
            margin="normal"
            value={password}
            //onChange={(e) => setPassword(e.target.value)}
            onChange={(e) => handlePasswordChange(e.target.value)}
            error={Boolean(errors.password)}
            helperText={errors.password}
            InputLabelProps={{ style: { color: "#94a3b8" } }}
            InputProps={{
              style: { color: "#94a3b8" },
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={handleTogglePassword}>
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }}
          />

          <FormControlLabel
            control={<Checkbox checked={keepLoggedIn} onChange={(e) => setKeepLoggedIn(e.target.checked)} />}
            label="Keep me logged in"
            sx={{ mt: 1, color: "#94a3b8" }}
          />

          <Button
            type="submit"
            variant="contained"
            fullWidth
            sx={{ mt: 2, py: 1.5, background: "#14b8a6", "&:hover": { background: "#0d9488" } }}
             disabled={
    !username ||
    !password ||
    Boolean(errors.username) ||
    Boolean(errors.password) ||
    userExists === false ||
    checkingUser
  }
          >
            Sign In
          </Button>

          <Divider sx={{ my: 3, borderColor: "#1e293b" }}>or</Divider>

          <Typography variant="body2" sx={{ color: "#94a3b8" }}>
            Reset your password?{" "}
            <RouterLink to="/forgot-password" style={{ color: "#14b8a6" }}>Forgot Password</RouterLink>
          </Typography>

          <Typography variant="body2" sx={{ mt: 1, color: "#94a3b8" }}>
            New user?{" "}
            <RouterLink to="/register" style={{ color: "#14b8a6" }}>Register</RouterLink>
          </Typography>
        </Box>
      </Box>

      
      <Snackbar open={snackbarOpen} autoHideDuration={4000} 
      onClose={handleSnackbarClose} anchorOrigin={{ vertical: "top", horizontal: "center" }}>
        <Alert onClose={handleSnackbarClose} 
        severity={snackbarSeverity} sx={{ width: "100%" }}>
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default Login;