import type { Metadata } from "next";

import { PlantRegistrationForm } from "@/components/registration/plant-registration-form";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Cadastrar um pé",
};

export default async function RegisterPlantPage() {
  await requireUser("/cadastrar");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6 sm:py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-leaf-900 sm:text-3xl">Cadastrar um pé</h1>
        <p className="text-ink-muted">
          Conte onde tem um pé de planta para outras pessoas encontrarem. Leva menos de um minuto.
        </p>
      </div>
      <PlantRegistrationForm />
    </div>
  );
}
