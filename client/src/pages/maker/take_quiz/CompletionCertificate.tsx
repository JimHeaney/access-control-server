import { Box, Button, Card, CardContent, Typography } from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import FallbackLogo from "../../../assets/shed logo orange white.png";
import { makeCDNLink } from "../../../common/ImageFinder";
import { useMakeTheme } from "../../../common/MakeThemeProvider";
import { useBranding } from "../../../common/BrandingProvider";
import { useCurrentUser } from "../../../common/CurrentUserProvider";
import { Module, Submission } from "../../../types/Quiz";

const PRINT_CSS = `
.certificate-print { display: none; }
@page { size: landscape; margin: 0.5in; }
@media print {
  body * { visibility: hidden !important; }
  .certificate-print, .certificate-print * { visibility: visible !important; }
  .certificate-print {
    display: flex !important;
    position: fixed;
    inset: 0;
    background: #fff;
    z-index: 99999;
  }
}
`;

export default function CompletionCertificate({ module, submission }: { module: Module; submission: Submission }) {
  const currentUser = useCurrentUser();
  const makeTheme = useMakeTheme();
  const branding = useBranding();

  if (!submission?.passed) { return null; }

  const preferred = currentUser.preferredName?.trim();
  const name = preferred ? preferred : `${currentUser.firstName} ${currentUser.lastName}`;
  const date = new Date(+submission.submissionDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const logo = branding.certificateWatermarkUrl !== "" ? branding.certificateWatermarkUrl
    : makeTheme.logo !== "" ? makeCDNLink(makeTheme.logo) : FallbackLogo;

  return (
    <>
      <style>{PRINT_CSS}</style>
      <Card sx={{ width: "100%" }}>
        <CardContent>
          <Typography variant="h5" gutterBottom>Certificate of Completion</Typography>
          <Button variant="contained" startIcon={<PrintIcon />} sx={{ textTransform: "none" }} onClick={() => window.print()}>
            Print certificate
          </Button>
        </CardContent>
      </Card>
      <Box
        className="certificate-print"
        sx={{ alignItems: "center", justifyContent: "center", color: "#222", fontFamily: "Georgia, serif" }}
      >
        <Box sx={{
          position: "relative", width: "100%", height: "100%", boxSizing: "border-box",
          border: "10px double #b8860b", display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", textAlign: "center", overflow: "hidden", padding: "40px"
        }}>
          <Box component="img" src={logo} alt="" sx={{
            position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
            width: "60%", opacity: 0.08, pointerEvents: "none"
          }} />
          <Typography sx={{ fontSize: 48, fontFamily: "inherit", letterSpacing: 3, position: "relative" }}>
            Certificate of Completion
          </Typography>
          <Typography sx={{ fontSize: 22, mt: 4, fontStyle: "italic", fontFamily: "inherit", position: "relative" }}>
            This certifies that
          </Typography>
          <Typography sx={{ fontSize: 44, my: 2, borderBottom: "2px solid #b8860b", px: 6, fontFamily: "inherit", position: "relative" }}>
            {name}
          </Typography>
          <Typography sx={{ fontSize: 22, fontStyle: "italic", fontFamily: "inherit", position: "relative" }}>
            has successfully completed
          </Typography>
          <Typography sx={{ fontSize: 36, fontWeight: "bold", my: 2, fontFamily: "inherit", position: "relative" }}>
            {module.name}
          </Typography>
          <Typography sx={{ fontSize: 22, mt: 2, fontFamily: "inherit", position: "relative" }}>
            on {date}
          </Typography>
        </Box>
      </Box>
    </>
  );
}
