import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

type Payload = Record<string, unknown>;

function record(value: unknown): Payload {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Payload)
    : {};
}

function iso(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000).toISOString() : null;
}

function extractText(payload: Payload): string | null {
  const data = record(payload.messageData);
  if (data.typeMessage === "textMessage") {
    const text = record(data.textMessageData).textMessage;
    return typeof text === "string" ? text : null;
  }
  if (data.typeMessage === "extendedTextMessage") {
    const text = record(data.extendedTextMessageData).text;
    return typeof text === "string" ? text : null;
  }
  return null;
}

export async function processGreenWebhook(payload: Payload) {
  const db = createAdminClient();
  const type = String(payload.typeWebhook ?? "unknown");
  const id = String(payload.idMessage ?? payload.receiptId ?? "");
  const status = String(payload.status ?? payload.statusMessage ?? "");
  const key = id
    ? `${type}:${id}:${type === "outgoingMessageStatus" ? status : "event"}`
    : `${type}:${JSON.stringify(payload)}`;

  if (
    ["incomingMessageReceived", "outgoingMessageReceived", "outgoingAPIMessageReceived", "outgoingMessageStatus"].includes(type)
  ) {
    const sender = record(payload.senderData);
    const messageData = record(payload.messageData);
    const chatId = String(sender.chatId ?? payload.chatId ?? "");

    if (chatId) {
      const timestamp = iso(payload.timestamp);
      const text = extractText(payload);
      const { error: chatError } = await db.from("chats").upsert(
        {
          chat_id: chatId,
          title: String(sender.chatName ?? sender.senderName ?? chatId),
          contact_type: chatId.endsWith("@g.us") ? "group" : "user",
          last_message_at: timestamp,
          last_message_preview: text,
          synced_at: new Date().toISOString(),
        },
        { onConflict: "chat_id" },
      );
      if (chatError) throw chatError;

      if (type === "outgoingMessageStatus") {
        if (id && status) {
          const { error } = await db.from("messages").update({ status }).eq("provider_message_id", id);
          if (error) throw error;
        }
      } else if (id) {
        const senderId = sender.sender;
        const senderName = sender.senderName;
        const messageStatus = payload.statusMessage;
        const { error } = await db.from("messages").upsert(
          {
            provider_message_id: id,
            chat_id: chatId,
            direction: type === "incomingMessageReceived" ? "incoming" : "outgoing",
            message_type: String(messageData.typeMessage ?? "unknown"),
            text_content: text,
            sender_id: typeof senderId === "string" ? senderId : null,
            sender_name: typeof senderName === "string" ? senderName : null,
            status: typeof messageStatus === "string" ? messageStatus : null,
            provider_timestamp: timestamp,
            provider_payload: payload,
          },
          { onConflict: "provider_message_id" },
        );
        if (error) throw error;
      }
    }
  }

  const { error: eventError } = await db.from("webhook_events").insert({
    event_key: key,
    event_type: type,
    payload,
  });
  if (eventError?.code === "23505") return { duplicate: true };
  if (eventError) throw eventError;
  return { stored: true };
}
