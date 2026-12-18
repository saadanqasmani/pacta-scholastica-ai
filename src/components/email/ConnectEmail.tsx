import { Mail } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * Email connection is not built yet: the option is here so people can see
 * where it will live, and clicking it says so plainly.
 */
export function emailUnderDevelopment(): void {
  toast.info('Sorry for the inconvenience, this feature is under development.', {
    description: 'Connecting Gmail or Outlook to IRIS is coming in a later version.',
  });
}

export function ConnectEmailCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-primary" /> Email
        </CardTitle>
        <CardDescription>Attach your email account so partner correspondence shows up in IRIS.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={emailUnderDevelopment}>Connect Gmail</Button>
        <Button variant="outline" onClick={emailUnderDevelopment}>Connect Outlook</Button>
        <Button variant="ghost" onClick={emailUnderDevelopment}>Check email</Button>
      </CardContent>
    </Card>
  );
}
