import { Checkbox, FormControl, FormControlLabel, FormGroup, FormLabel, Radio, RadioGroup, Stack, TextField } from "@mui/material";
import ThemedMarkdown from "../../../common/ThemedMarkdown";
import { makeCDNLink } from "../../../common/ImageFinder";
import { ReservationAnswers, ReservationBlock } from "../../../types/ReservationForm";

/** The manager-defined text, images and questions shown beside the reservation calendar */
export default function ReservationFormFields(props: {
  blocks: ReservationBlock[];
  answers: ReservationAnswers;
  onChange: (answers: ReservationAnswers) => void;
  /** questions are only shown while a time slot is selected */
  showQuestions: boolean;
}) {
  const setAnswer = (id: string, values: string[]) => props.onChange({ ...props.answers, [id]: values });

  return (
    <Stack spacing={2}>
      {props.blocks.map((block) => {
        if (block.type === "markdown") {
          return <ThemedMarkdown key={block.id}>{block.text ?? ""}</ThemedMarkdown>;
        }
        if (block.type === "image") {
          return <img key={block.id} src={makeCDNLink(block.image)} alt={block.alt ?? ""} style={{ maxWidth: "100%", alignSelf: "center" }} />;
        }
        if (!props.showQuestions) {
          return null;
        }

        const values = props.answers[block.id] ?? [];

        if (block.questionType === "single") {
          return (
            <FormControl key={block.id} required={block.required}>
              <FormLabel>{block.label}</FormLabel>
              <RadioGroup value={values[0] ?? ""} onChange={(e) => setAnswer(block.id, [e.target.value])}>
                {(block.options ?? []).map((o) => <FormControlLabel key={o} value={o} label={o} control={<Radio />} />)}
              </RadioGroup>
            </FormControl>
          );
        }

        if (block.questionType === "multi") {
          return (
            <FormControl key={block.id} required={block.required}>
              <FormLabel>{block.label}</FormLabel>
              <FormGroup>
                {(block.options ?? []).map((o) => (
                  <FormControlLabel
                    key={o}
                    label={o}
                    control={
                      <Checkbox
                        checked={values.includes(o)}
                        onChange={(e) => setAnswer(block.id, e.target.checked ? [...values, o] : values.filter((v) => v !== o))}
                      />
                    }
                  />
                ))}
              </FormGroup>
            </FormControl>
          );
        }

        return (
          <TextField
            key={block.id}
            label={block.label}
            required={block.required}
            value={values[0] ?? ""}
            onChange={(e) => setAnswer(block.id, [e.target.value])}
          />
        );
      })}
    </Stack>
  );
}
