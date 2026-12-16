import { gql } from "@apollo/client";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
import PrettyModal from "../../../common/PrettyModal";
import { Box, Button, CircularProgress, MenuItem, Select, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { GET_USER_BY_USERNAME_OR_UID, PartialUser } from "../../../queries/userQueries";
import AuditLogEntity from "../audit_logs/AuditLogEntity";
import CloseIcon from '@mui/icons-material/Close';
import CheckIcon from '@mui/icons-material/Check';
import { GET_MAKERSPACES } from "../../../queries/makerspaceQueries";
import RequestWrapper from "../../../common/RequestWrapper";



const SWIPE_IN = gql`
  mutation   SignIntoMakerspaceWithID($makerspaceID: ID!, $id: ID!) {
      signIntoMakerspaceWithID(makerspaceID: $makerspaceID, id: $id) {
      id
    }
  }
`;

export function ManualRoomSignInModal({modalOpen, setModalOpen, makerspaceID}: {modalOpen: boolean, setModalOpen: React.Dispatch<React.SetStateAction<boolean>>, makerspaceID?: number}) {
  const getMakerspacesResult = useQuery<{ makerspaces: { id: number; name: string }[] }>(GET_MAKERSPACES, { skip: makerspaceID !== undefined });
  const [selectedMakerspace, setMakerspace] = useState<number>();
  const makerspace = makerspaceID ?? selectedMakerspace;

  const [swipeIn] = useMutation(SWIPE_IN);

  const [getUser, getUserResult] = useLazyQuery<{ userByUsernameorUID: PartialUser | null }>(GET_USER_BY_USERNAME_OR_UID);
  const getUserSafe: PartialUser | undefined = getUserResult.data?.userByUsernameorUID ?? undefined;

  const [userSearch, setUserSearch] = useState<string>();

  function handleUserSearchChange(e: any) {
    setUserSearch(e.target.value.toLowerCase());

    getUser({ variables: { value: e.target.value.toLowerCase() } });
  }

  function handleSubmit () {
    swipeIn({variables: {makerspaceID: makerspace, id: getUserSafe?.id}}).then((_result) => {
      setModalOpen(false);
      setMakerspace(undefined);
      setUserSearch("");
    });
  }

  const USER_LOADING = (<Stack direction={"row"}>
    <CircularProgress />
    <Typography variant="body1">
      Loading
    </Typography>
  </Stack>);

  const USER_NOT_FOUND = (<Stack direction={"row"}>
    <CloseIcon color="error" />
    <Typography variant="body1">
      User Not Found
    </Typography>
  </Stack>);

  const USER_FOUND = (<Stack direction={"row"}>
    <CheckIcon color="success" />
    <Typography variant="body1">
      Found: <AuditLogEntity entityCode={`user:${getUserSafe?.id}:${getUserSafe?.firstName} ${getUserSafe?.lastName}`} />
    </Typography>
  </Stack>);

  const USER_STATE = getUserResult.loading ? USER_LOADING
    : (!getUserSafe ? USER_NOT_FOUND : USER_FOUND);

  return (
    <PrettyModal open={modalOpen} onClose={() => setModalOpen(false)}>
      <Typography variant="h5">Manual Sign-In</Typography>

      {makerspaceID === undefined && (
      <RequestWrapper loading={getMakerspacesResult.loading} error={getMakerspacesResult.error}>
        <Box my={5} height={100}>
          <Typography mb={2} variant="body1">Select Makerspace</Typography>
          <Select value={makerspace} onChange={(e) => setMakerspace(e.target.value as number)} fullWidth>
            {getMakerspacesResult.data?.makerspaces.map((m) => (
              <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>
            ))}
          </Select>
        </Box>
      </RequestWrapper>
      )}

      <Box my={5} height={100}>
        <Typography mb={2} variant="body1">Enter User Card ID or Username</Typography>
        <TextField label="Find User" placeholder="ex: 1234567890 or abc1234" value={userSearch} onChange={handleUserSearchChange} sx={{minWidth: "70%"}} />
        {USER_STATE}
      </Box>
      
      <Button fullWidth variant="contained" onClick={handleSubmit} disabled={!getUserSafe || !makerspace}>Sign-In</Button>
    </PrettyModal>
  );
}