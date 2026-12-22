import { MASCOTS } from "@/renderer/assets/mascots";
import { Button } from "@/renderer/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/renderer/shared/components/ui/card";

interface AppErrorCardProps {
  actionLabel: string;
  description: string;
  onAction: () => void;
  title: string;
}

export function AppErrorCard({
  actionLabel,
  description,
  onAction,
  title,
}: AppErrorCardProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center justify-center gap-6 px-6 pt-10 pb-0">
          <img
            alt="Sad Zucchini mascot"
            className="size-28 object-contain"
            src={MASCOTS.sad}
          />
        </CardContent>
        <CardHeader className="items-center text-center">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="px-6 pt-0 pb-6">
          <Button className="w-full" onClick={onAction}>
            {actionLabel}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
