import { SpeedInsights } from '@vercel/speed-insights/react';

/**
 * SpeedInsights Component
 * 
 * Integrates Vercel Speed Insights for performance monitoring.
 * This component initializes the Speed Insights tracking script
 * to monitor Core Web Vitals and other performance metrics.
 * 
 * The component sends data to Vercel's Speed Insights dashboard
 * for detailed performance analysis and insights.
 * 
 * Usage: Include this component once in your main app layout.
 */
export function VercelSpeedInsights() {
  return <SpeedInsights />;
}
