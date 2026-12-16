import { Button, FormControlLabel, Stack, Switch, TextField, Typography } from "@mui/material";
import FileUploadButton from "../../common/FileUploadButton";
import MakerspaceCard from "../both/homepage/MakerspaceCard";
import { useIsMobile } from "../../common/IsMobileProvider";
import MakerspaceHours from "../../types/MakerspaceHours";
import SaveIcon from '@mui/icons-material/Save';
import { useCallback, useEffect, useState } from "react";
import { useMutation } from "@apollo/client/react";
import { UPDATE_MAKERSPACE } from "../../queries/makerspaceQueries";
import { toast } from "react-toastify";
import StaffActionPicker from "../../common/StaffActionPicker";

interface MakerspaceInforamtionProps {
  id: number;
  name: string;
  subtitle: string | null;
  location: string | null;
  hours: MakerspaceHours[];
  imageUrl: string;
  description: string;
  hiddenStaffActions: string;
  statusControlEnabled: boolean;
}

export default function ManageMakerspaceInformation(props: MakerspaceInforamtionProps) {
  const isMobile = useIsMobile();

  const [updateMakerspace] = useMutation(UPDATE_MAKERSPACE, { refetchQueries: ["GetMakerspaceByID"] });

  const [makerspaceName, setMakerspaceName] = useState(props.name);
  const [makerspaceSubtitle, setMakerspaceSubtitle] = useState(props.subtitle ?? "");
  const [makerspaceLocation, setMakerspaceLocation] = useState(props.location ?? "");
  const [imgUrl, setImgUrl] = useState(props.imageUrl);
  const [description, setDescription] = useState(props.description);
  const [hiddenStaffActions, setHiddenStaffActions] = useState(props.hiddenStaffActions);
  const [statusControlEnabled, setStatusControlEnabled] = useState(props.statusControlEnabled);

  const handleUpdateMakerspace = useCallback(async () => {
    await updateMakerspace({
      variables: { id: props.id, name: makerspaceName, subtitle: makerspaceSubtitle, location: makerspaceLocation, imageUrl: imgUrl, description: description, hiddenStaffActions: hiddenStaffActions, statusControlEnabled: statusControlEnabled },
      onCompleted() {
        toast.success("Updated makerspace");
      },
      onError(error) {
        toast.error(`Failed to update makerspace: ${error.message}`);
      },
    });
  }, [updateMakerspace, props, makerspaceName, makerspaceSubtitle, makerspaceLocation, imgUrl, description, hiddenStaffActions, statusControlEnabled]);

  useEffect(() => {
    if (imgUrl !== props.imageUrl) {
      handleUpdateMakerspace();
    }
  }, [props.imageUrl, imgUrl, handleUpdateMakerspace])

  return (
    <Stack spacing={3} alignItems={"center"} width={isMobile ? "100%" : undefined}>
      <Typography variant="h5" fontWeight={"bold"} alignSelf={"flex-start"}>Makerspace Information</Typography>
      <MakerspaceCard
        id={props.id}
        name={makerspaceName}
        subtitle={makerspaceSubtitle}
        location={makerspaceLocation}
        hours={props.hours}
        imageUrl={imgUrl}
        isMobile={isMobile}
        clickable={false}
      />
      <Stack direction={isMobile ? "column" : "row"} spacing={2} width={"100%"} alignItems={"center"} justifyContent={"center"}>
        <TextField label="Name" value={makerspaceName} onChange={(e) => (setMakerspaceName(e.target.value))} sx={{ width: isMobile ? "100%" : "50%" }} />
        <FileUploadButton
          variant="contained"
          text="Upload Image" cropAspect={16 / 9} displayWidth={500}
          color="info"
          onUpload={(fileName: string) => setImgUrl(fileName)}
          width={isMobile ? "100%" : undefined}
        />
        <Button
          color="primary"
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={() => {
            const changed = makerspaceName !== props.name || makerspaceLocation !== props.location || makerspaceSubtitle !== props.subtitle || description !== props.description || hiddenStaffActions !== props.hiddenStaffActions || statusControlEnabled !== props.statusControlEnabled;
            if (changed) handleUpdateMakerspace();
          }}
          fullWidth={isMobile}
        >
          Save
        </Button>
      </Stack>
      <TextField
        label="Subtitle"
        value={makerspaceSubtitle}
        onChange={(e) => (setMakerspaceSubtitle(e.target.value))}
        sx={{ width: isMobile ? "100%" : "90%" }}
      />
      <TextField
        label="Location"
        value={makerspaceLocation}
        onChange={(e) => (setMakerspaceLocation(e.target.value))}
        sx={{ width: isMobile ? "100%" : "90%" }}
      />
      <TextField
        multiline
        label="Description (Supports Markdown)"
        value={description}
        onChange={(e) => (setDescription(e.target.value))}
        sx={{ width: isMobile ? "100%" : "90%" }}
      />
      <Stack spacing={1} width={isMobile ? "100%" : "90%"}>
        <FormControlLabel
          control={<Switch checked={statusControlEnabled} onChange={(e) => setStatusControlEnabled(e.target.checked)} />}
          label="Let staff set Open / Auto / Closed"
        />
        <Typography variant="body2" color="text.secondary">
          When enabled, staff get a toggle in the makerspace header to mark the space open or temporarily closed. Each day starts Closed until staff choose Open or Auto (or complete a checklist task set to open the shop). Auto follows the posted hours. Press Save to apply.
        </Typography>
      </Stack>
      <Stack spacing={1} width={isMobile ? "100%" : "90%"}>
        <Typography variant="subtitle1" fontWeight="bold">Hidden Staff Actions</Typography>
        <Typography variant="body2" color="text.secondary">
          Checked links are hidden from this makerspace's staff bar (site-wide hidden actions are set by admins under Branding). Press Save to apply.
        </Typography>
        <StaffActionPicker value={hiddenStaffActions} onChange={setHiddenStaffActions} />
      </Stack>
    </Stack>
  );
}