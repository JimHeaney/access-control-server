import { Alert, Button, Stack, Typography } from "@mui/material";
import { useIsMobile } from "../../../../common/IsMobileProvider";
import UserAvatar from "../../../../common/UserAvatar";
import FileUploadButton from "../../../../common/FileUploadButton";
import { useMutation } from "@apollo/client/react";
import { toast } from "react-toastify";
import { GET_USER, SET_USER_PROFILE_PICTURE } from "../../../../queries/userQueries";
import { useNavigate, useParams } from "react-router-dom";
import HistoryIcon from "@mui/icons-material/History";
import InfoBlob from "../InfoBlob";
import { format, parseISO } from "date-fns";


interface InfoProps {
  user: any;
}

export default function Info(props: InfoProps) {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { makerspaceID } = useParams<{ makerspaceID: string }>();

  const [setProfilePicture] = useMutation(SET_USER_PROFILE_PICTURE, {
    refetchQueries: [{ query: GET_USER, variables: { id: props.user.id } }],
    onCompleted: () => toast.success("Profile picture updated", { position: "bottom-left" }),
    onError: (e) => toast.error(e.message, { position: "bottom-left" }),
  });


  return (
    <Stack>
      <Stack direction="row" justifyContent="space-between">
        <Stack direction="row" alignItems="center" spacing={2}>
          {
            isMobile
              ? null
              : <UserAvatar
                firstName={props.user.firstName}
                lastName={props.user.lastName}
                profilePicture={props.user.profilePicture}
                size={80}
                fontSize={35}
              />
          }
          <Stack>
            <Typography variant={isMobile ? "h6" : "h5"} component="div" fontWeight={500}>
              {`${props.user.firstName} ${props.user.lastName} (${props.user.ritUsername})`}
            </Typography>
            <Typography>{props.user.pronouns}</Typography>
            <Stack direction="row" spacing={1} mt={0.5}>
              <FileUploadButton
                text={props.user.profilePicture ? "Change picture" : "Upload picture"}
                variant="outlined"
                endpoint="/api/uploads/profile-picture"
                accept="image/png,image/jpeg,image/gif,image/webp"
                unsupportedMessage="profile pictures must be PNG, JPEG, GIF or WebP"
                onUpload={(fileID) => setProfilePicture({ variables: { userID: props.user.id, fileID } })}
              />
              {
                props.user.profilePicture &&
                <Button
                  color="error"
                  onClick={() => setProfilePicture({ variables: { userID: props.user.id, fileID: null } })}
                >
                  Remove
                </Button>
              }
            </Stack>
          </Stack>
        </Stack>
        <Button
          startIcon={<HistoryIcon />}
          variant="contained"
          color="secondary"
          onClick={() => navigate(`/makerspace/${makerspaceID}/history?q=<user:${props.user.id}:`)}
          size={isMobile ? "small" : undefined}
          sx={{
            height: "max-content"
          }}
        >
          View logs
        </Button>
      </Stack>
      {
        isMobile ? null
          : <Stack direction={isMobile ? "row" : "row"} spacing={isMobile ? undefined : 6} justifyContent={isMobile ? "space-between" : undefined}>
            <InfoBlob
              label="Member Since"
              value={format(parseISO(props.user.registrationDate), "MM/dd/yyyy")}
            />
            <InfoBlob
              label="College"
              value={props.user.college}
            />
            <InfoBlob
              label="Expected Graduation"
              value={props.user.expectedGraduation}
            />
          </Stack>
      }
      {
        props.user.archived && <Alert severity="warning" variant="filled">This user is archived!</Alert>
      }
    </Stack>
  )
}