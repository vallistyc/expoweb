import { Suspense } from "react";
import Hero from "./section/Hero";
import QuickAccess from "./section/QuickAccess";
import About from "./section/About";
import Universities from "./section/Universities";
import Pemateri from "./section/Pemateri";
import Jobfair from "./section/Jobfair";
import Timeline from "./section/Timeline";
import FAQ from "./section/FAQ";

export default function Home() {
  return (
    <>
      <main className="bg-black">
        <Hero />
        <QuickAccess />
        <About />
        <Suspense fallback={<UniversitiesLoading />}>
          <Universities />
        </Suspense>
        <Suspense fallback={<PemateriLoading />}>
          <Pemateri />
        </Suspense>
        <Suspense fallback={<LembagaLoading />}>
          <Jobfair />
        </Suspense>
        <div id="timeline">
          <Timeline />
        </div>
        <div id="faq">
          <Suspense fallback={<FaqLoading />}>
            <FAQ />
          </Suspense>
        </div>
      </main>
    </>
  );
}

function UniversitiesLoading() {
  return (
    <section className="flex min-h-32 items-center justify-center bg-black">
      <p className="text-[#EEC57A]">Memuat daftar perguruan tinggi...</p>
    </section>
  );
}
function PemateriLoading() {
  return (
    <section className="flex min-h-32 items-center justify-center bg-black">
      <p className="text-[#EEC57A]">Memuat daftar pemateri...</p>
    </section>
  );
}
function LembagaLoading() {
  return (
    <section className="flex min-h-32 items-center justify-center bg-black">
      <p className="text-[#EEC57A]">Memuat daftar lembaga...</p>
    </section>
  );
}
function FaqLoading() {
  return (
    <section className="flex min-h-32 items-center justify-center bg-[#f4ecdc]">
      <p className="text-[#9b5c31]">Memuat FAQ...</p>
    </section>
  );
}