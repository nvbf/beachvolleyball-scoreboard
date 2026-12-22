import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Box, Button, Typography } from "@mui/material";
import { Account, getRole, logOut, subscribeToAccount } from "../../firebase/auth";
import { persistUser } from "../../store/match/reducer";
import { useAppDispatch } from "../../store/store";
import { colors } from "../../theme";
import AuthDialog from "./AuthDialog";
import ChangePasswordDialog from "./ChangePasswordDialog";

const linkButtonSx = { color: colors.textPrimary, textTransform: "none", flexShrink: 0 } as const;

const AccountBar = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // undefined until Firebase has restored any saved session
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [canAdminister, setCanAdminister] = useState(false);

  useEffect(() => subscribeToAccount(setAccount), []);

  const uid = account?.uid;
  useEffect(() => {
    setCanAdminister(false);
    if (!uid) return;
    let current = true;
    getRole()
      .then((role) => { if (current) setCanAdminister(role !== "user"); })
      .catch((error) => console.error("Error when reading role:", error));
    return () => { current = false; };
  }, [uid]);

  // The match store caches the uid; clear it so the next match picks up the new user.
  const resetMatchUser = () => dispatch(persistUser(""));

  const handleLogOut = async () => {
    try {
      await logOut();
      resetMatchUser();
    } catch (error) {
      console.error("Error when logging out:", error);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "68px",
        px: { xs: "16px", sm: "20px" },
        py: "12px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexWrap: "wrap",
        columnGap: "12px",
        borderBottom: `1px solid ${colors.borderLight}`,
      }}
    >
      {account === null && (
        <Button
          variant="contained"
          size="large"
          onClick={() => setDialogOpen(true)}
          sx={{
            backgroundColor: colors.headerBg,
            color: colors.headerText,
            textTransform: "none",
            fontWeight: 600,
            width: "100%",
            maxWidth: "340px",
            "&:hover": { backgroundColor: colors.textPrimary },
          }}
        >
          Log in
        </Button>
      )}
      {account && (
        <>
          <Typography noWrap sx={{ fontSize: "14px", color: colors.textMuted, minWidth: 0 }}>
            Logged in as {account.email}
          </Typography>
          <Box sx={{ display: "flex", gap: "4px" }}>
            {canAdminister && pathname !== "/admin" && (
              <Button size="small" onClick={() => navigate("/admin")} sx={linkButtonSx}>Manage users</Button>
            )}
            <Button size="small" onClick={() => setPasswordDialogOpen(true)} sx={linkButtonSx}>Change password</Button>
            <Button size="small" onClick={handleLogOut} sx={linkButtonSx}>Log out</Button>
          </Box>
        </>
      )}
      {account && passwordDialogOpen && <ChangePasswordDialog onClose={() => setPasswordDialogOpen(false)} />}
      {dialogOpen && (
        <AuthDialog
          onClose={() => setDialogOpen(false)}
          onAuthenticated={() => {
            resetMatchUser();
            setDialogOpen(false);
          }}
        />
      )}
    </Box>
  );
};

export default AccountBar;
