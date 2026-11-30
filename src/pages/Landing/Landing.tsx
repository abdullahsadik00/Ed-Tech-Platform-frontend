import '@fontsource-variable/source-serif-4/wght.css';
import { Nav } from './sections/Nav';
import { Hero } from './sections/Hero';
import { Audiences } from './sections/Audiences';
import { HowItWorks } from './sections/HowItWorks';
import { ProductTour } from './sections/ProductTour';
import { Organisations } from './sections/Organisations';
import { Principles } from './sections/Principles';
import { OpenSource } from './sections/OpenSource';
import { Roadmap } from './sections/Roadmap';
import { Faq } from './sections/Faq';
import { FinalCta, Footer } from './sections/Closing';

/**
 * Public landing page ("/"). Every claim describes something that exists in the
 * product today; planned work appears only in the roadmap section, marked as such.
 * Screenshots are of the real app running on demo data.
 */
const Landing = () => (
  <div className="min-h-screen bg-[#fbfaf7] text-zinc-900 antialiased">
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-zinc-900 focus:px-3 focus:py-2 focus:text-sm focus:text-white"
    >
      Skip to content
    </a>
    <Nav />
    <main id="main" tabIndex={-1} className="focus:outline-none">
      <Hero />
      <Audiences />
      <HowItWorks />
      <ProductTour />
      <Organisations />
      <Principles />
      <OpenSource />
      <Roadmap />
      <Faq />
      <FinalCta />
    </main>
    <Footer />
  </div>
);

export default Landing;
