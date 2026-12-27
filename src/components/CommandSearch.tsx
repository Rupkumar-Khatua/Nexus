import React from "react";
import {
  MessageSquare,
  Video,
  Layers,
  GitBranch,
  Users,
  ShieldCheck,
  Bell,
  Settings,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useNexus } from "@/context/NexusContext";
import { ProtocolIcon } from "./ProtocolBadge";

const CommandSearch: React.FC = () => {
  const {
    searchOpen,
    setSearchOpen,
    conversations,
    contacts,
    setActiveConversationId,
    setActiveView,
    openConversationForContact,
  } = useNexus();

  const go = (fn: () => void) => {
    fn();
    setSearchOpen(false);
  };

  return (
    <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
      <CommandInput placeholder="Search conversations, handles, contacts, or jump to a view…" />
      <CommandList>
        <CommandEmpty>No matches found.</CommandEmpty>

        <CommandGroup heading="Conversations">
          {conversations.map((c) => (
            <CommandItem
              key={c.id}
              onSelect={() =>
                go(() => {
                  setActiveConversationId(c.id);
                  setActiveView("inbox");
                })
              }
            >
              <ProtocolIcon protocol={c.protocol} className="h-4 w-4 mr-2 text-primary" />
              <span className="font-medium">{c.title}</span>
              <span className="ml-2 font-handle text-xs text-muted-foreground">
                {c.participantHandle}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Contacts">
          {contacts.map((c) => (
            <CommandItem key={c.id} onSelect={() => go(() => openConversationForContact(c))}>
              <Users className="h-4 w-4 mr-2 text-muted-foreground" />
              <span>{c.name}</span>
              <span className="ml-2 text-xs text-muted-foreground">{c.role}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Navigate">
          <CommandItem onSelect={() => go(() => setActiveView("inbox"))}>
            <MessageSquare className="h-4 w-4 mr-2" /> Unified Inbox
          </CommandItem>
          <CommandItem onSelect={() => go(() => setActiveView("video"))}>
            <Video className="h-4 w-4 mr-2" /> Video &amp; Voice Calls
          </CommandItem>
          <CommandItem onSelect={() => go(() => setActiveView("interop"))}>
            <Layers className="h-4 w-4 mr-2" /> Interop Lab (UPI / Email / PSTN)
          </CommandItem>
          <CommandItem onSelect={() => go(() => setActiveView("bridges"))}>
            <GitBranch className="h-4 w-4 mr-2" /> Protocols &amp; Bridges
          </CommandItem>
          <CommandItem onSelect={() => go(() => setActiveView("contacts"))}>
            <Users className="h-4 w-4 mr-2" /> Contacts Directory
          </CommandItem>
          <CommandItem onSelect={() => go(() => setActiveView("privacy"))}>
            <ShieldCheck className="h-4 w-4 mr-2" /> Privacy Shield
          </CommandItem>
          <CommandItem onSelect={() => go(() => setActiveView("notifications"))}>
            <Bell className="h-4 w-4 mr-2" /> Notifications
          </CommandItem>
          <CommandItem onSelect={() => go(() => setActiveView("settings"))}>
            <Settings className="h-4 w-4 mr-2" /> Settings
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
};

export default CommandSearch;
