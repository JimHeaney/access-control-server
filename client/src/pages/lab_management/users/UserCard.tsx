import { Card, CardActionArea, IconButton, Stack, Typography } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import { PartialUser } from "../../../queries/userQueries";
import PrivilegeChip from "./PrivilegeChip";
import UserAvatar from "../../../common/UserAvatar";

interface UserCardProps {
  user: PartialUser;
  onClick: () => void;
  /** When provided, a delete button is shown */
  onDelete?: () => void;
}

export default function UserCard({ user, onClick, onDelete }: UserCardProps) {
  return (
    <Card elevation={2} sx={{
      mr: 2, mb: 2, position: "relative"
    }}>
      {onDelete && (
        <IconButton
          aria-label={`Delete ${user.firstName} ${user.lastName}`}
          size="small"
          color="error"
          onClick={onDelete}
          sx={{ position: "absolute", top: 4, right: 4, zIndex: 1 }}
        >
          <DeleteIcon fontSize="small" />
        </IconButton>
      )}
      <CardActionArea sx={{ p: 2, height: "100%" }} onClick={onClick}>
        <Stack alignItems="center" spacing={1.5} height="100%">
          <UserAvatar
            firstName={user.firstName}
            lastName={user.lastName}
            profilePicture={user.profilePicture}
            size={80}
            fontSize={36}
          />

          <Typography
            variant="body1"
            fontWeight={500}
            width={120}
            textAlign="center"
            lineHeight={1.25}
            flex={1}
          >
            {`${user.firstName} ${user.lastName}`}
            <br />
            <Typography
              variant="caption"
              fontWeight={200}
              width={120}
              textAlign="center"
              lineHeight={1}
              flex={1}
            >
              {`${user.ritUsername}`}
            </Typography>
          </Typography>

          <PrivilegeChip user={user} />
        </Stack>
      </CardActionArea>
    </Card>
  );
}
