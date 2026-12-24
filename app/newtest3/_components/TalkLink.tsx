"use client";

/** Jumps straight to the form, rather than racing through the whole story. */
export default function TalkLink({ children }: { children: React.ReactNode }) {
  return (
    <a
      href="#talk"
      className="n3-btn"
      onClick={(e) => {
        e.preventDefault();
        const el = document.getElementById("talk");
        el?.scrollIntoView({ behavior: "instant", block: "start" });
        el?.focus({ preventScroll: true });
      }}
    >
      {children}
    </a>
  );
}
