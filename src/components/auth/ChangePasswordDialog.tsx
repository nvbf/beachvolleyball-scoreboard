import React, { useState } from "react";
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, TextField } from "@mui/material";
import { authErrorMessage, changePassword } from "../../firebase/auth";

const changePasswordErrorMessage = (error: unknown): string => {
  const code = (error as { code?: string } | null)?.code;
  return code === "auth/invalid-credential" || code === "auth/wrong-password"
    ? "Your current password is wrong."
    : authErrorMessage(error);
};

const ChangePasswordDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [repeatedPassword, setRepeatedPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== repeatedPassword) {
      setError("The new passwords don't match.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
      setDone(true);
    } catch (err) {
      setError(changePasswordErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open onClose={submitting ? undefined : onClose} fullWidth maxWidth="xs" aria-labelledby="password-dialog-title">
      <DialogTitle id="password-dialog-title">Change password</DialogTitle>
      <DialogContent>
        {done ? (
          <Box sx={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <Alert severity="success">Your password is changed.</Alert>
            <Button variant="contained" onClick={onClose}>Close</Button>
          </Box>
        ) : (
          <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", gap: "16px", pt: "8px" }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Current password"
              type="password"
              autoComplete="current-password"
              autoFocus
              required
              fullWidth
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <TextField
              label="New password"
              type="password"
              autoComplete="new-password"
              helperText="At least 6 characters"
              required
              fullWidth
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <TextField
              label="Repeat new password"
              type="password"
              autoComplete="new-password"
              required
              fullWidth
              value={repeatedPassword}
              onChange={(e) => setRepeatedPassword(e.target.value)}
            />
            <Button type="submit" variant="contained" size="large" disabled={submitting}>Change password</Button>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ChangePasswordDialog;
