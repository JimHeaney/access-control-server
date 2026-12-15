import {
  Alert,
  Card,
  Chip,
  InputAdornment,
  LinearProgress,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { useState } from "react";
import { useCurrentUser } from "../../../../common/CurrentUserProvider";
import { useQuery } from "@apollo/client/react";
import {
  ModuleStatus,
  moduleStatusMapper,
} from "../../../../common/TrainingModuleUtils";
import RequestWrapper2 from "../../../../common/RequestWrapper2";
import ModuleStatusRow from "../../../../common/ModuleStatusRow";
import { useIsMobile } from "../../../../common/IsMobileProvider";
import { GET_ALL_TRAINING_MODULES } from "../../../../queries/trainingQueries";
import { useMakeTheme } from "../../../../common/MakeThemeProvider";

type Section = {
  title: string;
  description: string;
  statuses: ModuleStatus["status"][];
};

// Ordered by urgency: what the user should act on first comes first.
const SECTIONS: Section[] = [
  {
    title: "Action Needed",
    description: "These trainings have expired and need to be retaken.",
    statuses: ["Expired"],
  },
  {
    title: "Expiring Soon",
    description: "Renew these soon to keep your access.",
    statuses: ["Expiring Soon"],
  },
  {
    title: "Available to Take",
    description: "Trainings you have not completed yet.",
    statuses: ["Not taken"],
  },
  {
    title: "Locked",
    description: "These trainings are currently unavailable to you.",
    statuses: ["Locked"],
  },
  {
    title: "Passed",
    description: "Trainings you have completed.",
    statuses: ["Passed"],
  },
];

export default function UserTraingingsPage() {
  const user = useCurrentUser();
  const isMobile = useIsMobile();
  const makeTheme = useMakeTheme();
  const [search, setSearch] = useState("");
  const [onlyIncomplete, setOnlyIncomplete] = useState(false);

  const getAllModules = useQuery(GET_ALL_TRAINING_MODULES);

  return (
    <Stack spacing={2} margin={isMobile ? "10px" : "20px"} maxWidth="900px">
      <RequestWrapper2
        result={getAllModules}
        render={({ modules }) => {
          const all: ModuleStatus[] = modules
            .map(moduleStatusMapper(user.passedModules, user.trainingHolds))
            .filter((ms: ModuleStatus) => !ms.archived);

          const count = (s: ModuleStatus["status"]) =>
            all.filter((ms) => ms.status === s).length;
          const current = count("Passed") + count("Expiring Soon");
          const percent = all.length ? (current / all.length) * 100 : 0;
          const expired = count("Expired");
          const expiring = count("Expiring Soon");

          const matches = (ms: ModuleStatus) =>
            ms.moduleName.toLowerCase().includes(search.trim().toLowerCase()) &&
            (!onlyIncomplete ||
              !(ms.status === "Passed" || ms.status === "Expiring Soon"));

          return (
            <>
              <Stack spacing={1}>
                <Typography variant="h4">My Trainings</Typography>
                <Typography variant="body2">
                  {`${current} of ${all.length} trainings current`}
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={percent}
                  color={expired > 0 ? "warning" : "success"}
                  sx={{ height: 10, borderRadius: 5 }}
                />
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Chip color="success" label={`${count("Passed")} passed`} />
                  {expiring > 0 && (
                    <Chip color="warning" label={`${expiring} expiring soon`} />
                  )}
                  {expired > 0 && (
                    <Chip color="error" label={`${expired} expired`} />
                  )}
                  <Chip label={`${count("Not taken")} not taken`} />
                  {count("Locked") > 0 && (
                    <Chip label={`${count("Locked")} locked`} />
                  )}
                </Stack>
              </Stack>

              {expired + expiring > 0 && (
                <Alert severity={expired > 0 ? "error" : "warning"}>
                  {expired > 0
                    ? `${expired} training${expired === 1 ? " has" : "s have"} expired. `
                    : ""}
                  {expiring > 0
                    ? `${expiring} training${expiring === 1 ? " is" : "s are"} expiring within a month.`
                    : ""}
                </Alert>
              )}

              <Stack direction="row" spacing={1} alignItems="center">
                <TextField
                  size="small"
                  placeholder="Search trainings"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  fullWidth
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <Chip
                  label="To do only"
                  color={onlyIncomplete ? "primary" : "default"}
                  variant={onlyIncomplete ? "filled" : "outlined"}
                  onClick={() => setOnlyIncomplete(!onlyIncomplete)}
                />
              </Stack>

              {SECTIONS.map((section) => {
                const rows = all.filter(
                  (ms) => section.statuses.includes(ms.status) && matches(ms)
                );
                if (rows.length === 0) return null;
                return (
                  <Card key={section.title} variant="outlined">
                    <Stack padding="12px">
                      <Typography variant="h6">
                        {`${section.title} (${rows.length})`}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {section.description}
                      </Typography>
                      {rows.map((ms) => (
                        <ModuleStatusRow key={ms.moduleID} ms={ms} />
                      ))}
                    </Stack>
                  </Card>
                );
              })}
            </>
          );
        }}
      />
      <title>{`${user.firstName}'s Trainings | ${makeTheme.title}`}</title>
    </Stack>
  );
}
