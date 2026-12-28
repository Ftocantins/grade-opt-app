import AuthLayout from "@/app/(auth)/layout";
import { ConfirmEmail } from "./confirm-email";

export const metadata = {
  title: "Confirmar e-mail",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
} as const;

export default function ConfirmPage() {
  return <AuthLayout><ConfirmEmail /></AuthLayout>;
}
