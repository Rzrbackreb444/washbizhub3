import { useRoute } from "wouter";
import { OPLIndustryPage } from "./opl-industry-page";
import { ALL_OPL_CONFIGS } from "./opl-industry-data";
import NotFound from "./not-found";

export default function OPLIndustryPageWrapper() {
  const [, params] = useRoute("/on-premise-laundry/:slug");
  const slug = params?.slug;
  
  const config = ALL_OPL_CONFIGS.find(c => c.slug === slug);
  
  if (!config) {
    return <NotFound />;
  }
  
  return <OPLIndustryPage config={config} />;
}
