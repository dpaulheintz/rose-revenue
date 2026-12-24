import { getImageProps } from "next/image";
import LeadForm from "./LeadForm";
import Logo from "./Logo";

/** The page ends on the road: the original artwork rises out of the live sky. */
export default function Talk() {
  const common = { alt: "", fill: true, sizes: "100vw" } as const;
  const { props: { srcSet: wide } } = getImageProps({ ...common, src: "/hero.webp", quality: 80 });
  const { props } = getImageProps({ ...common, src: "/hero-mobile.webp", quality: 75 });
  return (
    <section id="talk" className="n2-talk" data-glow="0.75,0.05,1.3,0.5,0.95;0.5,0.55,1.5,1.3,0.8" data-glow-wide="0.3,0.2,0.75,0.7,1.0;0.9,0.75,0.8,0.7,0.8" aria-labelledby="n2-talk-h">
      <picture className="n2-road">
        <source media="(min-width: 640px)" srcSet={wide} />
        <img {...props} alt="" loading="lazy" />
      </picture>
      <div className="n2-wrap">
        <h2 id="n2-talk-h" className="n2-h1">Get the most out of your business.</h2>
        <LeadForm />
      </div>
      <footer className="n2-foot"><div className="n2-wrap"><Logo /><p>Columbus, Ohio</p></div></footer>
    </section>
  );
}
