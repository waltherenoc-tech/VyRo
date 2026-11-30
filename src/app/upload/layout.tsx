import { MembersGate } from "@/components/premium/MembersWall";

/** VYRO-only area: members get in, everyone else sees the membership offer. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <MembersGate>{children}</MembersGate>;
}
