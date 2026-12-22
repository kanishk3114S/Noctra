import { redirect } from "next/navigation";

/** The landing page gets its own phase. Until then the app is the front door. */
export default function RootPage() {
  redirect("/dashboard");
}
