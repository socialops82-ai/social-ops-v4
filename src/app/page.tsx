"use client";

import { useSocialOpsStore } from "@/store/social-ops-store";
import { DashboardHeader } from "@/components/social-ops/DashboardHeader";
import { DashboardSidebar } from "@/components/social-ops/DashboardSidebar";
import { DashboardOverview } from "@/components/social-ops/DashboardOverview";
import { NicheAnalysis } from "@/components/social-ops/NicheAnalysis";
import { ContentIdeasPanel } from "@/components/social-ops/ContentIdeasPanel";
import { RevenueProjectionSection } from "@/components/social-ops/RevenueProjection";
import { BrandKitSection } from "@/components/social-ops/BrandKitSection";
import { SettingsPanel } from "@/components/social-ops/SettingsPanel";
import { EventsLog } from "@/components/social-ops/EventsLog";
import { AccountManagement } from "@/components/social-ops/AccountManagement";
import { RepairEngineerPanel } from "@/components/social-ops/RepairEngineerPanel";

export default function Home() {
  const { activeTab } = useSocialOpsStore();

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <DashboardOverview />;
      case "accounts":
        return <AccountManagement />;
      case "research":
        return <NicheAnalysis />;
      case "content":
        return <ContentIdeasPanel />;
      case "revenue":
        return <RevenueProjectionSection />;
      case "events":
        return <EventsLog />;
      case "settings":
        return <SettingsPanel />;
      case "researcher":
        return <NicheAnalysis />;
      case "creator":
        return <ContentIdeasPanel />;
      case "manager":
        return (
          <div className="space-y-6">
            <BrandKitSection />
            <RevenueProjectionSection />
          </div>
        );
      case "repair":
        return <RepairEngineerPanel />;
      default:
        return <DashboardOverview />;
    }
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case "dashboard":
        return "Dashboard";
      case "accounts":
        return "Accounts";
      case "research":
        return "Research";
      case "content":
        return "Content";
      case "revenue":
        return "Revenue";
      case "events":
        return "Events";
      case "settings":
        return "Settings";
      case "researcher":
        return "RESEARCHER";
      case "creator":
        return "CREATOR";
      case "manager":
        return "MANAGER";
      case "repair":
        return "REPAIR";
      default:
        return "Dashboard";
    }
  };

  const getTabDescription = () => {
    switch (activeTab) {
      case "dashboard":
        return "Overview and quick actions";
      case "accounts":
        return "Manage platform accounts";
      case "research":
        return "Discover profitable niches";
      case "content":
        return "Generate content ideas";
      case "revenue":
        return "Revenue projections";
      case "events":
        return "Activity log";
      case "settings":
        return "System configuration";
      case "researcher":
        return "Niche research agent";
      case "creator":
        return "Content creation agent";
      case "manager":
        return "Approval agent";
      case "repair":
        return "System repair agent";
      default:
        return "";
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* Header - Fixed */}
      <DashboardHeader />

      {/* Main Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - Fixed width, scrollable internally */}
        <aside className="w-56 shrink-0 border-r border-border bg-card/30">
          <DashboardSidebar />
        </aside>

        {/* Main Content - Scrollable */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-6 max-w-6xl mx-auto">
            {/* Page Header */}
            <div className="mb-4">
              <h1 className="text-xl font-bold">{getTabTitle()}</h1>
              <p className="text-sm text-muted-foreground">{getTabDescription()}</p>
            </div>

            {/* Content */}
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}
