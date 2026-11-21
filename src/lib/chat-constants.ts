export const CHAT_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/chefexperto-chat";

export const OPEN_CHAT_EVENT = "chefexperto:open-chat";

export function openChefChat(prompt?: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(OPEN_CHAT_EVENT, { detail: prompt ? { prompt } : undefined })
    );
  }
}
