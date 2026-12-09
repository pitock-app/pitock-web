import type { Metadata } from "next";
import { headers } from "next/headers";
import { LandingPage, landingCopy, resolveLandingLang } from "@/features/landing";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

async function langOf(searchParams: Props["searchParams"]) {
  const [{ lang }, h] = await Promise.all([searchParams, headers()]);
  return resolveLandingLang(lang, h.get("accept-language"));
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { title, description } = landingCopy[await langOf(searchParams)].meta;
  return { title: { absolute: title }, description, openGraph: { title, description } };
}

/** Landing pubblica. Chi ha già una sessione viene mandato alla dashboard dal proxy. */
export default async function Home({ searchParams }: Props) {
  return <LandingPage lang={await langOf(searchParams)} />;
}
