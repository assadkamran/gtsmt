import { Button } from '../Button'
import { LineStrip } from './LineStrip'
import { ArrowRight } from 'lucide-react'

export function Hero() {
  return (
    <>
      <section aria-labelledby="hero-h" className="on-dark dotgrid relative overflow-hidden bg-dark-900 text-white">
        <div className="mx-auto max-w-page px-6 py-16 sm:py-20 lg:px-10 lg:py-28">
          <div className="max-w-6xl">
            <span className="eyebrow">SMT equipment · Feeders · Spare parts</span>
            <h1 id="hero-h" className="max-w-5xl text-[clamp(2.25rem,5.2vw,4.5rem)] font-extrabold">Complete SMT Solutions for Modern PCB Manufacturing.</h1>
            <p className="mt-6 max-w-4xl text-[1.1875rem] leading-relaxed text-on-dark">
              From complete SMT production lines to precision feeders, spare parts and manufacturing peripherals, GTSMT supports electronics manufacturers with integrated PCB assembly solutions.
            </p>
            <div className="mt-9 flex flex-wrap gap-3.5">
              <Button href="/smt-solutions" size="lg">Explore SMT Solutions <ArrowRight aria-hidden className="size-[1.125rem]" /></Button>
              <Button href="/request-a-quote" variant="outline-light" size="lg">Request a Quote</Button>
            </div>
          </div>
        </div>
      </section>
      <div className="relative z-20 mx-auto -mt-8 max-w-page px-6 lg:-mt-11 lg:px-10">
        <LineStrip />
      </div>
    </>
  )
}
