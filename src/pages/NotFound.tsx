import { Link } from "react-router-dom";
import NexusLogo from "@/components/NexusLogo";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="nexus-card p-8 max-w-md w-full text-center space-y-4">
        <NexusLogo size={48} className="mx-auto" />
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-foreground">404</h1>
          <p className="text-sm text-muted-foreground">
            This route does not exist inside Nexus.
          </p>
        </div>
        <Button asChild className="bg-primary hover:bg-primary-hover text-primary-foreground">
          <Link to="/">Return to Unified Inbox</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
