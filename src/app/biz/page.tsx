import { redirect } from "next/navigation";
import { currentUser } from "@/lib/biz/auth";
import { getState } from "@/lib/biz/data";
import App from "./_ui/App";

export default async function BizPage() {
  const user = await currentUser();
  if (!user) redirect("/biz/giris");
  const initial = await getState(user.id);
  return <App initial={initial} />;
}
