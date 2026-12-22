import { useEffect, useState } from "react";
import MakerspaceHours from "../types/MakerspaceHours";
import * as TimeUtils from "./TimeUtils";
import { Typography } from "@mui/material";
import { Stack, useTheme } from "@mui/system";
import { computeStatus, StaffChoice, statusColor } from "./spaceStatus";

export interface SpaceStatusState {
    manualStatus: boolean;
    staffStatus: StaffChoice | null;
    staffStatusSetAt: string | null;
}

export interface CurrentHoursProps {
    times: MakerspaceHours[];
    fillLine: boolean;
    showDay: boolean;
    statusState?: SpaceStatusState;
}

export default function CurrentHours({ times, fillLine, showDay, statusState }: CurrentHoursProps) {
    const theme = useTheme();
    // Re-evaluate every 30s so statuses like OPENING SOON appear without a refresh
    const [now, setNow] = useState(new Date());
    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 30000);
        return () => clearInterval(timer);
    }, []);
    const hours_today = times[now.getDay()];

    const status = computeStatus({
        open: hours_today.open,
        close: hours_today.close,
        closedToday: hours_today.closed,
        manual: statusState?.manualStatus ?? false,
        staffStatus: statusState?.staffStatus,
        staffStatusSetAt: statusState?.staffStatusSetAt,
        now,
    });

    return (
        <Stack
            width={fillLine ? "100%" : "fit-content"}
            justifyContent={fillLine ? "space-between" : "flex-start"}
            spacing={"20px"}
            direction="row"
            alignItems={"center"}
            sx={{whiteSpace:"nowrap"}}
        >
            <Typography color={statusColor(status)} fontWeight="bold">
                {status}
            </Typography>
            <Stack justifyContent="space-between" direction="row">
                {showDay ? <Typography color={theme.palette.primary.main} fontWeight="bold">
                    {TimeUtils.dayToString(now.getDay())}
                </Typography> : undefined}
                <Typography paddingLeft={"10px"}>
                    {hours_today.closed
                        ? ""
                        : `${TimeUtils.reformatTime(
                            times[now.getDay()].open?.substring(0, 5) ?? "12:00"
                        )} - ${TimeUtils.reformatTime(times[now.getDay()].close?.substring(0, 5) ?? "12:00")}`}
                </Typography>
            </Stack>
        </Stack>
    );


}