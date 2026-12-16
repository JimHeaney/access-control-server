import {
  Avatar,
  Card,
  Chip,
  Divider,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import { SvgIconComponent } from "@mui/icons-material";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
import WhatshotIcon from "@mui/icons-material/Whatshot";
import HomeIcon from "@mui/icons-material/Home";
import SchoolIcon from "@mui/icons-material/School";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import SentimentDissatisfiedIcon from "@mui/icons-material/SentimentDissatisfied";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import BoltIcon from "@mui/icons-material/Bolt";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import ExploreIcon from "@mui/icons-material/Explore";
import HandymanIcon from "@mui/icons-material/Handyman";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import DirectionsWalkIcon from "@mui/icons-material/DirectionsWalk";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import MilitaryTechIcon from "@mui/icons-material/MilitaryTech";
import WbSunnyIcon from "@mui/icons-material/WbSunny";
import WeekendIcon from "@mui/icons-material/Weekend";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import ReplayIcon from "@mui/icons-material/Replay";
import PanToolIcon from "@mui/icons-material/PanTool";
import TimerIcon from "@mui/icons-material/Timer";
import ChecklistIcon from "@mui/icons-material/Checklist";
import BedtimeIcon from "@mui/icons-material/Bedtime";
import LoginIcon from "@mui/icons-material/Login";
import LanguageIcon from "@mui/icons-material/Language";
import WifiIcon from "@mui/icons-material/Wifi";
import HistoryIcon from "@mui/icons-material/History";
import HourglassBottomIcon from "@mui/icons-material/HourglassBottom";
import QuizIcon from "@mui/icons-material/Quiz";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import RepeatIcon from "@mui/icons-material/Repeat";
import { useQuery } from "@apollo/client/react";
import { gql } from "@apollo/client";
import { useCurrentUser } from "../../../../common/CurrentUserProvider";
import RequestWrapper2 from "../../../../common/RequestWrapper2";
import { useIsMobile } from "../../../../common/IsMobileProvider";
import { useMakeTheme } from "../../../../common/MakeThemeProvider";

const GET_MY_ACHIEVEMENTS = gql`
  query GetMyAchievements {
    myAchievements {
      currentStreak
      longestStreak
      favoriteEquipment {
        equipmentID
        name
        uses
        percentile
      }
      achievements {
        id
        name
        description
        icon
        progress
        target
        unlocked
        unlockedAt
        percentEarned
      }
    }
  }
`;

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  progress: number;
  target: number;
  unlocked: boolean;
  unlockedAt?: string | null;
  percentEarned: number;
}

const ICONS: Record<string, SvgIconComponent> = {
  LocalFireDepartment: LocalFireDepartmentIcon,
  Whatshot: WhatshotIcon,
  Home: HomeIcon,
  School: SchoolIcon,
  WorkspacePremium: WorkspacePremiumIcon,
  SentimentDissatisfied: SentimentDissatisfiedIcon,
  LockOutlined: LockOutlinedIcon,
  Bolt: BoltIcon,
  EventAvailable: EventAvailableIcon,
  Explore: ExploreIcon,
  Handyman: HandymanIcon,
  DirectionsWalk: DirectionsWalkIcon,
  CalendarMonth: CalendarMonthIcon,
  MilitaryTech: MilitaryTechIcon,
  WbSunny: WbSunnyIcon,
  Weekend: WeekendIcon,
  TaskAlt: TaskAltIcon,
  Replay: ReplayIcon,
  PanTool: PanToolIcon,
  Timer: TimerIcon,
  Checklist: ChecklistIcon,
  Bedtime: BedtimeIcon,
  Login: LoginIcon,
  Language: LanguageIcon,
  Wifi: WifiIcon,
  History: HistoryIcon,
  HourglassBottom: HourglassBottomIcon,
  Quiz: QuizIcon,
  AutoFixHigh: AutoFixHighIcon,
  Repeat: RepeatIcon,
};

function AchievementRow({ achievement }: { achievement: Achievement }) {
  const Icon = ICONS[achievement.icon] ?? EmojiEventsIcon;
  const percent = (achievement.progress / achievement.target) * 100;
  return (
    <Stack
      direction="row"
      spacing={2}
      alignItems="center"
      paddingY="10px"
      sx={{ opacity: achievement.unlocked ? 1 : 0.75 }}
    >
      <Avatar
        variant="rounded"
        sx={{
          width: 56,
          height: 56,
          bgcolor: achievement.unlocked ? "success.main" : "action.disabledBackground",
          color: achievement.unlocked ? "success.contrastText" : "text.secondary",
        }}
      >
        <Icon fontSize="large" />
      </Avatar>
      <Stack flexGrow={1} spacing={0.5} minWidth={0}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="subtitle1" fontWeight="bold">
            {achievement.name}
          </Typography>
          {achievement.unlocked && (
            <Chip
              size="small"
              color="success"
              label={
                achievement.unlockedAt
                  ? `Unlocked ${new Date(achievement.unlockedAt).toLocaleDateString()}`
                  : "Unlocked"
              }
            />
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {achievement.description}
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center">
          <LinearProgress
            variant="determinate"
            value={percent}
            color={achievement.unlocked ? "success" : "primary"}
            sx={{ height: 8, borderRadius: 4, flexGrow: 1 }}
          />
          <Typography variant="caption" minWidth="64px" textAlign="right">
            {`${achievement.progress} / ${achievement.target}`}
          </Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary">
          {`${achievement.percentEarned > 0 && achievement.percentEarned < 0.1 ? "<0.1" : achievement.percentEarned.toFixed(1)}% of users have this achievement`}
        </Typography>
      </Stack>
    </Stack>
  );
}

export default function AchievementsPage() {
  const user = useCurrentUser();
  const isMobile = useIsMobile();
  const makeTheme = useMakeTheme();
  const result = useQuery(GET_MY_ACHIEVEMENTS, { fetchPolicy: "cache-and-network" });

  return (
    <Stack spacing={2} margin={isMobile ? "10px" : "20px"} maxWidth="900px">
      <RequestWrapper2
        result={result}
        render={({ myAchievements }) => {
          const achievements: Achievement[] = myAchievements.achievements;
          const favorite = myAchievements.favoriteEquipment;
          const unlocked = achievements.filter((a) => a.unlocked).length;
          return (
            <>
              <Stack spacing={1}>
                <Typography variant="h4">Achievements</Typography>
                <Typography variant="body2">
                  {`${unlocked} of ${achievements.length} unlocked`}
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={achievements.length ? (unlocked / achievements.length) * 100 : 0}
                  color="success"
                  sx={{ height: 10, borderRadius: 5 }}
                />
              </Stack>

              <Card variant="outlined">
                <Stack padding="16px" spacing={0.5}>
                  <Typography variant="overline">Most used equipment</Typography>
                  {favorite ? (
                    <Typography variant="h6">
                      {`Your favorite piece of equipment is the ${favorite.name}. You used it ${favorite.uses} ${favorite.uses === 1 ? "time" : "times"}, more than ${favorite.percentile}% of all users!`}
                    </Typography>
                  ) : (
                    <Typography variant="body1" color="text.secondary">
                      Activate some equipment to find out your favorite.
                    </Typography>
                  )}
                </Stack>
              </Card>

              <Stack direction="row" spacing={2}>
                <Card variant="outlined" sx={{ flex: 1 }}>
                  <Stack padding="16px" spacing={0.5}>
                    <Typography variant="overline">Current streak</Typography>
                    <Typography variant="h5">
                      {`${myAchievements.currentStreak} ${myAchievements.currentStreak === 1 ? "day" : "days"}`}
                    </Typography>
                  </Stack>
                </Card>
                <Card variant="outlined" sx={{ flex: 1 }}>
                  <Stack padding="16px" spacing={0.5}>
                    <Typography variant="overline">Longest streak</Typography>
                    <Typography variant="h5">
                      {`${myAchievements.longestStreak} ${myAchievements.longestStreak === 1 ? "day" : "days"}`}
                    </Typography>
                  </Stack>
                </Card>
              </Stack>

              <Card variant="outlined">
                <Stack paddingX="16px" divider={<Divider flexItem />}>
                  {achievements.map((a) => (
                    <AchievementRow key={a.id} achievement={a} />
                  ))}
                </Stack>
              </Card>
            </>
          );
        }}
      />
      <title>{`${user.firstName}'s Achievements | ${makeTheme.title}`}</title>
    </Stack>
  );
}
