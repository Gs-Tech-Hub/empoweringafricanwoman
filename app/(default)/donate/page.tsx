import type { Metadata } from "next";
import DonationForm from "@/components/donation/DonationForm";
import ContentPage from "@/components/content/ContentPage";
import { getRegionConfig } from "@/config/regions";
import { DONATION_PRESETS } from "@/config/donations";
import { getContentValue, getPageContent } from "@/lib/content/site-content";
import { isPaymentMethodAvailable } from "@/lib/payments/config";
import { getCurrentRegion } from "@/lib/region/get-current-region";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const region = await getCurrentRegion();
  const content = await getPageContent("donate", region);
  return {
    title: getContentValue(content, "page", "title") || "Donate",
    description: getContentValue(content, "page", "description") || undefined,
  };
}

export default async function DonatePage() {
  const regionId = await getCurrentRegion();
  const region = getRegionConfig(regionId);
  const availableProviders = (["flutterwave", "paypal"] as const).filter((provider) =>
    isPaymentMethodAvailable(provider, region.defaultCurrency),
  );
  const content = await getPageContent("donate", regionId);

  return (
    <>
      <ContentPage content={content} title="Donate" />
      <section className="bg-brand-ivory py-16 md:py-24">
        <div className="content-container max-w-3xl">
          <DonationForm
            regionId={regionId}
            currency={region.defaultCurrency}
            presets={DONATION_PRESETS[region.defaultCurrency]}
            availableProviders={availableProviders}
          />
        </div>
      </section>
    </>
  );
}
