/** ZeoFex Workspace staff referral codes look like ZF-AMA-7Q2. Anything else is ignored. */
export function normalizeStaffCode(raw: string | null | undefined): string | null {
    const code = (raw ?? "").trim().toUpperCase();
    return /^ZF-[A-Z]{1,4}-[2-9A-Z]{3}$/.test(code) ? code : null;
}
