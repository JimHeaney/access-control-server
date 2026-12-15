import CertificateCard from "../../../common/CertificateCard";
import { Module, Submission } from "../../../types/Quiz";

export default function CompletionCertificate({ module, submission }: { module: Module; submission: Submission }) {
  if (!submission?.passed) { return null; }

  return (
    <CertificateCard
      cardTitle="Certificate of Completion"
      statement="has successfully completed"
      subject={module.name}
      date={new Date(+submission.submissionDate)}
    />
  );
}
