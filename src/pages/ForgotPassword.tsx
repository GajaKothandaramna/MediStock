import { useState } from "react";
import {
  Grid,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Snackbar,
  Alert,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import medistockLogo from "../assets/medistock.jpg";
import { forgotPassword, verifyOtp, resetPassword } from "../services/authService";

function ForgotPassword() {
  const [step, setStep] = useState<"email" | "otp" | "reset">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [emailError, setEmailError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [mobile, setMobile] = useState("");
  const [mobileError, setMobileError] = useState("");

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error";
  }>({ open: false, message: "", severity: "success" });

  const navigate = useNavigate();

  const validatePassword = () => {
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

  const validateMobile = () => {
    if (!mobile) {
      setMobileError("Mobile number is required");
      return false;
    }
    if (!/^\d{10}$/.test(mobile)) {
      setMobileError("Enter a valid 10-digit mobile number");
      return false;
    }
    setMobileError("");
    return true;
  };
  const validateEmail = () => {
    if (!email) {
      setEmailError("Email is required");
      return false;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      setEmailError("Enter a valid email address");
      return false;
    }

    setEmailError("");
    return true;
  };

  const validateOtp = () => {
    if (!otp) {
      setOtpError("OTP is required");
      return false;
    }
    if (!/^\d{6}$/.test(otp)) {
      setOtpError("OTP must be 6 digits");
      return false;
    }
    setOtpError("");
    return true;
  };

  // 🔹 Handlers with Snackbar otp in email only
  // const handleSendOtp = async () => {
  //   if (!email || !validateEmail()) return;

  //   try {
  //     const res = await forgotPassword(email);
  //     setSnackbar({ open: true, message: res || "OTP sent successfully", severity: "success" });
  //     setStep("otp");
  //   } catch (err: any) {
  //     console.error(err);
  //     setSnackbar({ open: true, message: err.response?.data || "Failed to send OTP", severity: "error" });
  //   }
  // };

  const handleSendOtp = async () => {
    const isEmailValid = validateEmail();
    const isMobileValid = validateMobile();
    if (!isEmailValid || !isMobileValid) return;

    try {
      const res = await forgotPassword(email, mobile); // 👈 pass both to your service
      setSnackbar({ open: true, message: res || "OTP sent to email and mobile", severity: "success" });
      setStep("otp");
    } catch (err: any) {
      setSnackbar({ open: true, message: err.response?.data || "Failed to send OTP", severity: "error" });
    }
  };
 
  const handleVerifyOtp = async () => {
    if ( !validateOtp()) return;

    try {
      const res = await verifyOtp(email, otp);
      setSnackbar({ open: true, message: res || "OTP verification successful", severity: "success" });
      if (res === "OTP verified successfully") setStep("reset");
    } catch (err: any) {
      console.error(err);
      setSnackbar({ open: true, message: err.response?.data || "OTP verification failed", severity: "error" });
    }
  };

  const handleResetPassword = async () => {
    if (!validatePassword()) return;

    try {
      const res = await resetPassword(email, newPassword);
      setSnackbar({ open: true, message: res || "Password reset successful", severity: "success" });
      setTimeout(() => navigate("/login"), 5000);
    } catch (err: any) {
      console.error(err);
      setSnackbar({ open: true, message: err.response?.data || "Failed to reset password", severity: "error" });
    }
  };

  const renderForm = () => {
    switch (step) {
      case "email":
        return (
          <>
           <TextField
              fullWidth
              label="Email Address"
              margin="normal"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setEmailError(""); }}
              error={!!emailError}
              helperText={emailError}
            />
            <TextField
                fullWidth
                label="Mobile Number"
                margin="normal"
                value={mobile}
                inputProps={{ maxLength: 10 }}
                onChange={(e) => { setMobile(e.target.value); setMobileError(""); }}
                error={!!mobileError}
                helperText={mobileError}
              />
           
            <Button fullWidth variant="contained" sx={{ mt: 2 }} onClick={handleSendOtp}>
              Send OTP
            </Button>
          </>
        );
      case "otp":
        return (
          <>
            <TextField
              fullWidth
              label="Enter OTP"
              margin="normal"
              value={otp}
              onChange={(e) => { setOtp(e.target.value); setOtpError(""); }}
              error={!!otpError}
              helperText={otpError}
            />
            <Button fullWidth variant="contained" sx={{ mt: 2 }} onClick={handleVerifyOtp}>
              Verify OTP
            </Button>
          </>
        );
      case "reset":
        return (
          <>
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
            <Button fullWidth variant="contained" sx={{ mt: 2 }} onClick={handleResetPassword}>
              Reset Password
            </Button>
          </>
        );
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
          {step === "email" && "Forgot Password"}
          {step === "otp" && "Verify OTP"}
          {step === "reset" && "Reset Password"}
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={3}>
          {/* {step === "email" && "Enter your registered email to receive an OTP."} */}
          {step === "email" && "Enter your registered email and mobile number to receive OTP on both."}
          {step === "otp" && "Enter the OTP sent to your email and mobile number."}
          {step === "reset" && "Enter your new password below."}
        </Typography>

        <Box sx={{ width: "100%", maxWidth: 400 }}>{renderForm()}</Box>

        <Box display="flex" alignItems="center" gap={1} sx={{ mt: 4 }}>
          <Typography variant="body2">Remember your password?</Typography>
          <Typography
            variant="body2"
            fontWeight="small"
            color="darkblue"
            sx={{ cursor: "pointer" }}
            onClick={() => navigate("/login")}
          >
            Login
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

export default ForgotPassword;