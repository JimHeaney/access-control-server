import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Box, Button, Card, CardContent, Typography } from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import FallbackLogo from "../assets/makeacs-logo-horizontal.png";
import { makeCDNLink } from "./ImageFinder";
import { useMakeTheme } from "./MakeThemeProvider";
import { useBranding } from "./BrandingProvider";
import { useIsMobile } from "./IsMobileProvider";
import { useCurrentUser } from "./CurrentUserProvider";

// Everything except the certificate is removed from layout while printing so it fits on exactly one page.
// A zero page margin also keeps browsers from adding their header and footer text.
const PRINT_CSS = `
.certificate-print { display: none; }
@page { size: landscape; margin: 0; }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; height: auto !important; overflow: hidden !important; }
  body > *:not(.certificate-print) { display: none !important; }
  .certificate-print {
    display: block !important;
    width: 100vw;
    height: 100vh;
    box-sizing: border-box;
    padding: 0.45in;
    background: #fff;
    overflow: hidden;
    break-inside: avoid;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
`;

interface CertificateCardProps {
  /** Optional heading of the on-screen card; without it only the button is shown */
  cardTitle?: string;
  /** Text between the user's name and the subject, e.g. "has successfully completed" */
  statement: string;
  /** Training or equipment name */
  subject: string;
  date: Date;
}

// Shows a print button; the certificate itself is only rendered while printing so several can share a page.
export default function CertificateCard({ cardTitle, statement, subject, date }: CertificateCardProps) {
  const isMobile = useIsMobile();
  const currentUser = useCurrentUser();
  const makeTheme = useMakeTheme();
  const branding = useBranding();
  const [printing, setPrinting] = useState(false);

  // The preferred name only replaces the first name so a certificate can't be made out in someone else's name
  const preferred = currentUser.preferredName?.trim();
  const name = `${preferred ? preferred : currentUser.firstName} ${currentUser.lastName}`.trim();
  const dateText = date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const logo = branding.certificateWatermarkUrl !== "" ? branding.certificateWatermarkUrl
    : makeTheme.logo !== "" ? makeCDNLink(makeTheme.logo) : FallbackLogo;
  const customWatermark = branding.certificateWatermarkUrl !== "";

  // Wait for the watermark to load, otherwise it is missing from the print
  useEffect(() => {
    if (!printing) { return; }
    let cancelled = false;
    const finish = () => {
      if (cancelled) { return; }
      requestAnimationFrame(() => {
        window.print();
        setPrinting(false);
      });
    };
    const image = new Image();
    image.onload = finish;
    image.onerror = finish;
    image.src = logo;
    return () => { cancelled = true; };
  }, [printing, logo]);

  const printButton = (
    <Button variant="contained" startIcon={<PrintIcon />} sx={{ textTransform: "none" }} onClick={() => setPrinting(true)}>
      Print Certificate
    </Button>
  );
  const text = { fontFamily: "inherit", position: "relative" } as const;

  return (
    <>
      {cardTitle
        ? <Card sx={{ width: isMobile ? "90vw" : 0.85 }}>
          <CardContent>
            <Typography variant="h5" gutterBottom>{cardTitle}</Typography>
            {printButton}
          </CardContent>
        </Card>
        : printButton}
      {printing && createPortal(
        <>
          <style>{PRINT_CSS}</style>
          <Box className="certificate-print" sx={{ color: "#222", fontFamily: "Georgia, serif" }}>
            <Box sx={{
              position: "relative", width: "100%", height: "100%", boxSizing: "border-box",
              border: "10px double #b8860b", display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center", textAlign: "center", overflow: "hidden", padding: "30px"
            }}>
              <Box component="img" src={logo} alt="" sx={{
                position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
                width: "60%", opacity: customWatermark ? 0.1 : 0.08, pointerEvents: "none",
                // Built-in logos are partly white, so flatten them to one dark color to keep the whole logo visible
                filter: customWatermark ? "none" : "brightness(0)"
              }} />
              <Typography sx={{ ...text, fontSize: 48, letterSpacing: 3 }}>Certificate of Completion</Typography>
              <Typography sx={{ ...text, fontSize: 22, mt: 4, fontStyle: "italic" }}>This certifies that</Typography>
              <Typography sx={{ ...text, fontSize: 44, my: 2, borderBottom: "2px solid #b8860b", px: 6 }}>{name}</Typography>
              <Typography sx={{ ...text, fontSize: 22, fontStyle: "italic" }}>{statement}</Typography>
              <Typography sx={{ ...text, fontSize: 36, fontWeight: "bold", my: 2 }}>{subject}</Typography>
              <Typography sx={{ ...text, fontSize: 22, mt: 2 }}>on {dateText}</Typography>
            </Box>
          </Box>
        </>,
        document.body
      )}
    </>
  );
}
