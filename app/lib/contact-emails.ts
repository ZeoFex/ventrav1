/**
 * Public VentraPOS contact addresses (Google Workspace groups that reach the team).
 * Company structure (owner, 2026-12-23): VentraPOS has its own support@ and hello@;
 * billing and careers are shared ZeoFex addresses. Every email the app sends replies
 * to one of these, never to the noreply sender.
 */
export const SUPPORT_EMAIL = "support@ventrapos.com";
export const BILLING_EMAIL = "billing@zeofex.com";
/** General enquiries, and the address the team uses to check in with customers. */
export const HELLO_EMAIL = "hello@ventrapos.com";
/** Job applications and feedback to applicants. */
export const CAREERS_EMAIL = "careers@zeofex.com";

/**
 * Product tag at the start of every email subject that can reach a shared inbox
 * (support@, hello@, billing@), so the team can sort mail by product. Ventra Food uses "[Ventra Food]".
 */
export const PRODUCT_TAG = "[VentraPOS]";

export function tagSubject(subject: string): string {
    const s = subject.trim();
    return s.startsWith(PRODUCT_TAG) ? s : `${PRODUCT_TAG} ${s}`;
}
