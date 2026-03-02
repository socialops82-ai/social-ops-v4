import { NextRequest, NextResponse } from "next/server";
import { RevenueProjection, RevenueScenarios, RevenueBreakdown, RevenueAssumptions } from "@/types/social-ops";

const generateId = () => Math.random().toString(36).substring(2, 15);

// Revenue calculation formulas
function calculateAdRevenue(monthlyViews: number, rpmUsd: number): number {
  return (monthlyViews / 1000) * rpmUsd;
}

function calculateAffiliateRevenue(
  monthlyViews: number,
  ctrToLink: number,
  conversionRate: number,
  aovUsd: number,
  commissionRate: number
): number {
  return monthlyViews * ctrToLink * conversionRate * aovUsd * commissionRate;
}

function calculateSponsorRevenue(monthlyViews: number, sponsorCpmUsd: number): number {
  return (monthlyViews / 1000) * sponsorCpmUsd;
}

function calculateProductRevenue(
  monthlyViews: number,
  conversionRate: number,
  priceUsd: number
): number {
  return monthlyViews * conversionRate * priceUsd;
}

function calculateServiceRevenue(
  monthlyViews: number,
  leadRate: number,
  closeRate: number,
  avgTicketUsd: number
): number {
  return monthlyViews * leadRate * closeRate * avgTicketUsd;
}

function generateScenario(
  monthlyViews: number,
  multiplier: number,
  assumptions: RevenueAssumptions,
  monetizationConstraints: {
    allow_affiliates: boolean;
    allow_sponsorships: boolean;
    allow_ads: boolean;
    allow_digital_products: boolean;
    allow_services: boolean;
  }
): RevenueBreakdown {
  const adjustedViews = monthlyViews * multiplier;
  
  const adRevenue = monetizationConstraints.allow_ads
    ? calculateAdRevenue(adjustedViews, assumptions.rpm_usd * multiplier)
    : 0;
    
  const affiliateRevenue = monetizationConstraints.allow_affiliates
    ? calculateAffiliateRevenue(
        adjustedViews,
        assumptions.ctr_to_link,
        assumptions.conversion_rate * multiplier,
        assumptions.aov_usd,
        assumptions.affiliate_commission_rate
      )
    : 0;
    
  const sponsorRevenue = monetizationConstraints.allow_sponsorships
    ? calculateSponsorRevenue(adjustedViews, assumptions.sponsor_cpm_usd * multiplier)
    : 0;
    
  const productRevenue = monetizationConstraints.allow_digital_products
    ? calculateProductRevenue(
        adjustedViews,
        assumptions.product_conversion_rate * multiplier,
        assumptions.product_price_usd
      )
    : 0;
    
  const serviceRevenue = monetizationConstraints.allow_services
    ? calculateServiceRevenue(
        adjustedViews,
        assumptions.service_lead_rate * multiplier,
        assumptions.service_close_rate,
        assumptions.service_avg_ticket_usd
      )
    : 0;

  return {
    ad_revenue: Math.round(adRevenue * 100) / 100,
    affiliate_revenue: Math.round(affiliateRevenue * 100) / 100,
    sponsor_revenue: Math.round(sponsorRevenue * 100) / 100,
    product_revenue: Math.round(productRevenue * 100) / 100,
    service_revenue: Math.round(serviceRevenue * 100) / 100,
    total: Math.round((adRevenue + affiliateRevenue + sponsorRevenue + productRevenue + serviceRevenue) * 100) / 100,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      account_id,
      monthly_views,
      assumptions,
      monetization_constraints
    } = body as {
      account_id: string;
      monthly_views: number;
      assumptions?: Partial<RevenueAssumptions>;
      monetization_constraints?: {
        allow_affiliates: boolean;
        allow_sponsorships: boolean;
        allow_ads: boolean;
        allow_digital_products: boolean;
        allow_services: boolean;
      };
    };

    // Default assumptions if not provided
    const defaultAssumptions: RevenueAssumptions = {
      posting_frequency: 8, // posts per month
      avg_views: Math.round(monthly_views / 8),
      ctr_to_link: 0.02, // 2% CTR
      conversion_rate: 0.02, // 2% conversion
      aov_usd: 50, // Average order value
      affiliate_commission_rate: 0.1, // 10% commission
      rpm_usd: 3, // Revenue per 1000 views
      sponsor_cpm_usd: 25, // Sponsor CPM
      product_conversion_rate: 0.005, // 0.5% product conversion
      product_price_usd: 29, // Digital product price
      service_lead_rate: 0.001, // 0.1% lead rate
      service_close_rate: 0.2, // 20% close rate
      service_avg_ticket_usd: 500, // Service average ticket
    };

    const finalAssumptions: RevenueAssumptions = {
      ...defaultAssumptions,
      ...assumptions,
    };

    const constraints = monetization_constraints || {
      allow_affiliates: true,
      allow_sponsorships: true,
      allow_ads: true,
      allow_digital_products: true,
      allow_services: true,
    };

    // Generate three scenarios
    const scenarios: RevenueScenarios = {
      conservative: generateScenario(monthly_views, 0.7, finalAssumptions, constraints), // P25
      base: generateScenario(monthly_views, 1.0, finalAssumptions, constraints), // P50
      aggressive: generateScenario(monthly_views, 1.4, finalAssumptions, constraints), // P75
    };

    const projection: RevenueProjection = {
      id: generateId(),
      account_id,
      monthly_views,
      scenarios,
      assumptions: finalAssumptions,
      last_updated: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      projection,
      generated_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Revenue API error:", error);
    return NextResponse.json(
      { error: "Failed to calculate revenue projection" },
      { status: 500 }
    );
  }
}
