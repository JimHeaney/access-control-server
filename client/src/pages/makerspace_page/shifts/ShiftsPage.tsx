import { useMemo, useState } from "react";
import { Calendar, dateFnsLocalizer, SlotInfo, View, Views } from "react-big-calendar";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { useParams } from "react-router-dom";
import { Alert, Box, Button, Chip, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { addDays, endOfMonth, endOfWeek, format, getDay, parse, startOfMonth, startOfWeek } from "date-fns";
import { enUS } from "date-fns/locale";
import { useQuery } from "@apollo/client/react";
import { useCurrentUser } from "../../../common/CurrentUserProvider";
import { isManagerFor } from "../../../common/PrivilegeUtils";
import { GET_SHIFT_SETTINGS, GET_SHIFT_WARNINGS, GET_SHIFTS } from "../../../queries/shiftQueries";
import { GET_MAKERSPACE_DEFAULT_HOURS, GET_MAKERSPACE_SPECIAL_HOURS } from "../ManageMakerspaceHours";
import { MakerspaceDefaultHours } from "../../../types/MakerspaceHours";
import ShiftDialog from "./ShiftDialog";
import ShiftFormDialog, { ShiftTagManager } from "./ShiftFormDialog";
import { Shift, ShiftSettings, ShiftWarning, SpecialHours, openWindowForDay, personName } from "./shiftUtils";

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: (date: Date) => startOfWeek(date, { weekStartsOn: 0 }),
  getDay,
  locales: { "en-US": enUS },
});

interface ShiftEvent {
  shift: Shift;
  title: string;
  start: Date;
  end: Date;
}

function rangeFor(date: Date, view: View) {
  if (view === Views.MONTH) {
    return { start: startOfWeek(startOfMonth(date)), end: endOfWeek(endOfMonth(date)) };
  }
  if (view === Views.DAY) {
    return { start: new Date(date.getFullYear(), date.getMonth(), date.getDate()), end: addDays(new Date(date.getFullYear(), date.getMonth(), date.getDate()), 1) };
  }
  return { start: startOfWeek(date), end: endOfWeek(date) };
}

export default function ShiftsPage() {
  const { makerspaceID: makerspaceParam } = useParams<{ makerspaceID: string }>();
  const makerspaceID = Number(makerspaceParam);
  const user = useCurrentUser();
  const userID = Number(user.id);
  const manager = isManagerFor(user, makerspaceID);

  const [date, setDate] = useState(new Date());
  const [view, setView] = useState<View>(Views.WEEK);
  const [mineOnly, setMineOnly] = useState(false);
  const [selected, setSelected] = useState<Shift | null>(null);
  const [editing, setEditing] = useState<Shift | null>(null);
  const [creating, setCreating] = useState<{ start: Date, end: Date } | null>(null);
  const [tagsOpen, setTagsOpen] = useState(false);

  const range = useMemo(() => rangeFor(date, view), [date, view]);

  const settingsResult = useQuery(GET_SHIFT_SETTINGS);
  const settings: ShiftSettings | undefined = (settingsResult.data as any)?.shiftSettings;

  const shiftsResult = useQuery(GET_SHIFTS, {
    variables: { makerspaceID, start: range.start.toISOString(), end: range.end.toISOString(), mineOnly },
    fetchPolicy: "cache-and-network",
  });
  const shifts: Shift[] = (shiftsResult.data as any)?.shifts ?? [];

  const warningsResult = useQuery(GET_SHIFT_WARNINGS, {
    variables: { makerspaceID, start: range.start.toISOString(), end: range.end.toISOString() },
    fetchPolicy: "cache-and-network",
  });
  const warnings: ShiftWarning[] = (warningsResult.data as any)?.shiftWarnings ?? [];

  const defaultHoursResult = useQuery(GET_MAKERSPACE_DEFAULT_HOURS, { variables: { makerspaceID } });
  const specialHoursResult = useQuery(GET_MAKERSPACE_SPECIAL_HOURS, { variables: { makerspaceID } });
  const defaultHours: MakerspaceDefaultHours[] = (defaultHoursResult.data as any)?.makerspaceDefaultHours ?? [];
  const specialHours: SpecialHours[] = (specialHoursResult.data as any)?.makerspaceSpecialHours ?? [];

  const events: ShiftEvent[] = shifts.map((shift) => {
    const names = Array.from(new Set(shift.assignments.map((a) => personName(a.user))));
    const label = shift.title || "Shift";
    const who = names.length ? names.join(", ") : "Open";
    return {
      shift,
      title: `${label}: ${who}${shift.openSegments.length && names.length ? " (+open)" : ""}`,
      start: new Date(shift.start),
      end: new Date(shift.end),
    };
  });

  function eventStyle(event: ShiftEvent) {
    const s = event.shift;
    const mine = s.assignments.some((a) => a.userID === userID);
    const pendingMine = s.assignments.some((a) => a.userID === userID && a.status === "pending");
    let background = "#2e7d32";
    if (s.openSegments.length > 0) background = s.assignments.length ? "#ed6c02" : "#d32f2f";
    if (pendingMine) background = "#9c27b0";
    return { style: { background, border: mine ? "2px solid #000" : "none", fontSize: "0.8rem" } };
  }

  // Highlight the makerspace's open hours behind the shifts
  function slotStyle(slot: Date) {
    const window = openWindowForDay(slot, defaultHours, specialHours);
    if (!window) return {};
    const minutes = slot.getHours() * 60 + slot.getMinutes();
    return minutes >= window.open && minutes < window.close
      ? { style: { backgroundColor: "rgba(25, 118, 210, 0.12)" } }
      : {};
  }

  function onSelectSlot(slot: SlotInfo) {
    if (!manager) return;
    const start = slot.start;
    const end = slot.action === "click" || slot.end.getTime() - start.getTime() < 3600000
      ? new Date(start.getTime() + 4 * 3600000)
      : slot.end;
    setCreating({ start, end });
  }

  return (
    <Box margin="10px 25px">
      <title>Shifts</title>
      <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap mb={1}>
        <Typography variant="h5" fontWeight="bold">Shifts</Typography>
        <ToggleButtonGroup size="small" exclusive value={mineOnly ? "mine" : "all"} onChange={(_, v) => v && setMineOnly(v === "mine")}>
          <ToggleButton value="all">All shifts</ToggleButton>
          <ToggleButton value="mine">My shifts</ToggleButton>
        </ToggleButtonGroup>
        {manager ? <Button variant="contained" onClick={() => setCreating({ start: new Date(), end: new Date(Date.now() + 4 * 3600000) })}>New shift</Button> : null}
        {manager ? <Button onClick={() => setTagsOpen(true)}>Tags</Button> : null}
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip size="small" label="Covered" sx={{ background: "#2e7d32", color: "white" }} />
          <Chip size="small" label="Partly open" sx={{ background: "#ed6c02", color: "white" }} />
          <Chip size="small" label="Open" sx={{ background: "#d32f2f", color: "white" }} />
          <Chip size="small" label="Awaiting your response" sx={{ background: "#9c27b0", color: "white" }} />
          <Chip size="small" label="Makerspace open hours" sx={{ background: "rgba(25, 118, 210, 0.25)" }} />
        </Stack>
      </Stack>

      {warnings.map((w, i) => (
        <Alert key={i} severity="warning" sx={{ mb: 1 }}>{w.message}</Alert>
      ))}

      <Box sx={{ height: "75vh" }}>
        <Calendar
          localizer={localizer}
          events={events}
          date={date}
          view={view}
          views={[Views.MONTH, Views.WEEK, Views.DAY]}
          onNavigate={setDate}
          onView={setView}
          selectable={manager}
          onSelectSlot={onSelectSlot}
          onSelectEvent={(e: ShiftEvent) => setSelected(e.shift)}
          eventPropGetter={eventStyle}
          slotPropGetter={slotStyle}
          scrollToTime={new Date(1970, 1, 1, 7)}
        />
      </Box>

      {selected && settings ? (
        <ShiftDialog
          // Re-read from the latest query data so the dialog reflects changes
          shift={shifts.find((s) => s.id === selected.id) ?? selected}
          userID={userID}
          isManager={manager}
          settings={settings}
          onClose={() => setSelected(null)}
          onEdit={() => { setEditing(selected); setSelected(null); }}
        />
      ) : null}
      {editing ? <ShiftFormDialog makerspaceID={makerspaceID} shift={editing} onClose={() => setEditing(null)} /> : null}
      {creating ? <ShiftFormDialog makerspaceID={makerspaceID} initialStart={creating.start} initialEnd={creating.end} onClose={() => setCreating(null)} /> : null}
      {tagsOpen ? <ShiftTagManager makerspaceID={makerspaceID} onClose={() => setTagsOpen(false)} /> : null}
    </Box>
  );
}
