// src/app/page.tsx - the server reads the cookie and decides which screen to send.
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { Workspace } from "@/components/Workspace";
import { currentUser } from "@/lib/auth";

async function Screen() {
  const user = await currentUser();
  return user ? <Workspace email={user.email} /> : <AuthForm />;
}

export default function Home() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <Screen />
    </Suspense>
  );
}
