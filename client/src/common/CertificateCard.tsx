import { useEffect, useState } from "react";
import { Box, Button, Card, CardContent, Typography } from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import FallbackLogo from "../assets/shed logo orange white.png";
import { makeCDNLink } from "./ImageFinder";
import { useMakeTheme } from "./MakeThemeProvider";
import { useBranding } from "./BrandingProvider";
import { useCurrentUser } from "./CurrentUserProvider";

const PRINT_CSS = `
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

interface CertificateCardProps {
  /** Heading of the on-screen card */
  cardTitle: string;
  /** Text between the user's name and the subject, e.g. "has successfully completed" */
  statement: string;
  /** Training or equipment name */
  subject: string;
  date: Date;
}

// Shows a print button; the certificate itself is only rendered while printing so several can share a page.
export default function CertificateCard({ cardTitle, statement, subject, date }: CertificateCardProps) {
  const currentUser = useCurrentUser();
  const makeTheme = useMakeTheme();
  const branding = useBranding();
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (!printing) { return; }
    const handle = requestAnimationFrame(() => {
      window.print();
      setPrinting(false);
    });
    return () => cancelAnimationFrame(handle);
  }, [printing]);

  const preferred = currentUser.preferredName?.trim();
  const name = preferred ? preferred : `${currentUser.firstName} ${currentUser.lastName}`;
  const dateText = date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const logo = branding.certificateWatermarkUrl !== "" ? branding.certificateWatermarkUrl
    : makeTheme.logo !== "" ? makeCDNLink(makeTheme.logo) : FallbackLogo;
  const text = { fontFamily: "inherit", position: "relative" } as const;

  return (
    <>
      <Card sx={{ width: "100%" }}>
        <CardContent>
          <Typography variant="h5" gutterBottom>{cardTitle}</Typography>
          <Button variant="contained" startIcon={<PrintIcon />} sx={{ textTransform: "none" }} onClick={() => setPrinting(true)}>
            Print certificate
          </Button>
        </CardContent>
      </Card>
      {printing && <>
        <style>{PRINT_CSS}</style>
        <Box className="certificate-print" sx={{ display: "none", alignItems: "center", justifyContent: "center", color: "#222", fontFamily: "Georgia, serif" }}>
          <Box sx={{
            position: "relative", width: "100%", height: "100%", boxSizing: "border-box",
            border: "10px double #b8860b", display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", textAlign: "center", overflow: "hidden", padding: "40px"
          }}>
            <Box component="img" src={logo} alt="" sx={{
              position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
              width: "60%", opacity: 0.08, pointerEvents: "none"
            }} />
            <Typography sx={{ ...text, fontSize: 48, letterSpacing: 3 }}>Certificate of Completion</Typography>
            <Typography sx={{ ...text, fontSize: 22, mt: 4, fontStyle: "italic" }}>This certifies that</Typography>
            <Typography sx={{ ...text, fontSize: 44, my: 2, borderBottom: "2px solid #b8860b", px: 6 }}>{name}</Typography>
            <Typography sx={{ ...text, fontSize: 22, fontStyle: "italic" }}>{statement}</Typography>
            <Typography sx={{ ...text, fontSize: 36, fontWeight: "bold", my: 2 }}>{subject}</Typography>
            <Typography sx={{ ...text, fontSize: 22, mt: 2 }}>on {dateText}</Typography>
          </Box>
        </Box>
      </>}
    </>
  );
}
