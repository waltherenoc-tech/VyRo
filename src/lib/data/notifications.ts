import type { Notification } from "../types";
import { videos } from "./demo-catalog";

const v = (id: string) => videos.find((x) => x.id === id)!;
const ago = (h: number) => new Date(new Date("2026-11-26T15:00:00Z").getTime() - h * 3_600_000).toISOString();

/** Demo notifications. Phase 12 replaces these with rows from the notifications table. */
export const demoNotifications: Notification[] = [
  { id: "n1", kind: "upload", actorCreatorId: "c3", text: `The Long Table uploaded: ${v("v36").title}`, href: "/watch/v36", createdAt: ago(2), thumbnailUrl: v("v36").thumbnailUrl },
  { id: "n2", kind: "upload", actorCreatorId: "c9", text: `Signal Desk uploaded: ${v("v8").title}`, href: "/watch/v8", createdAt: ago(6), thumbnailUrl: v("v8").thumbnailUrl },
  { id: "n3", kind: "reply", actorCreatorId: "c8", text: "Professor Plot replied to your comment: \"Great question, there's a whole video on that coming.\"", href: "/watch/v7", createdAt: ago(9) },
  { id: "n4", kind: "upload", actorCreatorId: "c2", text: `Pixel Forge uploaded: ${v("v2").title}`, href: "/watch/v2", createdAt: ago(12), thumbnailUrl: v("v2").thumbnailUrl },
  { id: "n5", kind: "engagement", actorCreatorId: "c10", text: "Your comment on \"Sketch: the group chat has a new member\" got 120 likes", href: "/watch/v33", createdAt: ago(14) },
  { id: "n6", kind: "subscriber", actorCreatorId: "c13", text: "Kit & Kettle subscribed to your channel", href: "/channel/kitandkettle", createdAt: ago(30) },
];
