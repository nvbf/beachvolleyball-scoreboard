import React, { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { ContentCopy, OpenInNew } from "@mui/icons-material";
import { db } from "../../firebase/firebase-config";
import { colors } from "../../theme";

export const DEFAULT_OVERLAY_WIDTH = 1920;
export const DEFAULT_OVERLAY_HEIGHT = 1080;
const UPCOMING_DAYS = 5;

const RESOLUTION_PRESETS = [
  { label: "720p", width: 1280, height: 720 },
  { label: "1080p", width: 1920, height: 1080 },
  { label: "4K", width: 3840, height: 2160 },
];

interface TournamentOption {
  slug: string;
  name: string;
  startDate: string;
  endDate: string;
}

const startOfDay = (value: string | Date): Date => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

/** Tournaments that are ongoing today or start within the next UPCOMING_DAYS days. */
export const isActiveSoon = (startDate: string, endDate: string, now: Date = new Date()): boolean => {
  if (!startDate || !endDate) {
    return false;
  }
  const today = startOfDay(now);
  const lastStart = new Date(today);
  lastStart.setDate(lastStart.getDate() + UPCOMING_DAYS);
  const start = startOfDay(startDate);
  const end = startOfDay(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return false;
  }
  return end >= today && start <= lastStart;
};

const fetchActiveTournaments = async (): Promise<TournamentOption[]> => {
  const snapshot = await getDocs(collection(db, "Tournaments"));
  return snapshot.docs
    .map((d) => {
      const data = d.data();
      return {
        slug: data.Slug || d.id,
        name: data.Name || data.Slug || d.id,
        startDate: data.StartDate || "",
        endDate: data.EndDate || "",
      };
    })
    .filter((t) => isActiveSoon(t.startDate, t.endDate))
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name));
};

const fetchCourts = async (tournamentSlug: string): Promise<string[]> => {
  const snapshot = await getDocs(collection(db, "Tournaments", tournamentSlug, "Matches"));
  const courts = new Set<string>();
  snapshot.docs.forEach((d) => {
    const name = d.data()?.Field?.Name;
    if (typeof name === "string" && name.trim()) {
      courts.add(name.trim());
    }
  });
  return Array.from(courts).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
};

const parsePositiveInt = (value: string): number | null => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const StepLabel: React.FC<{ step: number; label: string }> = ({ step, label }) => (
  <Typography sx={{ fontSize: "13px", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: colors.textMuted, mb: 1 }}>
    {step}. {label}
  </Typography>
);

export default function OverlayUrlBuilder() {
  const [tournaments, setTournaments] = useState<TournamentOption[]>([]);
  const [loadingTournaments, setLoadingTournaments] = useState(true);
  const [tournamentError, setTournamentError] = useState("");
  const [tournamentSlug, setTournamentSlug] = useState("");

  const [courts, setCourts] = useState<string[]>([]);
  const [loadingCourts, setLoadingCourts] = useState(false);
  const [courtId, setCourtId] = useState("");

  const [width, setWidth] = useState(String(DEFAULT_OVERLAY_WIDTH));
  const [height, setHeight] = useState(String(DEFAULT_OVERLAY_HEIGHT));
  const [allDays, setAllDays] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const originalBodyBackgroundColor = document.body.style.backgroundColor;
    document.body.style.backgroundColor = colors.pageBg;
    return () => {
      document.body.style.backgroundColor = originalBodyBackgroundColor;
    };
  }, []);

  useEffect(() => {
    fetchActiveTournaments()
      .then(setTournaments)
      .catch((error) => {
        console.error("Unable to fetch tournaments", error);
        setTournamentError("Could not load tournaments.");
      })
      .finally(() => setLoadingTournaments(false));
  }, []);

  useEffect(() => {
    setCourtId("");
    setCourts([]);
    if (!tournamentSlug) {
      return;
    }
    let cancelled = false;
    setLoadingCourts(true);
    fetchCourts(tournamentSlug)
      .then((result) => {
        if (!cancelled) setCourts(result);
      })
      .catch((error) => console.error("Unable to fetch courts", error))
      .finally(() => {
        if (!cancelled) setLoadingCourts(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tournamentSlug]);

  const parsedWidth = parsePositiveInt(width);
  const parsedHeight = parsePositiveInt(height);
  const selectedPreset = RESOLUTION_PRESETS.find((p) => p.width === parsedWidth && p.height === parsedHeight)?.label ?? null;
  const isComplete = Boolean(tournamentSlug && courtId && parsedWidth && parsedHeight);

  const overlayUrl = useMemo(() => {
    if (!isComplete) {
      return "";
    }
    const params = new URLSearchParams();
    params.set("tournamentId", tournamentSlug);
    params.set("courtId", courtId);
    params.set("width", String(parsedWidth));
    params.set("height", String(parsedHeight));
    if (allDays) {
      params.set("noDate", "1");
    }
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  }, [isComplete, tournamentSlug, courtId, parsedWidth, parsedHeight, allDays]);

  useEffect(() => {
    setCopied(false);
  }, [overlayUrl]);

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(overlayUrl);
      setCopied(true);
    } catch (error) {
      console.error("Unable to copy URL", error);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", backgroundColor: colors.pageBg, color: colors.textPrimary, px: 2, py: { xs: 3, sm: 6 } }}>
      <Box sx={{ maxWidth: 640, mx: "auto" }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>Overlay URL</Typography>
        <Typography sx={{ color: colors.textMuted, mb: 4 }}>
          Choose a tournament, court and resolution to get a link for the stream overlay (for example as a browser source in OBS).
        </Typography>

        <Box sx={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.borderLight}`, borderRadius: "12px", p: { xs: 2, sm: 3 }, display: "flex", flexDirection: "column", gap: 3 }}>
          <Box>
            <StepLabel step={1} label="Tournament" />
            {loadingTournaments ? (
              <CircularProgress size={24} />
            ) : tournamentError ? (
              <Typography color="error">{tournamentError}</Typography>
            ) : tournaments.length === 0 ? (
              <Typography sx={{ color: colors.textMuted }}>No tournaments are running or starting in the next {UPCOMING_DAYS} days.</Typography>
            ) : (
              <FormControl fullWidth size="small">
                <InputLabel id="overlay-tournament-label">Tournament</InputLabel>
                <Select
                  labelId="overlay-tournament-label"
                  label="Tournament"
                  value={tournamentSlug}
                  onChange={(e) => setTournamentSlug(e.target.value)}
                >
                  {tournaments.map((t) => (
                    <MenuItem key={t.slug} value={t.slug}>
                      {t.name} ({t.startDate === t.endDate ? t.startDate : `${t.startDate} – ${t.endDate}`})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </Box>

          <Box>
            <StepLabel step={2} label="Court" />
            {!tournamentSlug ? (
              <Typography sx={{ color: colors.textFaint }}>Select a tournament first.</Typography>
            ) : loadingCourts ? (
              <CircularProgress size={24} />
            ) : courts.length === 0 ? (
              <Typography sx={{ color: colors.textMuted }}>No courts found for this tournament yet.</Typography>
            ) : (
              <FormControl fullWidth size="small">
                <InputLabel id="overlay-court-label">Court</InputLabel>
                <Select
                  labelId="overlay-court-label"
                  label="Court"
                  value={courtId}
                  onChange={(e) => setCourtId(e.target.value)}
                >
                  {courts.map((court) => (
                    <MenuItem key={court} value={court}>{court}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </Box>

          <Box>
            <StepLabel step={3} label="Resolution" />
            {!courtId ? (
              <Typography sx={{ color: colors.textFaint }}>Select a court first.</Typography>
            ) : (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  value={selectedPreset}
                  onChange={(_, label: string | null) => {
                    const preset = RESOLUTION_PRESETS.find((p) => p.label === label);
                    if (preset) {
                      setWidth(String(preset.width));
                      setHeight(String(preset.height));
                    }
                  }}
                >
                  {RESOLUTION_PRESETS.map((p) => (
                    <ToggleButton key={p.label} value={p.label} sx={{ textTransform: "none", px: 2 }}>
                      {p.label} · {p.width}×{p.height}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
                <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                  <TextField
                    label="Width"
                    size="small"
                    type="number"
                    value={width}
                    onChange={(e) => setWidth(e.target.value)}
                    error={!parsedWidth}
                    inputProps={{ min: 1 }}
                    sx={{ flex: 1 }}
                  />
                  <Typography sx={{ color: colors.textMuted }}>×</Typography>
                  <TextField
                    label="Height"
                    size="small"
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    error={!parsedHeight}
                    inputProps={{ min: 1 }}
                    sx={{ flex: 1 }}
                  />
                </Box>
                <FormControlLabel
                  control={<Checkbox checked={allDays} onChange={(e) => setAllDays(e.target.checked)} />}
                  label="Show matches from all days (not only today)"
                />
              </Box>
            )}
          </Box>

          {isComplete && (
            <Box>
              <StepLabel step={4} label="Your overlay URL" />
              <TextField
                fullWidth
                size="small"
                value={overlayUrl}
                InputProps={{ readOnly: true, sx: { fontFamily: "'DM Mono', monospace", fontSize: "13px" } }}
                onFocus={(e) => e.target.select()}
              />
              <Box sx={{ display: "flex", gap: 1, mt: 1.5, flexWrap: "wrap" }}>
                <Button variant="contained" startIcon={<ContentCopy />} onClick={copyUrl}>
                  {copied ? "Copied!" : "Copy URL"}
                </Button>
                <Button variant="outlined" startIcon={<OpenInNew />} href={overlayUrl} target="_blank" rel="noopener noreferrer">
                  Open preview
                </Button>
              </Box>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}
