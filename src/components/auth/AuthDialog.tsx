import React, { useState } from "react";
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, TextField } from "@mui/material";
import { authErrorMessage, logIn, register, resetPassword } from "../../firebase/auth";

type Mode = "login" | "register" | "reset";

const labels: Record<Mode, { title: string; submit: string }> = {
  login: { title: "Log in", submit: "Log in" },
  register: { title: "Create account", submit: "Create account" },
  reset: { title: "Reset password", submit: "Send reset link" },
};

interface AuthDialogProps {
  onClose: () => void;
  onAuthenticated: () => void;
}

const AuthDialog: React.FC<AuthDialogProps> = ({ onClose, onAuthenticated }) => {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    setResetSent(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResetSent(false);
    setSubmitting(true);
    try {
      if (mode === "reset") {
        await resetPassword(email.trim());
        setResetSent(true);
        return;
      }
      await (mode === "login" ? logIn : register)(email.trim(), password);
      onAuthenticated();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onClose={submitting ? undefined : onClose} fullWidth maxWidth="xs" aria-labelledby="auth-dialog-title">
      <DialogTitle id="auth-dialog-title">{labels[mode].title}</DialogTitle>
      <DialogContent>
        <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", gap: "16px", pt: "8px" }}>
          {error && <Alert severity="error">{error}</Alert>}
          {resetSent && <Alert severity="success">If that email has an account, a reset link is on its way.</Alert>}
          <TextField
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            autoFocus
            required
            fullWidth
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {mode !== "reset" && (
            <TextField
              label="Password"
              type="password"
              name="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              helperText={mode === "register" ? "At least 6 characters" : undefined}
              required
              fullWidth
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
          <Button type="submit" variant="contained" size="large" disabled={submitting}>
            {labels[mode].submit}
          </Button>
          <Box sx={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
            {mode === "login" ? (
              <>
                <Button size="small" disabled={submitting} onClick={() => switchMode("register")}>Create account</Button>
                <Button size="small" disabled={submitting} onClick={() => switchMode("reset")}>Forgot password?</Button>
              </>
            ) : (
              <Button size="small" disabled={submitting} onClick={() => switchMode("login")}>Back to log in</Button>
            )}
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default AuthDialog;
