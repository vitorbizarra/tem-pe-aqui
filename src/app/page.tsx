import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import type { ReactNode } from "react";

import { LeafMark } from "@/components/layout/leaf-mark";

import mapPhone from "../../docs/screenshots/01-map-phone.png";
import nearbyPhone from "../../docs/screenshots/02-nearby-phone.png";
import searchPhone from "../../docs/screenshots/03-search-phone.png";
import detailsPhone from "../../docs/screenshots/04-plant-details-phone.png";
import mapDesktop from "../../docs/screenshots/05-map-desktop.png";
import registerPlantPhone from "../../docs/screenshots/07-register-plant-phone.png";
import registerLocationPhone from "../../docs/screenshots/08-register-location-phone.png";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/** Query keys of the map. Links shared before the map moved to /mapa carry them. */
const MAP_PARAMS = ["pe", "especie", "uso", "novo"];

/** Usage filters, in the map's order; each opens the map filtered by it. */
const USES = [
  { slug: "cha", label: "Chá" },
  { slug: "tempero", label: "Tempero" },
  { slug: "panc", label: "PANC" },
  { slug: "fruta", label: "Fruta" },
  { slug: "medicinal", label: "Medicinal" },
  { slug: "religioso", label: "Uso religioso" },
  { slug: "ornamental", label: "Ornamental" },
];

const PLANTS = [
  "Arruda",
  "Boldo",
  "Pitanga",
  "Ora-pro-nóbis",
  "Beldroega",
  "Vinagreira",
  "Bertalha",
  "Capim-santo",
  "Orégano",
  "Amora",
  "Hortelã",
  "Espada-de-são-jorge",
];

export default async function LandingPage({ searchParams }: Props) {
  const params = await searchParams;
  if (MAP_PARAMS.some((key) => params[key] !== undefined)) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      for (const item of Array.isArray(value) ? value : [value]) {
        if (item !== undefined) query.append(key, item);
      }
    }
    permanentRedirect(`/mapa?${query.toString()}`);
  }

  return (
    <div className="flex flex-col">
      <Hero />
      <PlantTicker />
      <HowItWorks />
      <Uses />
      <DesktopShowcase />
      <Register />
      <Community />
      <Privacy />
      <FinalCall />
      <Footer />
    </div>
  );
}

function Hero() {
  return (
    <section className="overflow-hidden px-4 pt-10 pb-16 sm:pt-16 lg:pb-24">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col items-start gap-6">
          <span className="badge bg-mint">Mapa colaborativo e gratuito</span>
          <h1 className="text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
            Ache o{" "}
            <span className="inline-block -rotate-2 rounded-lg border-3 border-ink bg-lime px-2 shadow-brutal">
              pé de planta
            </span>{" "}
            mais perto de você.
          </h1>
          <p className="max-w-xl text-lg text-ink-muted sm:text-xl">
            Arruda, boldo, pitanga, ora-pro-nóbis, PANC, ervas de chá e de reza: veja no mapa onde cada uma
            está plantada e vá até lá. Conhece um pé? Coloque no mapa para outras pessoas acharem.
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/mapa" className="btn btn-primary min-h-14 px-7 text-lg">
              <PinIcon />
              Abrir o mapa
            </Link>
            <Link href="/cadastrar" className="btn btn-secondary min-h-14 px-7 text-lg">
              <span aria-hidden="true" className="text-xl leading-none">
                +
              </span>
              Cadastrar um pé
            </Link>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
            <Check>Grátis</Check>
            <Check>Buscar não precisa de conta</Check>
            <Check>Instala no celular</Check>
          </ul>
        </div>

        <div className="relative mx-auto flex h-[30rem] w-full max-w-md items-start justify-center sm:h-[36rem]">
          <Phone
            src={mapPhone}
            alt="Mapa do Tem Pé Aqui com pés de planta marcados no centro de São Paulo"
            className="absolute top-0 left-0 w-[58%] -rotate-6"
            preload
          />
          <Phone
            src={detailsPhone}
            alt="Detalhes de um pé de arruda, com o botão Como chegar"
            className="absolute top-12 right-0 w-[58%] rotate-3"
            preload
          />
          <span
            aria-hidden="true"
            className="absolute bottom-6 left-1/2 -translate-x-1/2 rotate-[-4deg] rounded-full border-3 border-ink bg-white px-4 py-2 text-lg font-bold whitespace-nowrap shadow-brutal sm:bottom-2"
          >
            📍 Tem pé aqui!
          </span>
        </div>
      </div>
    </section>
  );
}

function PlantTicker() {
  const items = [...PLANTS, ...PLANTS];
  return (
    <div className="marquee border-y-3 border-ink bg-lime py-3" aria-hidden="true">
      <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
        <ul className="flex w-max animate-marquee gap-8">
          {items.map((name, index) => (
            <li
              key={`${name}-${index}`}
              className="flex items-center gap-3 text-xl font-bold whitespace-nowrap sm:text-2xl"
            >
              <LeafMark className="size-6 fill-white" />
              {name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    {
      title: "Busque a planta",
      text: "Pelo nome que você conhece: popular, regional ou científico. Escreveu errado? Tudo bem, “bolde” acha o boldo.",
      image: searchPhone,
      alt: "Painel de busca com Arruda escolhida e o uso Medicinal marcado",
    },
    {
      title: "Veja os mais perto",
      text: "Toque em “perto de mim” e veja a lista com a distância de cada pé. Sua localização fica só no seu aparelho.",
      image: nearbyPhone,
      alt: "Lista dos pés mais próximos, com a distância de cada um",
    },
    {
      title: "Vá até lá",
      text: "Abra o pé para ver fotos e a última confirmação. “Como chegar” abre o app de mapas do seu celular.",
      image: detailsPhone,
      alt: "Detalhes de um pé de arruda com o botão Como chegar",
    },
  ];

  return (
    <section aria-labelledby="como-funciona" className="px-4 py-16 lg:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <SectionHeading id="como-funciona" kicker="Como funciona" title="Do mapa ao pé em três passos" />
        <ol className="grid gap-8 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="box flex flex-col overflow-hidden">
              <div className="flex flex-col gap-2 p-5">
                <span className="flex size-10 items-center justify-center rounded-full border-3 border-ink bg-lime text-lg font-bold">
                  {index + 1}
                </span>
                <h3 className="text-2xl">{step.title}</h3>
                <p className="text-ink-muted">{step.text}</p>
              </div>
              <div className="mt-auto border-t-3 border-ink bg-mint px-8 pt-6">
                <Image
                  src={step.image}
                  alt={step.alt}
                  sizes="(min-width: 768px) 30vw, 90vw"
                  className="aspect-[4/5] w-full rounded-t-2xl border-3 border-b-0 border-ink object-cover object-top"
                />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Uses() {
  return (
    <section aria-labelledby="usos" className="border-y-3 border-ink bg-white px-4 py-16">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex max-w-md flex-col gap-3">
          <h2 id="usos" className="text-3xl sm:text-4xl">
            Do chá ao tempero
          </h2>
          <p className="text-lg text-ink-muted">
            Filtre pelo uso e descubra o que cresce no seu bairro. Toque em um para abrir o mapa.
          </p>
        </div>
        <ul className="flex max-w-2xl flex-wrap gap-3">
          {USES.map((use) => (
            <li key={use.slug}>
              <Link
                href={`/mapa?uso=${use.slug}`}
                className="chip min-h-12 px-5 text-base shadow-brutal-sm hover:bg-mint"
              >
                {use.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function DesktopShowcase() {
  return (
    <section aria-labelledby="no-computador" className="px-4 py-16 lg:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <SectionHeading
          id="no-computador"
          kicker="No computador também"
          title="Busca, usos e a lista de pés lado a lado com o mapa"
        />
        <figure className="box overflow-hidden shadow-brutal-lg">
          <div
            aria-hidden="true"
            className="flex items-center gap-2 border-b-3 border-ink bg-paper px-4 py-3"
          >
            <span className="size-3.5 rounded-full border-2 border-ink bg-coral" />
            <span className="size-3.5 rounded-full border-2 border-ink bg-mint" />
            <span className="size-3.5 rounded-full border-2 border-ink bg-lime" />
            <span className="ml-3 truncate rounded-md border-2 border-ink bg-white px-3 py-0.5 text-xs font-bold">
              tem pé aqui · mapa
            </span>
          </div>
          <Image
            src={mapDesktop}
            alt="Mapa no computador, com a busca, os filtros de uso e a lista de pés perto de você numa barra lateral"
            sizes="(min-width: 72rem) 72rem, 100vw"
            className="w-full"
          />
        </figure>
      </div>
    </section>
  );
}

function Register() {
  return (
    <section aria-labelledby="cadastre" className="border-y-3 border-ink bg-mint px-4 py-16 lg:py-24">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-2">
        <div className="flex flex-col items-start gap-6">
          <span className="badge bg-white">Para quem conhece um pé</span>
          <h2 id="cadastre" className="text-4xl sm:text-5xl">
            Sabe onde tem? Coloque no mapa.
          </h2>
          <p className="text-lg">
            Entre com o Google e cadastre em três passos: a planta, o local e de 1 a 3 fotos.
          </p>
          <ul className="flex flex-col gap-3 text-lg">
            <Check>Localização exata ou aproximada, você escolhe</Check>
            <Check>Marque se fica em local particular</Check>
            <Check>Edite ou remova seus pés quando quiser</Check>
            <Check>Não achou a espécie? Sugira uma nova</Check>
          </ul>
          <Link href="/cadastrar" className="btn btn-primary min-h-14 px-7 text-lg">
            <span aria-hidden="true" className="text-xl leading-none">
              +
            </span>
            Cadastrar um pé
          </Link>
        </div>
        <div className="relative mx-auto flex h-[28rem] w-full max-w-md sm:h-[34rem]">
          <Phone
            src={registerPlantPhone}
            alt="Cadastro, passo 1: escolher a planta"
            className="absolute top-0 left-0 w-[56%] rotate-[-4deg]"
          />
          <Phone
            src={registerLocationPhone}
            alt="Cadastro, passo 2: colocar o alfinete no mapa"
            className="absolute top-14 right-0 w-[56%] rotate-[5deg]"
          />
        </div>
      </div>
    </section>
  );
}

function Community() {
  return (
    <section aria-labelledby="comunidade" className="px-4 py-16 lg:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <SectionHeading
          id="comunidade"
          kicker="Feito pela comunidade"
          title="Quem passa pelo pé mantém o mapa em dia"
        />
        <div className="grid gap-6 md:grid-cols-3">
          <article className="box flex flex-col gap-3 p-6">
            <PinBadge fill="var(--color-lime)" />
            <h3 className="text-xl">Ainda está lá</h3>
            <p className="text-ink-muted">
              Viu o pé? Confirme. Cada confirmação atualiza a data e o pino fica verde.
            </p>
          </article>
          <article className="box flex flex-col gap-3 p-6">
            <PinBadge fill="#bdbdbd" />
            <h3 className="text-xl">Não encontrado</h3>
            <p className="text-ink-muted">
              Quando três pessoas diferentes não acham o pé, o pino fica cinza: talvez tenha sido cortado.
            </p>
          </article>
          <article className="box flex flex-col gap-3 p-6">
            <PinBadge fill="var(--color-blush)" />
            <h3 className="text-xl">Espécie errada</h3>
            <p className="text-ink-muted">
              Três avisos de espécie errada tiram o pé do mapa até alguém da moderação revisar.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

function Privacy() {
  const items = [
    {
      title: "Sua localização é sua",
      text: "O “perto de mim” calcula no seu aparelho. Nada é enviado ou guardado no servidor.",
    },
    {
      title: "Local aproximado de verdade",
      text: "Pés marcados como aproximados aparecem a 100–250 m do ponto real, sorteados uma vez só.",
    },
    {
      title: "Fotos sem GPS",
      text: "As fotos são reduzidas e convertidas no seu celular antes do envio, sem os dados de localização.",
    },
    {
      title: "Sem e-mail à mostra",
      text: "Do Google guardamos só o nome e a foto do perfil. Seu e-mail nunca aparece no site.",
    },
  ];

  return (
    <section
      aria-labelledby="privacidade"
      className="border-y-3 border-ink bg-ink px-4 py-16 text-paper lg:py-24"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <div className="flex max-w-2xl flex-col gap-3">
          <span className="badge self-start border-paper bg-lime">Privacidade</span>
          <h2 id="privacidade" className="text-3xl text-paper sm:text-4xl">
            Achar planta não deveria custar sua privacidade
          </h2>
        </div>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.title} className="flex flex-col gap-2 rounded-xl border-3 border-paper p-5">
              <h3 className="text-lg text-lime">{item.title}</h3>
              <p className="text-paper/85">{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function FinalCall() {
  return (
    <section aria-labelledby="bora" className="px-4 py-16 lg:py-24">
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 rounded-2xl border-3 border-ink bg-lime px-6 py-12 text-center shadow-brutal-lg">
        <LeafMark className="size-14 fill-white" />
        <h2 id="bora" className="text-4xl sm:text-5xl">
          Bora achar um pé?
        </h2>
        <p className="max-w-xl text-lg">
          Abra o mapa, toque em “perto de mim” e veja o que está crescendo no seu caminho.
        </p>
        <div className="flex w-full flex-col justify-center gap-3 sm:flex-row">
          <Link href="/mapa" className="btn btn-secondary min-h-14 px-7 text-lg">
            <PinIcon />
            Abrir o mapa
          </Link>
          <Link href="/cadastrar" className="btn btn-accent min-h-14 px-7 text-lg">
            Cadastrar um pé
          </Link>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t-3 border-ink px-4 py-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 font-bold">
          <LeafMark className="size-6 fill-lime" />
          Tem Pé Aqui · mapa colaborativo de plantas
        </p>
        <nav aria-label="Rodapé" className="flex flex-wrap gap-x-5 gap-y-2 font-bold">
          <Link href="/mapa" className="underline">
            Mapa
          </Link>
          <Link href="/cadastrar" className="underline">
            Cadastrar
          </Link>
          <Link href="/sugerir-especie" className="underline">
            Sugerir espécie
          </Link>
        </nav>
        <p className="text-ink-muted">
          Mapas ©{" "}
          <a href="https://www.openstreetmap.org/copyright" className="underline">
            colaboradores do OpenStreetMap
          </a>
        </p>
      </div>
    </footer>
  );
}

/* --- Small pieces --- */

function SectionHeading({ id, kicker, title }: { id: string; kicker: string; title: string }) {
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      <span className="badge self-start bg-mint">{kicker}</span>
      <h2 id={id} className="text-3xl sm:text-5xl">
        {title}
      </h2>
    </div>
  );
}

function Phone({
  src,
  alt,
  className,
  preload = false,
}: {
  src: StaticImageData;
  alt: string;
  className: string;
  preload?: boolean;
}) {
  return (
    <div className={`rounded-[2rem] border-3 border-ink bg-ink p-1.5 shadow-brutal-lg ${className}`}>
      <Image
        src={src}
        alt={alt}
        sizes="(min-width: 640px) 260px, 55vw"
        preload={preload}
        className="aspect-[9/17] w-full rounded-[1.6rem] object-cover object-top"
      />
    </div>
  );
}

function Check({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span
        aria-hidden="true"
        className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-lime text-xs leading-none"
      >
        ✓
      </span>
      {children}
    </li>
  );
}

function PinIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-ink [stroke-width:2.5]">
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}

/** The map's plant pin, drawn in a given fill. */
function PinBadge({ fill }: { fill: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 40" className="h-12 w-10">
      <path
        d="M16 1C7.7 1 1 7.5 1 15.6 1 26.4 16 39 16 39s15-12.6 15-23.4C31 7.5 24.3 1 16 1z"
        fill={fill}
        stroke="var(--color-ink)"
        strokeWidth="2.5"
      />
      <path
        d="M21.5 9.5c-6.6 0-10.5 3.1-10.5 8.1 0 1.5.5 2.7 1.2 3.6l-2 2 1.1 1.1 2-2c.9.7 2.1 1.2 3.6 1.2 5 0 8.1-3.9 8.1-10.5v-3.5h-3.5z"
        fill="var(--color-ink)"
      />
    </svg>
  );
}
