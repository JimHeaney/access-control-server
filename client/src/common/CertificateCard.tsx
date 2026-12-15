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
const GOLD = "#b8860b";
const GOLD_DARK = "#8a6508";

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
          <Box className="certificate-print" sx={{ color: "#2b2b2b", fontFamily: "Georgia, 'Times New Roman', serif" }}>
            <Box sx={{ position: "relative", width: "100%", height: "100%", boxSizing: "border-box", border: `3px solid ${GOLD}`, padding: "12px" }}>
              <Box sx={{
                position: "relative", width: "100%", height: "100%", boxSizing: "border-box", border: `1px solid ${GOLD}`,
                outline: `6px double ${GOLD}`, outlineOffset: "-14px", overflow: "hidden",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "36px 48px"
              }}>
                {[{ top: 6, left: 6 }, { top: 6, right: 6 }, { bottom: 6, left: 6 }, { bottom: 6, right: 6 }].map((pos, i) => (
                  <Box key={i} sx={{ position: "absolute", width: 14, height: 14, background: GOLD, transform: "rotate(45deg)", ...pos }} />
                ))}
                <Box component="img" src={logo} alt="" sx={{
                  position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
                  width: "55%", opacity: customWatermark ? 0.1 : 0.07, pointerEvents: "none",
                  // Built-in logos can be partly white, so flatten them to one dark color to keep the whole logo visible
                  filter: customWatermark ? "none" : "brightness(0)"
                }} />
                <Typography sx={{ ...text, fontSize: 60, letterSpacing: 12, lineHeight: 1.1, color: GOLD_DARK }}>CERTIFICATE</Typography>
                <Typography sx={{ ...text, fontSize: 20, letterSpacing: 8, mt: 0.5 }}>OF COMPLETION</Typography>
                <Box sx={{ ...text, display: "flex", alignItems: "center", gap: 1.5, my: 2.5, width: "40%" }}>
                  <Box sx={{ flex: 1, height: "1px", background: GOLD }} />
                  <Box sx={{ width: 10, height: 10, background: GOLD, transform: "rotate(45deg)" }} />
                  <Box sx={{ flex: 1, height: "1px", background: GOLD }} />
                </Box>
                <Typography sx={{ ...text, fontSize: 20, fontStyle: "italic" }}>This certifies that</Typography>
                <Typography sx={{ ...text, fontSize: 54, fontStyle: "italic", my: 1.5, px: 8, pb: 0.5, borderBottom: `2px solid ${GOLD}` }}>{name}</Typography>
                <Typography sx={{ ...text, fontSize: 20, fontStyle: "italic" }}>{statement}</Typography>
                <Typography sx={{ ...text, fontSize: 38, fontWeight: "bold", my: 1.5, color: GOLD_DARK }}>{subject}</Typography>
                <Box sx={{ ...text, display: "flex", justifyContent: "space-between", alignItems: "flex-end", width: "80%", mt: 4 }}>
                  <Box sx={{ width: "30%" }}>
                    <Typography sx={{ ...text, fontSize: 20, pb: 0.5, borderBottom: "1px solid #2b2b2b" }}>{dateText}</Typography>
                    <Typography sx={{ ...text, fontSize: 13, letterSpacing: 3, mt: 0.5 }}>DATE</Typography>
                  </Box>
                  <Box component="svg" viewBox="0 0 100 100" sx={{ width: 90, height: 90, flexShrink: 0 }}>
                    <circle cx="50" cy="50" r="46" fill={GOLD} />
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#fff" strokeWidth="2" />
                    <polygon fill="#fff" points="50,22 57,42 78,42 61,54 67,75 50,62 33,75 39,54 22,42 43,42" />
                  </Box>
                  <Box sx={{ width: "30%" }}>
                    <Typography sx={{ ...text, fontSize: 20, pb: 0.5, borderBottom: "1px solid #2b2b2b" }}>{makeTheme.title}</Typography>
                    <Typography sx={{ ...text, fontSize: 13, letterSpacing: 3, mt: 0.5 }}>ISSUED BY</Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
        </>,
        document.body
      )}
    </>
  );
}
