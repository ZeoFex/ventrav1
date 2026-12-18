/**
 * Soft VentraPOS-green background for the sign-in, sign-up and recovery pages:
 * two blurred glows and a faint dot grid, so the form side is not a flat empty colour.
 */
export function AuthBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#f4f8f6] dark:bg-[#070908]">
      <div className="absolute -right-40 -top-40 size-[38rem] rounded-full bg-[#6ffbbe]/35 blur-[120px] dark:bg-[#006c49]/35" />
      <div className="absolute -bottom-48 left-[30%] size-[34rem] rounded-full bg-[#006c49]/20 blur-[120px] dark:bg-[#6ffbbe]/10" />
      <div className="absolute right-[12%] top-[45%] size-[16rem] rounded-full bg-[#ffc220]/20 blur-[100px] dark:bg-[#ffc220]/[0.06]" />
      <div
        className="absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage: "radial-gradient(rgba(0,53,39,0.25) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          maskImage: "radial-gradient(ellipse at 70% 40%, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 70% 40%, black 30%, transparent 75%)",
        }}
      />
    </div>
  );
}
