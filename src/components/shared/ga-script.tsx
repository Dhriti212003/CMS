import Script from "next/script";

export function GoogleAnalyticsScript({
  enabled,
  measurementId,
}: {
  enabled: boolean;
  measurementId: string;
}) {
  if (!enabled || !measurementId) {
    return null;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${measurementId.replace(/[^a-zA-Z0-9-]/g, "")}', { anonymize_ip: true });
        `}
      </Script>
    </>
  );
}
