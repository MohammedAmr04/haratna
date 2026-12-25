import type { OrnamentType } from "../scene/slots";

export type OwnerMessage = {
  id: string;
  slotId: string;
  type: OrnamentType;
  color: string;
  message: string;
  senderName: string | undefined;
  isAnonymous: boolean;
  opened: boolean;
};

export const ownerMessageFixture: OwnerMessage[] = [
  { id: "message-1", slotId: "v1-rope-a-02", type: "lantern", color: "gold", message: "رمضان كريم يا أمينة، ربنا يديم ضحكتك وينور أيامك.", senderName: "نور", isAnonymous: false, opened: false },
  { id: "message-2", slotId: "v1-rope-a-04", type: "star", color: "gold", message: "أحلى ليالي رمضان هي اللي بنقضيها سوا.", senderName: undefined, isAnonymous: true, opened: false },
  { id: "message-3", slotId: "v1-rope-a-06", type: "heart", color: "terracotta", message: "وحشتينا! مستنيين فطارنا سوا زي كل سنة.", senderName: "سلمى", isAnonymous: false, opened: true },
];
