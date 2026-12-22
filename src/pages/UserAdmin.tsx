import { useEffect, useState } from "react";
import { Alert, Box, LinearProgress, MenuItem, TextField, Typography } from "@mui/material";
import AccountBar from "../components/auth/AccountBar";
import { Account, Role, subscribeToAccount } from "../firebase/auth";
import { fetchUsers, ForbiddenError, setUserRole, UserAccount } from "../firebase/user_service";
import { colors } from "../theme";
import { assignableRoles } from "../util/roles";

const roleLabels: Record<Role, string> = { user: "User", admin: "Admin", owner: "Owner" };

type LoadState = "loading" | "ready" | "forbidden" | "failed";

const UserAdmin = () => {
  // undefined until Firebase has restored any saved session
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [search, setSearch] = useState("");
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => subscribeToAccount(setAccount), []);

  const uid = account?.uid;
  useEffect(() => {
    setUsers([]);
    setError("");
    setLoadState("loading");
    if (!uid) return;
    let current = true;
    fetchUsers()
      .then((result) => {
        if (!current) return;
        setUsers(result);
        setLoadState("ready");
      })
      .catch((err) => {
        if (current) setLoadState(err instanceof ForbiddenError ? "forbidden" : "failed");
      });
    return () => { current = false; };
  }, [uid]);

  const myRole = users.find((user) => user.uid === uid)?.role ?? "user";
  const visibleUsers = users.filter((user) => user.email.toLowerCase().includes(search.trim().toLowerCase()));

  const handleRoleChange = async (user: UserAccount, role: Role) => {
    setError("");
    setSavingUid(user.uid);
    try {
      const updated = await setUserRole(user.uid, role);
      setUsers((all) => all.map((u) => (u.uid === updated.uid ? updated : u)));
    } catch (err) {
      setError(
        err instanceof ForbiddenError
          ? `You are not allowed to change the role of ${user.email}. Reload to see the current roles.`
          : `Could not change the role of ${user.email}. Try again.`
      );
    } finally {
      setSavingUid(null);
    }
  };

  return (
    <Box sx={{ backgroundColor: colors.pageBg, minHeight: "100vh" }}>
      <AccountBar />
      <Box sx={{ maxWidth: "640px", mx: "auto", px: { xs: "16px", sm: "20px" }, py: "24px", display: "flex", flexDirection: "column", gap: "12px" }}>
        <Typography component="h1" sx={{ fontSize: "24px", fontWeight: 800, color: colors.textPrimary }}>
          Manage users
        </Typography>

        {account === null && <Alert severity="info">Log in to manage users.</Alert>}
        {uid && loadState === "loading" && <LinearProgress color="inherit" />}
        {uid && loadState === "forbidden" && <Alert severity="warning">Only admins and owners can manage users.</Alert>}
        {uid && loadState === "failed" && <Alert severity="error">Could not load users. Reload the page to try again.</Alert>}

        {uid && loadState === "ready" && (
          <>
            <Typography sx={{ fontSize: "14px", color: colors.textMuted }}>
              {myRole === "owner" ? "You can give and remove any role." : "You can add and remove admins. Only owners can manage owners."}
            </Typography>
            <TextField label="Search by email" size="small" fullWidth value={search} onChange={(e) => setSearch(e.target.value)} />
            {error && <Alert severity="error">{error}</Alert>}
            {visibleUsers.length === 0 && (
              <Typography sx={{ fontSize: "14px", color: colors.textMuted }}>No users match your search.</Typography>
            )}
            {visibleUsers.map((user) => {
              const isMe = user.uid === uid;
              const roles = isMe ? [] : assignableRoles(myRole, user.role);
              return (
                <Box
                  key={user.uid}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    backgroundColor: colors.cardBg,
                    border: `1px solid ${colors.borderLight}`,
                    borderRadius: "10px",
                    padding: "12px 16px",
                    minHeight: "66px",
                  }}
                >
                  <Typography sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontSize: "15px", color: colors.textPrimary }}>
                    {user.email}{isMe && " (you)"}
                  </Typography>
                  {roles.length > 0 ? (
                    <TextField
                      select
                      size="small"
                      value={user.role}
                      disabled={savingUid !== null}
                      onChange={(e) => handleRoleChange(user, e.target.value as Role)}
                      slotProps={{ select: { SelectDisplayProps: { "aria-label": `Role for ${user.email}` } } }}
                      sx={{ width: "110px", flexShrink: 0 }}
                    >
                      {roles.map((role) => <MenuItem key={role} value={role}>{roleLabels[role]}</MenuItem>)}
                    </TextField>
                  ) : (
                    <Typography sx={{ width: "110px", pl: "14px", flexShrink: 0, fontSize: "14px", color: colors.textMuted }}>
                      {roleLabels[user.role]}
                    </Typography>
                  )}
                </Box>
              );
            })}
          </>
        )}
      </Box>
    </Box>
  );
};

export default UserAdmin;
