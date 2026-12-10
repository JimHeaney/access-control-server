import { useMemo, useState } from "react";
import { Calendar, dateFnsLocalizer, SlotInfo, View, Views } from "react-big-calendar";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { useParams } from "react-router-dom";
import { Alert, Box, Button, Chip, FormControl, InputLabel, MenuItem, Select, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { addDays, endOfMonth, endOfWeek, format, getDay, parse, startOfMonth, startOfWeek } from "date-fns";
import { enUS } from "date-fns/locale";
import { useQuery } from "@apollo/client/react";
import { useCurrentUser } from "../../../common/CurrentUserProvider";
import { isManagerFor } from "../../../common/PrivilegeUtils";
import { GET_SHIFT_SETTINGS, GET_SHIFT_TAGS, GET_SHIFT_WARNINGS, GET_SHIFTS, GET_USER_SHIFT_TAGS } from "../../../queries/shiftQueries";
import { GET_MAKERSPACE_DEFAULT_HOURS, GET_MAKERSPACE_SPECIAL_HOURS } from "../ManageMakerspaceHours";
import { MakerspaceDefaultHours } from "../../../types/MakerspaceHours";
import ShiftDialog from "./ShiftDialog";
import ShiftFormDialog, { ShiftTagManager } from "./ShiftFormDialog";
import { Shift, ShiftSettings, ShiftTag, ShiftWarning, SpecialHours, openWindowForDay, personName } from "./shiftUtils";

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: (date: Date) => startOfWeek(date, { weekStartsOn: 0 }),
  getDay,
  locales: { "en-US": enUS },
});

interface ShiftEvent {
  shift: Shift;
  kind: "assigned" | "open";
  claimable: boolean;
  mine: boolean;
  pending: boolean;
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
  const [tagFilter, setTagFilter] = useState<string>("");
  const [selected, setSelected] = useState<Shift | null>(null);
  const [editing, setEditing] = useState<Shift | null>(null);
  const [creating, setCreating] = useState<{ start: Date, end: Date } | null>(null);
  const [tagsOpen, setTagsOpen] = useState(false);

  const range = useMemo(() => rangeFor(date, view), [date, view]);

  const settingsResult = useQuery(GET_SHIFT_SETTINGS);
  const settings: ShiftSettings | undefined = (settingsResult.data as any)?.shiftSettings;

  const shiftsResult = useQuery(GET_SHIFTS, {
    variables: { makerspaceID, start: range.start.toISOString(), end: range.end.toISOString() },
    fetchPolicy: "cache-and-network",
  });
  const shifts: Shift[] = (shiftsResult.data as any)?.shifts ?? [];

  const warningsResult = useQuery(GET_SHIFT_WARNINGS, {
    variables: { makerspaceID, start: range.start.toISOString(), end: range.end.toISOString() },
    fetchPolicy: "cache-and-network",
  });
  const warnings: ShiftWarning[] = (warningsResult.data as any)?.shiftWarnings ?? [];

  const tagsResult = useQuery(GET_SHIFT_TAGS, { variables: { makerspaceID } });
  const allTags: ShiftTag[] = (tagsResult.data as any)?.shiftTags ?? [];
  const myTagsResult = useQuery(GET_USER_SHIFT_TAGS, { variables: { userID, makerspaceID } });
  const myTagIDs: number[] = ((myTagsResult.data as any)?.userShiftTags ?? []).map((t: ShiftTag) => t.id);

  const defaultHoursResult = useQuery(GET_MAKERSPACE_DEFAULT_HOURS, { variables: { makerspaceID } });
  const specialHoursResult = useQuery(GET_MAKERSPACE_SPECIAL_HOURS, { variables: { makerspaceID } });
  const defaultHours: MakerspaceDefaultHours[] = (defaultHoursResult.data as any)?.makerspaceDefaultHours ?? [];
  const specialHours: SpecialHours[] = (specialHoursResult.data as any)?.makerspaceSpecialHours ?? [];

  // Each shift is drawn as one block per assigned range plus one per unclaimed gap
  const events: ShiftEvent[] = [];
  shifts
    .filter((shift) => !tagFilter || String(shift.requiredTag?.id ?? "") === tagFilter)
    .forEach((shift) => {
      const label = shift.title || "Shift";
      shift.assignments.forEach((a) => {
        const mine = a.userID === userID;
        if (mineOnly && !mine) return;
        events.push({
          shift, kind: "assigned", claimable: false, mine, pending: mine && a.status === "pending",
          title: `${label}: ${personName(a.user)}`,
          start: new Date(a.start), end: new Date(a.end),
        });
      });
      const claimableByMe = manager || !shift.requiredTag || myTagIDs.includes(shift.requiredTag.id);
      if (mineOnly && !claimableByMe) return;
      const need = shift.requiredTag ? ` (requires ${shift.requiredTag.name})` : "";
      shift.openSegments.forEach((seg) => {
        events.push({
          shift, kind: "open", claimable: claimableByMe, mine: false, pending: false,
          title: claimableByMe ? `${label}: Open` : `${label}: Open${need}`,
          start: new Date(seg.start), end: new Date(seg.end),
        });
      });
    });

  function eventStyle(event: ShiftEvent) {
    let background = event.kind === "open" ? (event.claimable ? "#d32f2f" : "#757575") : "#2e7d32";
    if (event.pending) background = "#9c27b0";
    return { style: { background, border: event.mine ? "2px solid #000" : "none", fontSize: "0.8rem" } };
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
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel shrink>Filter by tag</InputLabel>
          <Select label="Filter by tag" notched displayEmpty value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}>
            <MenuItem value="">All shifts</MenuItem>
            {allTags.map((t) => <MenuItem key={t.id} value={String(t.id)}>{t.name}</MenuItem>)}
          </Select>
        </FormControl>
        {manager ? <Button variant="contained" onClick={() => setCreating({ start: new Date(), end: new Date(Date.now() + 4 * 3600000) })}>New shift</Button> : null}
        {manager ? <Button onClick={() => setTagsOpen(true)}>Tags</Button> : null}
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip size="small" label="Claimed" sx={{ background: "#2e7d32", color: "white" }} />
          <Chip size="small" label="Open to claim" sx={{ background: "#d32f2f", color: "white" }} />
          <Chip size="small" label="Open, tag required" sx={{ background: "#757575", color: "white" }} />
          <Chip size="small" label="Awaiting your response" sx={{ background: "#9c27b0", color: "white" }} />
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
          canClaim={manager || !selected.requiredTag || myTagIDs.includes(selected.requiredTag.id)}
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
