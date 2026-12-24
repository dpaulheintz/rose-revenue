import { getImageProps } from "next/image";
import JobRoad from "./_components/JobRoad";
import LeadForm from "./_components/LeadForm";
import Logo from "./_components/Logo";
import Money from "./_components/Money";
import Night from "./_components/Night";
import Proof from "./_components/Proof";
import Signs from "./_components/Signs";
import Story from "./_components/Story";
import TalkLink from "./_components/TalkLink";

function Artwork() {
  const common = { alt: "", fill: true, sizes: "100vw" } as const;
  // A phone shows a tall slice of a wide picture, then zooms in, so it gets the full-size file.
  const { props } = getImageProps({ ...common, src: "/hero.webp", quality: 75 });
  return (
    <div data-art className="n3-art" aria-hidden="true">
      <img {...props} alt="" fetchPriority="high" loading="eager" />
    </div>
  );
}

export default function Newtest3() {
  return (
    <>
      <Artwork />
      <Story />
      <main id="main">
        <section data-s="sunset" className="n3-sunset">
          <div className="n3-stage">
            <div data-hero-copy className="n3-hero">
              <Logo />
              <h1 className="n3-h1">I build the tools your business wishes existed.</h1>
              <p className="n3-lede">One system, built around how you already work.</p>
              <TalkLink>Tell me what&rsquo;s slowing you down</TalkLink>
            </div>
          </div>
        </section>
        <Night />
        <JobRoad />
        <Money />
        <Proof />
        <Signs />
        <section data-s="form" id="talk" tabIndex={-1} className="n3-talk" aria-labelledby="n3-talk-h">
          <h2 id="n3-talk-h" className="n3-h2">Get the most out of your business.</h2>
          <LeadForm />
        </section>
      </main>
      <footer className="n3-foot"><Logo /><p>Columbus, Ohio</p></footer>
    </>
  );
}
