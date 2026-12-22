import { useEffect, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import { Account, logOut, subscribeToAccount } from "../../firebase/auth";
import { persistUser } from "../../store/match/reducer";
import { useAppDispatch } from "../../store/store";
import { colors } from "../../theme";
import AuthDialog from "./AuthDialog";

const AccountBar = () => {
  const dispatch = useAppDispatch();
  // undefined until Firebase has restored any saved session
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => subscribeToAccount(setAccount), []);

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
        gap: "12px",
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
          <Button size="small" onClick={handleLogOut} sx={{ color: colors.textPrimary, textTransform: "none", flexShrink: 0 }}>
            Log out
          </Button>
        </>
      )}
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
