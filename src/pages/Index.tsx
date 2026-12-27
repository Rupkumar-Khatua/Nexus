import React from "react";
import { useNexus } from "@/context/NexusContext";
import Sidebar from "@/components/Sidebar";
import MobileDrawer from "@/components/MobileDrawer";
import CommandSearch from "@/components/CommandSearch";
import UnifiedInbox from "@/components/views/UnifiedInbox";
import VideoCallHub from "@/components/views/VideoCallHub";
import InteropLabView from "@/components/views/InteropLabView";
import BridgesView from "@/components/views/BridgesView";
import ContactsView from "@/components/views/ContactsView";
import PrivacyShieldView from "@/components/views/PrivacyShieldView";
import NotificationsView from "@/components/views/NotificationsView";
import SettingsView from "@/components/views/SettingsView";

const Index: React.FC = () => {
  const { activeView } = useNexus();

  const renderView = () => {
    switch (activeView) {
      case "inbox":
        return <UnifiedInbox />;
      case "video":
        return <VideoCallHub />;
      case "interop":
        return <InteropLabView />;
      case "bridges":
        return <BridgesView />;
      case "contacts":
        return <ContactsView />;
      case "privacy":
        return <PrivacyShieldView />;
      case "notifications":
        return <NotificationsView />;
      case "settings":
        return <SettingsView />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <MobileDrawer />
        <main className="flex-1 min-h-0 overflow-hidden">{renderView()}</main>
      </div>
      <CommandSearch />
    </div>
  );
};

export default Index;
