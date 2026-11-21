"use client";

import { openChefChat } from "@/lib/chat-constants";

export default function OpenChatButton({
  label = "Preguntar al Chef IA 👨‍🍳",
  prompt,
  className = "btn btn-buy",
}: {
  label?: string;
  prompt?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => openChefChat(prompt)}
      className={`cursor-pointer ${className}`}
      data-magnetic
    >
      {label}
    </button>
  );
}
