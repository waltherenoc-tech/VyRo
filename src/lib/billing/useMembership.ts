"use client";

import { useSession } from "../store/session";
import { usePremium } from "./usePremium";

/**
 * Whether this person can watch VYRO's own videos. YouTube stays free for everyone.
 * `checking` is true until the account and membership status are known.
 */
export function useMembership() {
  const { ready, user } = useSession();
  const p = usePremium();
  const checking = !ready || !p.loaded;
  return { checking, locked: !checking && p.membersOnly && !p.member, signedIn: Boolean(user), status: p };
}
