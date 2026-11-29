import Reveal from "../components/Reveal";
import { clients } from "../data/clients";

function LogoRow({ duplicate = false }) {
  return (
    <ul
      aria-hidden={duplicate || undefined}
      className={`flex shrink-0 items-center gap-12 pr-12 sm:gap-16 sm:pr-16 ${duplicate ? "marquee-duplicate" : ""}`}
    >
      {clients.map((client) => (
        <li key={client.name} className="shrink-0">
          <img
            src={client.logo}
            alt={duplicate ? "" : client.name}
            width={240}
            height={64}
            loading="lazy"
            decoding="async"
            className="h-10 w-auto opacity-60 grayscale transition-[filter,opacity] duration-500 hover:opacity-100 hover:grayscale-0 sm:h-12"
          />
        </li>
      ))}
    </ul>
  );
}

export default function TrustedClients() {
  return (
    <section aria-labelledby="clients-title" className="border-y border-line bg-paper py-16 md:py-20">
      <Reveal className="container-x">
        <h2
          id="clients-title"
          className="text-center font-sub text-sm font-semibold tracking-[0.18em] text-muted uppercase"
        >
          Brands That Trust Our Spark
        </h2>
      </Reveal>

      <div className="marquee mt-10 overflow-hidden">
        <div className="marquee-track flex w-max animate-marquee">
          <LogoRow />
          <LogoRow duplicate />
        </div>
      </div>
    </section>
  );
}
