import PolicyPage, { policyMetadata } from "@/components/PolicyPage";

// Text: Dashboard → Website content.
export function generateMetadata() {
  return policyMetadata("privacyPolicy");
}

export default function PrivacyPolicyPage() {
  return <PolicyPage policyKey="privacyPolicy" />;
}
