import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown for any IRIS address that does not exist. */
const NotFound = () => (
  <div className="flex min-h-screen items-center justify-center p-6">
    <div className="glass max-w-md rounded-[28px] p-10 text-center">
      <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Compass className="h-6 w-6" />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">This page does not exist</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The link may be old, or the page may have moved. Everything in IRIS is reachable from the dashboard.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">Go to the dashboard</Link>
      </Button>
    </div>
  </div>
);

export default NotFound;
