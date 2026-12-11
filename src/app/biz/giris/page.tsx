import { redirect } from "next/navigation";
import { currentUser } from "@/lib/biz/auth";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  if (await currentUser()) redirect("/biz");
  return <LoginForm />;
}
