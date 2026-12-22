import { Accordion, AccordionDetails, AccordionSummary, Alert, Button, Card, CardContent, IconButton, Typography } from "@mui/material";
import { useMutation } from "@apollo/client/react";
import { computeStatus, isOpenOutsideHours } from "../../common/spaceStatus";
import { SET_MAKERSPACE_STATUS, FullMakerspace } from "../../queries/makerspaceQueries";
import CurrentHours, { SpaceStatusState } from "../../common/CurrentHours";
import { isStaffFor } from "../../common/PrivilegeUtils";
import { ModuleStatus, isIncompleteStatus } from "../../common/TrainingModuleUtils";
import ModuleStatusRow from "../../common/ModuleStatusRow";
import { Box, Stack } from "@mui/system";
import { isManagerFor } from "../../common/PrivilegeUtils";
import EditIcon from "@mui/icons-material/Edit";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useCurrentUser } from "../../common/CurrentUserProvider";
import MakerspaceHours from "../../types/MakerspaceHours";
import MakerspaceHoursSection from "./MakerspaceHours";
import ThemedMarkdown from "../../common/ThemedMarkdown";
import { useEffect, useState } from "react";
import { useIsMobile } from "../../common/IsMobileProvider";

const headerClosedKey = (id: string | number) => `makerspaceHeaderClosed:${id}`;

function readHeaderClosed(id: string | number): boolean {
  try {
    return localStorage.getItem(headerClosedKey(id)) === "1";
  } catch {
    return false;
  }
}

function writeHeaderClosed(id: string | number, closed: boolean) {
  try {
    if (closed) localStorage.setItem(headerClosedKey(id), "1");
    else localStorage.removeItem(headerClosedKey(id));
  } catch {
    // storage unavailable; preference just isn't remembered
  }
}

function HoursCard(hours: MakerspaceHours[], isMobile: boolean) {
  return (
    <Card sx={{ width: isMobile ? "100%" : "30%", height: "auto" }}>
      <CardContent>
        <Typography variant="h6" textAlign={"center"}>
          Hours
        </Typography>
        <MakerspaceHoursSection hours={hours} />
      </CardContent>
    </Card>
  );
}

function AboutCard({ description }: FullMakerspace, isMobile: boolean) {
  return (
    <Card sx={{ width: isMobile ? "100%" : "70%", height: "auto" }}>
      <CardContent>
        <Typography variant="h6" textAlign={"center"}>
          About
        </Typography>
        <ThemedMarkdown>{description}</ThemedMarkdown>
      </CardContent>
    </Card>
  );
}

export interface ExpandableHeaderProps {
  makerspace: FullMakerspace;
  makerspaceTrainings: ModuleStatus[];
  staffTrainings?: ModuleStatus[];
}

function StaffTrainingsCard(staffTrainings: ModuleStatus[]) {
  return (
    <Card sx={{ width: "100%", height: "auto" }}>
      <CardContent>
        <Typography variant="h6" textAlign={"center"}>
          Staff Trainings
        </Typography>
        <Stack>
          {staffTrainings.map((ms) => (
            <ModuleStatusRow key={ms.moduleID} ms={ms} />
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}

function StaffStatusControl({ makerspace }: { makerspace: FullMakerspace }) {
  const user = useCurrentUser();
  const [setStatus, { loading }] = useMutation(SET_MAKERSPACE_STATUS);
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  if (!makerspace.manualStatus || !isStaffFor(user, Number(makerspace.id))) return null;

  const today = makerspace.hours[now.getDay()];
  const status = computeStatus({
    open: today.open,
    close: today.close,
    closedToday: today.closed,
    manual: true,
    staffStatus: makerspace.staffStatus,
    staffStatusSetAt: makerspace.staffStatusSetAt,
    now,
  });
  const isOpen = status === "OPEN" || status === "CLOSING SOON";
  const outside = isOpenOutsideHours({
    open: today.open,
    close: today.close,
    closedToday: today.closed,
    manual: true,
    staffStatus: makerspace.staffStatus,
    staffStatusSetAt: makerspace.staffStatusSetAt,
    now,
  });

  return (
    <Stack spacing={0.5} onClick={(e) => e.stopPropagation()}>
      <Button
        size="small"
        variant="contained"
        color={isOpen ? "error" : "success"}
        disabled={loading}
        onClick={() =>
          setStatus({ variables: { makerspaceID: makerspace.id, status: isOpen ? "CLOSED" : "OPEN" } })
        }
      >
        {isOpen ? "Set Closed" : "Set Open"}
      </Button>
      {outside && (
        <Alert severity="warning" sx={{ py: 0 }}>
          Shop is open outside normal hours! Do not forget to close properly!
        </Alert>
      )}
    </Stack>
  );
}

function TitleRow(
  navigate: any,
  isMobile: boolean,
  expanded: boolean,
  name: string,
  id: number,
  canEdit: boolean,
  hours: MakerspaceHours[],
  statusState: SpaceStatusState,
  statusControl: JSX.Element,
) {
  const title = <Typography variant={isMobile ? "h4" : "h3"}>{name}</Typography>;

  const editButton = canEdit ? (
    isMobile
      ? <Button color="secondary" variant="outlined" onClick={() => navigate(`/makerspace/${id}/edit`)} fullWidth>
        Manage Makerspace
      </Button>
      : <IconButton
        onClick={
          () => {
            navigate(`/makerspace/${id}/edit`);
          }}
        sx={{ color: "gray" }}
      >
        <EditIcon />
      </IconButton >
  ) : null;

  const hoursElement = (
    <Stack alignItems={isMobile ? "stretch" : "flex-end"} spacing={0.5}>
      <CurrentHours times={hours} fillLine={isMobile} showDay={false} statusState={statusState} />
      {statusControl}
    </Stack>
  );

  const expandButton = (
    <Button
      color="primary"
      variant="contained"
      endIcon={
        <KeyboardArrowUpIcon
          sx={{
            transition: "transform 250ms ease-in-out",
            transform: expanded ? "rotate(0deg)" : "rotate(180deg)",
          }}
        />
      }
      sx={{ fontSize: "1.25em", fontWeight: "bold", minWidth: "9em" }}
    >
      {expanded ? "Less Info" : "More Info"}
    </Button>
  );

  const titleAndEdit = (
    <Stack direction={isMobile ? "column" : "row"} alignItems={"center"} spacing={1}>
      {title} {editButton}
    </Stack>
  );

  if (isMobile) {
    return (
      <Stack direction={"column"} width={"100%"} spacing={"5px"}>
        {titleAndEdit}
        {hoursElement}
        {expandButton}
      </Stack>
    );
  }

  return (
    <Stack direction={"row"} alignItems={"center"} justifyContent={"space-between"} spacing={"15px"} width={"100%"}>
      {titleAndEdit}
      <Box flexGrow={1}></Box>
      {hoursElement}
      {expandButton}
    </Stack>
  );
}

export default function ExpandableHeader({ makerspace, makerspaceTrainings, staffTrainings = [] }: ExpandableHeaderProps) {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const [searchParams, setSearchParams] = useSearchParams()
  const hasIncompleteStaffTrainings = staffTrainings.some(isIncompleteStatus);
  const openParam = searchParams.get("o");
  const startOpen = openParam == null ? hasIncompleteStaffTrainings || !readHeaderClosed(makerspace.id) : openParam == "1";
  const [expanded, setExpanded] = useState<boolean>(user.visitor || startOpen);

  return (
    <Accordion expanded={expanded} sx={{ border: "none" }} elevation={0} onChange={() => { setExpanded(!expanded); writeHeaderClosed(makerspace.id, expanded); setSearchParams({"o":(!expanded)  ? "1" : "0"})}}>
      <AccordionSummary>
        {TitleRow(
          navigate,
          isMobile,
          expanded,
          makerspace.name,
          makerspace.id,
          isManagerFor(user, Number(makerspace.id)),
          makerspace.hours,
          makerspace,
          <StaffStatusControl makerspace={makerspace} />,
        )}
      </AccordionSummary>

      <AccordionDetails>
        <Stack direction={isMobile ? "column" : "row"} spacing={isMobile ? 2 : 5} justifyContent="space-around" flexGrow={0}>
          {AboutCard(makerspace, isMobile)}
          {HoursCard(makerspace.hours, isMobile)}
        </Stack>
        {staffTrainings.length > 0 && (
          <Box marginTop={2}>{StaffTrainingsCard(staffTrainings)}</Box>
        )}
      </AccordionDetails>
    </Accordion>
  );
}
