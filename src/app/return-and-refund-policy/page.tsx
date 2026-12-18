import PolicyPage, { policyMetadata } from "@/components/PolicyPage";

// Text: Dashboard → Website content.
export function generateMetadata() {
  return policyMetadata("refundPolicy");
}

export default function ReturnAndRefundPolicyPage() {
  return <PolicyPage policyKey="refundPolicy" />;
}
