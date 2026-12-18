import Journey from "@/components/sections/Journey/Journey";
import Systems from "@/components/sections/Systems/Systems";
import Film from "@/components/sections/Film/Film";
import { videoSources } from "@/lib/videos";
import WhiteLabel from "@/components/sections/WhiteLabel/WhiteLabel";
import Studio from "@/components/sections/Studio/Studio";
import Stack from "@/components/sections/Stack/Stack";
import Services from "@/components/sections/Services/Services";
import Contact from "@/components/sections/Contact/Contact";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import ClientProviders from "@/components/layout/ClientProviders";
import JsonLd from "@/components/seo/JsonLd";
import {
  organizationLd,
  serviceLd,
  systemsItemListLd,
  websiteLd,
} from "@/lib/seo";
import "./journey.css";

export default function Home() {
  // The presentation film joins the page only when its file was uploaded before the build.
  const film = videoSources("odincodex");
  return (
    <ClientProviders>
      <JsonLd
        data={[organizationLd(), websiteLd(), systemsItemListLd(), serviceLd()]}
      />
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none">
        <Journey look="cyber" />
        {film.short && <Film sources={film} />}
        <Systems />
        <WhiteLabel />
        <Studio />
        <Stack />
        <Services />
        <Contact />
      </main>
      <Footer />
    </ClientProviders>
  );
}
