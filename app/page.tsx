import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import Stats from "@/components/Stats";
import Biography from "@/components/Biography";
import News from "@/components/News";
import Priorities from "@/components/Priorities";
import Columns from "@/components/Columns";
import Initiatives from "@/components/Initiatives";
import OfficialSources from "@/components/OfficialSources";
import Contact from "@/components/Contact";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Marquee />
      <Stats />
      <News />
      <Priorities />
      <Columns />
      <Initiatives />
      <OfficialSources />
      <Biography />
      <Contact />
    </>
  );
}
