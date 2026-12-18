import PolicyPage, { policyMetadata } from "@/components/PolicyPage";

// Text: Dashboard → Website content.
export function generateMetadata() {
  return policyMetadata("termsPolicy");
}

export default function TermsAndConditionsPage() {
  return <PolicyPage policyKey="termsPolicy" />;
}
