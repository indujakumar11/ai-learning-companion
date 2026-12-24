// src/app/page.tsx - the chat needs localStorage, so it is drawn in the browser only.
"use client";
import dynamic from "next/dynamic";

const Chat = dynamic(() => import("@/components/Chat"), {
  ssr: false,
  loading: () => <p className="chat">Opening the chat…</p>,
});

export default function Home() {
  return <Chat />;
}
